import { access, unlink } from 'node:fs/promises'
import { z } from 'zod'
import type { CalendarEvent, CalendarEventAenderung } from '../../shared/types.ts'
import { EVENTS_DIR, sichererPfad, slugify } from '../paths.ts'
import { lesen, markdownDateien, schreiben } from './markdown.ts'

/**
 * Repository für Kalendertermine. Dateiname und ID sind identisch:
 * `2026-10-02-review.md` → ID `2026-10-02-review`. Dadurch sortiert das
 * Verzeichnis von sich aus chronologisch.
 */

/** Gültige Termin-ID: Datum plus Kleinbuchstaben-Slug. */
export const EVENT_ID_MUSTER = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/

/** YAML liefert Datumswerte teils als `Date` – auf `YYYY-MM-DD` normalisieren. */
const isoDatum = z
  .union([z.string(), z.date()])
  .transform((wert) =>
    wert instanceof Date ? wert.toISOString().slice(0, 10) : wert.trim(),
  )
  .refine((wert) => /^\d{4}-\d{2}-\d{2}$/.test(wert), {
    message: 'Datum muss im Format YYYY-MM-DD vorliegen',
  })

/** Uhrzeiten kommen als `HH:MM`; YAML macht daraus manchmal eine Zahl. */
const uhrzeit = z
  .union([z.string(), z.number()])
  .transform((wert) => String(wert).trim())
  .refine((wert) => /^\d{1,2}:\d{2}$/.test(wert), {
    message: 'Uhrzeit muss im Format HH:MM vorliegen',
  })
  // Auf zwei Stellen auffüllen, damit sich Zeiten als String sortieren lassen.
  .transform((wert) => wert.padStart(5, '0'))

const eventFrontmatter = z.object({
  titel: z.string().min(1),
  datum: isoDatum,
  start: uhrzeit.optional(),
  ende: uhrzeit.optional(),
  ort: z.string().optional(),
})

/** Dateiname ohne `.md` ist die ID. */
function idAusDateiname(dateiname: string): string {
  return dateiname.slice(0, -'.md'.length)
}

/** Liest und validiert eine Termindatei; `null` bei kaputtem Frontmatter. */
async function eventAusDatei(dateiname: string): Promise<CalendarEvent | null> {
  const pfad = sichererPfad(EVENTS_DIR, dateiname)
  const { daten, body } = await lesen(pfad)
  const ergebnis = eventFrontmatter.safeParse(daten)
  if (!ergebnis.success) {
    console.warn(`[events] ${dateiname} übersprungen:`, z.prettifyError(ergebnis.error))
    return null
  }
  return { id: idAusDateiname(dateiname), ...ergebnis.data, body }
}

/** Alle Termine, chronologisch nach Datum und Startzeit. */
export async function alle(): Promise<CalendarEvent[]> {
  const dateien = await markdownDateien(EVENTS_DIR)
  const ergebnisse = await Promise.all(dateien.map(eventAusDatei))
  return ergebnisse
    .filter((eintrag): eintrag is CalendarEvent => eintrag !== null)
    .sort((a, b) =>
      // Erst nach Datum, bei Gleichstand nach Startzeit; ganztägige zuerst.
      a.datum === b.datum
        ? (a.start ?? '').localeCompare(b.start ?? '')
        : a.datum.localeCompare(b.datum),
    )
}

/** Ein einzelner Termin oder `null`. */
export async function nachId(id: string): Promise<CalendarEvent | null> {
  if (!EVENT_ID_MUSTER.test(id)) return null
  return eventAusDatei(`${id}.md`).catch(() => null)
}

/** Baut die ID eines neuen Termins aus Datum und Titel. */
export function bildeId(datum: string, titel: string): string {
  return `${datum}-${slugify(titel)}`
}

/** Gibt es diese Datei schon? */
async function existiert(id: string): Promise<boolean> {
  try {
    await access(sichererPfad(EVENTS_DIR, `${id}.md`))
    return true
  } catch {
    return false
  }
}

/**
 * Sucht eine noch freie ID, indem sie bei Bedarf durchnummeriert wird.
 *
 * Zwei Termine am selben Tag mit demselben Titel sind völlig normal – ohne
 * diesen Schritt würde der zweite den ersten überschreiben.
 */
async function freieId(basis: string, ausser?: string): Promise<string> {
  if (basis === ausser || !(await existiert(basis))) return basis
  for (let nummer = 2; nummer < 100; nummer += 1) {
    const kandidat = `${basis}-${nummer}`
    if (kandidat === ausser || !(await existiert(kandidat))) return kandidat
  }
  throw new Error(`Keine freie ID für ${basis} gefunden`)
}

/**
 * Führt eine Teiländerung mit dem vorhandenen Termin zusammen.
 *
 * Wie bei den Tickets reicht ein Spread nicht: Nicht erwähnte Felder müssen
 * unangetastet bleiben, und `null` soll ein optionales Feld gezielt löschen.
 */
function zusammenfuehren(
  vorhanden: CalendarEvent,
  aenderung: CalendarEventAenderung,
): CalendarEvent {
  const ergebnis: CalendarEvent = { ...vorhanden }
  if (aenderung.titel !== undefined) ergebnis.titel = aenderung.titel
  if (aenderung.datum !== undefined) ergebnis.datum = aenderung.datum
  if (aenderung.body !== undefined) ergebnis.body = aenderung.body

  for (const feld of ['start', 'ende', 'ort'] as const) {
    const wert = aenderung[feld]
    if (wert === undefined) continue
    if (wert === null) delete ergebnis[feld]
    else ergebnis[feld] = wert
  }
  return ergebnis
}

/** Frontmatter aus einem Termin bauen – `id` und `body` gehören nicht hinein. */
function zuFrontmatter(event: CalendarEvent): Record<string, unknown> {
  const daten: Record<string, unknown> = { titel: event.titel, datum: event.datum }
  if (event.start !== undefined) daten.start = event.start
  if (event.ende !== undefined) daten.ende = event.ende
  if (event.ort !== undefined) daten.ort = event.ort
  return daten
}

/** Legt einen neuen Termin an; die ID wird bei Bedarf durchnummeriert. */
export async function anlegen(event: CalendarEvent): Promise<CalendarEvent> {
  const id = await freieId(event.id)
  const angelegt: CalendarEvent = { ...event, id }
  await schreiben(
    sichererPfad(EVENTS_DIR, `${id}.md`),
    zuFrontmatter(angelegt),
    angelegt.body,
  )
  return angelegt
}

/**
 * Aktualisiert einen Termin teilweise. `null`, wenn die ID unbekannt ist.
 *
 * Verschiebt sich das **Datum**, wandert auch die Datei mit: Der Dateiname
 * beginnt mit dem Datum, und nur so bleibt `data/events/` von sich aus
 * chronologisch sortiert. Der Slug-Teil bleibt dabei stehen – ihn bei jeder
 * Titeländerung mitzuziehen würde bei jedem Speichern eine Datei umbenennen
 * und offene Editor-Puffer zerreißen.
 */
export async function aktualisieren(
  id: string,
  aenderung: CalendarEventAenderung,
): Promise<CalendarEvent | null> {
  const vorhanden = await nachId(id)
  if (vorhanden === null) return null

  const aktualisiert = zusammenfuehren(vorhanden, aenderung)
  // Alles hinter `YYYY-MM-DD-` ist der Slug-Teil der bisherigen ID.
  const slugTeil = id.slice('YYYY-MM-DD-'.length)
  const neueId = await freieId(`${aktualisiert.datum}-${slugTeil}`, id)
  aktualisiert.id = neueId

  await schreiben(
    sichererPfad(EVENTS_DIR, `${neueId}.md`),
    zuFrontmatter(aktualisiert),
    aktualisiert.body,
  )
  // Erst nach dem erfolgreichen Schreiben die alte Datei entfernen, sonst
  // stünde bei einem Fehler dazwischen gar nichts mehr da.
  if (neueId !== id) await unlink(sichererPfad(EVENTS_DIR, `${id}.md`))

  return aktualisiert
}

/** Löscht einen Termin. `false`, wenn die ID unbekannt war. */
export async function loeschen(id: string): Promise<boolean> {
  if (!EVENT_ID_MUSTER.test(id)) return false
  const vorhanden = await nachId(id)
  if (vorhanden === null) return false
  await unlink(sichererPfad(EVENTS_DIR, `${id}.md`))
  return true
}
