import { mkdir } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { DATA_DIR, EVENTS_DIR, TICKETS_DIR } from './paths.ts'
import * as EventRepository from './repositories/EventRepository.ts'
import * as SettingsRepository from './repositories/SettingsRepository.ts'
import * as TicketRepository from './repositories/TicketRepository.ts'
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

app.get('/api/events', async (c) => c.json(await EventRepository.alle()))

app.get('/api/events/:id', async (c) => {
  const id = c.req.param('id')
  if (!EventRepository.EVENT_ID_MUSTER.test(id)) {
    return c.json({ fehler: 'Ungültige Termin-ID' }, 400)
  }
  const event = await EventRepository.nachId(id)
  return event === null ? c.json({ fehler: 'Nicht gefunden' }, 404) : c.json(event)
})

app.get('/api/settings', async (c) => c.json(await SettingsRepository.laden()))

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

/** Legt die Datenverzeichnisse an, falls sie beim ersten Start noch fehlen. */
async function stelleDatenverzeichnisseSicher(): Promise<void> {
  // `recursive: true` ist idempotent – kein Fehler, wenn der Ordner existiert.
  for (const verzeichnis of [DATA_DIR, TICKETS_DIR, EVENTS_DIR]) {
    await mkdir(verzeichnis, { recursive: true })
  }
}

await stelleDatenverzeichnisseSicher()
starteWatcher()

serve({ fetch: app.fetch, hostname: HOST, port: PORT }, (info) => {
  console.log(`[api] Backend läuft auf http://${HOST}:${info.port}`)
})
