import { access, cp, mkdir } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import {
  QUADRANTEN,
  TICKET_STATUS,
  type CalendarEvent,
  type Ticket,
} from '../shared/types.ts'
import { BEISPIEL_DIR, DATA_DIR, EVENTS_DIR, LINKS_DIR, TICKETS_DIR } from './paths.ts'
import * as EventRepository from './repositories/EventRepository.ts'
import * as LinkRepository from './repositories/LinkRepository.ts'
import * as SettingsRepository from './repositories/SettingsRepository.ts'
import * as TicketRepository from './repositories/TicketRepository.ts'
import { spotifyRouten } from './spotify/routen.ts'
import { anmelden, starteWatcher } from './watcher.ts'

/**
 * Hono-Backend des Aufgaben-Tools.
 *
 * Bindet ausschließlich an 127.0.0.1 – das Tool ist nie von außen erreichbar.
 * Die Routen kennen kein Dateisystem, sie sprechen nur mit den Repositories.
 *
 * Stand Phase 0: lesende Routen und der Live-Sync-Kanal. Die schreibenden
 * Routen (POST/PATCH/DELETE) folgen in Phase 1 bzw. 3.
 */

const PORT = 5174
const HOST = '127.0.0.1'

const app = new Hono()

// Spotify bringt genug eigene Begriffe mit, um für sich zu stehen.
app.route('/api/spotify', spotifyRouten)

/** Lebenszeichen für Skripte und zum schnellen Prüfen im Browser. */
app.get('/api/health', (c) => c.json({ ok: true }))

app.get('/api/tickets', async (c) => c.json(await TicketRepository.alle()))

app.get('/api/tickets/:id', async (c) => {
  const id = c.req.param('id')
  // Format zuerst prüfen: eine ungültige ID erreicht das Dateisystem gar nicht.
  if (!TicketRepository.TICKET_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Ticket-ID' }, 400)
  }
  const ticket = await TicketRepository.nachId(id)
  return ticket === null ? c.json({ fehler: 'Nicht gefunden' }, 404) : c.json(ticket)
})

/**
 * Schemata für die schreibenden Routen. Alles, was der Browser schickt, wird
 * hier geprüft – innerhalb der Anwendung sind die Typen danach verlässlich.
 */
const isoDatum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD')

// Die Feldregeln stehen einmal hier und werden von beiden Schemata benutzt.
const FELDER = {
  titel: z.string().trim().min(1).max(200),
  status: z.enum(TICKET_STATUS),
  quadrant: z.enum(QUADRANTEN),
  faellig: isoDatum,
  tags: z.array(z.string().trim().min(1)).max(20),
  body: z.string().max(200_000),
}

/** Anlegen: nur der Titel ist Pflicht, der Rest bekommt sinnvolle Vorgaben. */
const neuesTicketSchema = z.object({
  titel: FELDER.titel,
  status: FELDER.status.default('offen'),
  quadrant: FELDER.quadrant.optional(),
  faellig: FELDER.faellig.optional(),
  tags: FELDER.tags.default([]),
  body: FELDER.body.default(''),
})

/**
 * Ändern: jedes Feld ist optional und hat **keine** Vorgabe.
 *
 * Das ist der Unterschied, der zählt: `neuesTicketSchema.partial()` würde die
 * Vorgaben behalten und bei einem PATCH auf nur `status` stillschweigend Tags
 * und Text leeren. `null` löscht ein optionales Feld gezielt.
 */
const ticketAenderungSchema = z.object({
  titel: FELDER.titel.optional(),
  status: FELDER.status.optional(),
  quadrant: FELDER.quadrant.nullish(),
  faellig: FELDER.faellig.nullish(),
  tags: FELDER.tags.optional(),
  body: FELDER.body.optional(),
})

app.post('/api/tickets', async (c) => {
  const ergebnis = neuesTicketSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }

  const heute = new Date().toISOString().slice(0, 10)
  const ticket: Ticket = {
    id: await TicketRepository.naechsteId(),
    erstellt: heute,
    ...ergebnis.data,
  }
  return c.json(await TicketRepository.anlegen(ticket), 201)
})

app.patch('/api/tickets/:id', async (c) => {
  const id = c.req.param('id')
  if (!TicketRepository.TICKET_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Ticket-ID' }, 400)
  }
  const ergebnis = ticketAenderungSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }

  const aktualisiert = await TicketRepository.aktualisieren(id, ergebnis.data)
  return aktualisiert === null
    ? c.json({ fehler: 'Nicht gefunden' }, 404)
    : c.json(aktualisiert)
})

app.delete('/api/tickets/:id', async (c) => {
  const id = c.req.param('id')
  if (!TicketRepository.TICKET_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Ticket-ID' }, 400)
  }
  const geloescht = await TicketRepository.loeschen(id)
  return geloescht ? c.body(null, 204) : c.json({ fehler: 'Nicht gefunden' }, 404)
})

/** Uhrzeit `HH:MM`; führende Null wird ergänzt, damit sich Zeiten sortieren lassen. */
const uhrzeit = z
  .string()
  .regex(/^\d{1,2}:\d{2}$/, 'Format HH:MM')
  .transform((wert) => wert.padStart(5, '0'))

const EVENT_FELDER = {
  titel: z.string().trim().min(1).max(200),
  datum: isoDatum,
  start: uhrzeit,
  ende: uhrzeit,
  ort: z.string().trim().max(200),
  body: z.string().max(200_000),
}

const neuerTerminSchema = z.object({
  titel: EVENT_FELDER.titel,
  datum: EVENT_FELDER.datum,
  start: EVENT_FELDER.start.optional(),
  ende: EVENT_FELDER.ende.optional(),
  ort: EVENT_FELDER.ort.optional(),
  body: EVENT_FELDER.body.default(''),
})

/** Ändern: ohne Vorgaben, `null` löscht ein optionales Feld (siehe Tickets). */
const terminAenderungSchema = z.object({
  titel: EVENT_FELDER.titel.optional(),
  datum: EVENT_FELDER.datum.optional(),
  start: EVENT_FELDER.start.nullish(),
  ende: EVENT_FELDER.ende.nullish(),
  ort: EVENT_FELDER.ort.nullish(),
  body: EVENT_FELDER.body.optional(),
})

app.get('/api/events', async (c) => c.json(await EventRepository.alle()))

app.post('/api/events', async (c) => {
  const ergebnis = neuerTerminSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }
  const daten = ergebnis.data
  const event: CalendarEvent = {
    id: EventRepository.bildeId(daten.datum, daten.titel),
    ...daten,
  }
  return c.json(await EventRepository.anlegen(event), 201)
})

app.patch('/api/events/:id', async (c) => {
  const id = c.req.param('id')
  if (!EventRepository.EVENT_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Termin-ID' }, 400)
  }
  const ergebnis = terminAenderungSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }
  const aktualisiert = await EventRepository.aktualisieren(id, ergebnis.data)
  return aktualisiert === null
    ? c.json({ fehler: 'Nicht gefunden' }, 404)
    : c.json(aktualisiert)
})

app.delete('/api/events/:id', async (c) => {
  const id = c.req.param('id')
  if (!EventRepository.EVENT_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Termin-ID' }, 400)
  }
  const geloescht = await EventRepository.loeschen(id)
  return geloescht ? c.body(null, 204) : c.json({ fehler: 'Nicht gefunden' }, 404)
})

app.get('/api/events/:id', async (c) => {
  const id = c.req.param('id')
  if (!EventRepository.EVENT_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Termin-ID' }, 400)
  }
  const event = await EventRepository.nachId(id)
  return event === null ? c.json({ fehler: 'Nicht gefunden' }, 404) : c.json(event)
})

// --- Links -------------------------------------------------------------------

/** Nur Web-Adressen; `javascript:` und Konsorten haben hier nichts zu suchen. */
const webAdresse = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(
    (wert) => {
      try {
        const protokoll = new URL(wert).protocol
        return protokoll === 'http:' || protokoll === 'https:'
      } catch {
        return false
      }
    },
    { message: 'Nur http- und https-Adressen sind erlaubt' },
  )

const LINK_FELDER = {
  titel: z.string().trim().min(1).max(200),
  url: webAdresse,
  tags: z.array(z.string().trim().min(1)).max(20),
  body: z.string().max(200_000),
}

const neuerLinkSchema = z.object({
  titel: LINK_FELDER.titel,
  url: LINK_FELDER.url,
  tags: LINK_FELDER.tags.default([]),
  body: LINK_FELDER.body.default(''),
})

const linkAenderungSchema = z.object({
  titel: LINK_FELDER.titel.optional(),
  url: LINK_FELDER.url.optional(),
  tags: LINK_FELDER.tags.optional(),
  body: LINK_FELDER.body.optional(),
})

app.get('/api/links', async (c) => c.json(await LinkRepository.alle()))

app.post('/api/links', async (c) => {
  const ergebnis = neuerLinkSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)

  const heute = new Date().toISOString().slice(0, 10)
  return c.json(await LinkRepository.anlegen({ erstellt: heute, ...ergebnis.data }), 201)
})

app.patch('/api/links/:id', async (c) => {
  const id = c.req.param('id')
  if (!LinkRepository.LINK_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Link-ID' }, 400)
  }
  const ergebnis = linkAenderungSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)

  const aktualisiert = await LinkRepository.aktualisieren(id, ergebnis.data)
  return aktualisiert === null
    ? c.json({ fehler: 'Nicht gefunden' }, 404)
    : c.json(aktualisiert)
})

app.delete('/api/links/:id', async (c) => {
  const id = c.req.param('id')
  if (!LinkRepository.LINK_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Link-ID' }, 400)
  }
  const geloescht = await LinkRepository.loeschen(id)
  return geloescht ? c.body(null, 204) : c.json({ fehler: 'Nicht gefunden' }, 404)
})

// --- Einstellungen -----------------------------------------------------------

const settingsAenderungSchema = z.object({
  sounds: z.boolean().optional(),
  kuhSachen: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  spotifyPlaylist: z.string().trim().max(500).nullish(),
  // 32 Hex-Zeichen – so sieht eine Spotify-Client-ID aus. Kein Geheimnis,
  // siehe die Erklärung am Typ `Settings`.
  spotifyClientId: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{32}$/i, 'Eine Spotify-Client-ID hat 32 Hex-Zeichen')
    .nullish(),
})

app.get('/api/settings', async (c) => c.json(await SettingsRepository.laden()))

app.patch('/api/settings', async (c) => {
  const ergebnis = settingsAenderungSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  return c.json(await SettingsRepository.speichern(ergebnis.data))
})

/**
 * Server-Sent Events: hält die Verbindung offen und schiebt bei jeder
 * Dateiänderung eine Nachricht. Gegenüber Polling spart das Last und liefert
 * sofort – und der Browser übernimmt das Wiederverbinden von allein.
 */
app.get('/api/stream', (c) => {
  c.header('Cache-Control', 'no-cache')
  c.header('Connection', 'keep-alive')
  // Verhindert Zwischenpufferung durch Proxies (auch durch den Vite-Dev-Proxy).
  c.header('X-Accel-Buffering', 'no')

  return streamSSE(c, async (stream) => {
    const abmelden = anmelden((event) => {
      // `void`: das Promise wird bewusst nicht abgewartet, der Watcher-Callback
      // ist synchron. Fehler fängt der try/catch im Watcher ab.
      void stream.writeSSE({ event: 'aenderung', data: JSON.stringify(event) })
    })

    // Beim Abbruch der Verbindung sauber abmelden, sonst wächst das Set endlos.
    stream.onAbort(abmelden)

    await stream.writeSSE({ event: 'bereit', data: JSON.stringify({ zeit: Date.now() }) })

    // Heartbeat: hält die Verbindung durch Proxies und Standby offen.
    while (!stream.closed) {
      await stream.sleep(25_000)
      if (stream.closed) break
      await stream.writeSSE({ event: 'ping', data: String(Date.now()) })
    }
    abmelden()
  })
})

/**
 * Legt die Datenverzeichnisse an, falls sie beim ersten Start noch fehlen.
 *
 * Fehlt `data/` ganz – also direkt nach dem Klonen –, wird einmalig die
 * Vorlage aus `data.beispiel/` hineinkopiert. Danach gehört der Ordner dem
 * Nutzer allein; das Tool fasst ihn nie wieder von sich aus an.
 */
async function stelleDatenverzeichnisseSicher(): Promise<void> {
  try {
    await access(DATA_DIR)
  } catch {
    try {
      await cp(BEISPIEL_DIR, DATA_DIR, { recursive: true })
      console.log('[api] data/ aus data.beispiel/ angelegt')
    } catch {
      // Ohne Vorlage geht es auch – dann eben mit leeren Listen.
    }
  }

  // `recursive: true` ist idempotent – kein Fehler, wenn der Ordner existiert.
  for (const verzeichnis of [DATA_DIR, TICKETS_DIR, EVENTS_DIR, LINKS_DIR]) {
    await mkdir(verzeichnis, { recursive: true })
  }
}

await stelleDatenverzeichnisseSicher()
starteWatcher()

serve({ fetch: app.fetch, hostname: HOST, port: PORT }, (info) => {
  console.log(`[api] Backend läuft auf http://${HOST}:${info.port}`)
})
