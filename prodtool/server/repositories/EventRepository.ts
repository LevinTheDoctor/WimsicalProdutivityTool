import { unlink } from 'node:fs/promises'
import { z } from 'zod'
import type { CalendarEvent } from '../../shared/types.ts'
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

/** Frontmatter aus einem Termin bauen – `id` und `body` gehören nicht hinein. */
function zuFrontmatter(event: CalendarEvent): Record<string, unknown> {
  const daten: Record<string, unknown> = { titel: event.titel, datum: event.datum }
  if (event.start !== undefined) daten.start = event.start
  if (event.ende !== undefined) daten.ende = event.ende
  if (event.ort !== undefined) daten.ort = event.ort
  return daten
}

/** Legt einen neuen Termin an. */
export async function anlegen(event: CalendarEvent): Promise<CalendarEvent> {
  const pfad = sichererPfad(EVENTS_DIR, `${event.id}.md`)
  await schreiben(pfad, zuFrontmatter(event), event.body)
  return event
}

/** Aktualisiert einen Termin teilweise. `null`, wenn die ID unbekannt ist. */
export async function aktualisieren(
  id: string,
  aenderung: Partial<Omit<CalendarEvent, 'id'>>,
): Promise<CalendarEvent | null> {
  const vorhanden = await nachId(id)
  if (vorhanden === null) return null
  const aktualisiert: CalendarEvent = { ...vorhanden, ...aenderung }
  await schreiben(
    sichererPfad(EVENTS_DIR, `${id}.md`),
    zuFrontmatter(aktualisiert),
    aktualisiert.body,
  )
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
