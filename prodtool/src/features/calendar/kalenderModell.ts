import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { de } from 'date-fns/locale'
import type { CalendarEvent, Ticket } from '../../../shared/types.ts'

/**
 * Datumslogik des Kalenders – bewusst ohne React und ohne Kalender-Library.
 *
 * Alle Funktionen sind reine Funktionen auf ISO-Datumsstrings (`YYYY-MM-DD`),
 * weil genau dieses Format in den Markdown-Dateien steht. Ein `Date` entsteht
 * nur dort, wo gerechnet werden muss.
 *
 * Die Woche beginnt am Montag – das kommt aus der Locale `de` und muss
 * nirgends gesondert gesetzt werden.
 */

/** Wandelt ein ISO-Datum in ein `Date` in der lokalen Zeitzone. */
export function ausIso(iso: string): Date {
  // `new Date('2026-10-02')` wäre UTC-Mitternacht und könnte je nach Zeitzone
  // auf den Vortag fallen. Deshalb die Bestandteile einzeln übergeben.
  const [jahr, monat, tag] = iso.split('-').map(Number)
  return new Date(jahr ?? 1970, (monat ?? 1) - 1, tag ?? 1)
}

/** Wandelt ein `Date` in ein ISO-Datum ohne Zeitanteil. */
export function zuIso(datum: Date): string {
  return format(datum, 'yyyy-MM-dd')
}

export function heuteIso(): string {
  return zuIso(new Date())
}

/**
 * Das Raster einer Monatsansicht: immer sechs volle Wochen ab Montag.
 *
 * Feste 42 Tage statt „so viele wie nötig", damit das Gitter beim Blättern
 * nicht in der Höhe springt.
 */
export function monatsRaster(anker: Date): Date[] {
  const start = startOfWeek(startOfMonth(anker), { locale: de })
  return eachDayOfInterval({ start, end: addDays(start, 41) })
}

/** Die sieben Tage der Woche, in der `anker` liegt – Montag bis Sonntag. */
export function wochenTage(anker: Date): Date[] {
  const start = startOfWeek(anker, { locale: de })
  return eachDayOfInterval({ start, end: endOfWeek(anker, { locale: de }) })
}

/** Liegt der Tag im Monat des Ankers? Für das Ausgrauen der Randtage. */
export function imMonat(tag: Date, anker: Date): boolean {
  return tag >= startOfMonth(anker) && tag <= endOfMonth(anker)
}

/** Beschriftungen, alle über die deutsche Locale. */
export const beschriftung = {
  monat: (datum: Date) => format(datum, 'LLLL yyyy', { locale: de }),
  woche: (tage: Date[]) => {
    const [erster] = tage
    const letzter = tage.at(-1)
    if (erster === undefined || letzter === undefined) return ''
    return `${format(erster, 'd. MMM', { locale: de })} – ${format(letzter, 'd. MMM yyyy', { locale: de })}`
  },
  wochentagKurz: (datum: Date) => format(datum, 'EEEEEE', { locale: de }),
  wochentagLang: (datum: Date) => format(datum, 'EEEE', { locale: de }),
  tagImMonat: (datum: Date) => format(datum, 'd', { locale: de }),
  tagVoll: (datum: Date) => format(datum, 'EEEE, d. MMMM yyyy', { locale: de }),
}

/**
 * Ein Eintrag im Kalender: entweder ein Termin oder ein fälliges Ticket.
 *
 * Ein Union-Type mit `art` als Unterscheider – so kann die Ansicht beide in
 * einer Liste führen und TypeScript sorgt dafür, dass jeder Zweig behandelt wird.
 */
export type Kalendereintrag =
  | { art: 'termin'; id: string; titel: string; start?: string; ende?: string; ort?: string }
  | { art: 'ticket'; id: string; titel: string; erledigt: boolean }

/** Sortierschlüssel: ganztägige Einträge zuerst, dann nach Startzeit. */
function sortierschluessel(eintrag: Kalendereintrag): string {
  return eintrag.art === 'termin' ? (eintrag.start ?? '') : ''
}

/** Alle Einträge eines Tages: Termine plus die an dem Tag fälligen Tickets. */
export function eintraegeAmTag(
  iso: string,
  events: CalendarEvent[],
  tickets: Ticket[],
): Kalendereintrag[] {
  const eintraege: Kalendereintrag[] = [
    ...events
      .filter((event) => event.datum === iso)
      .map((event) => ({
        art: 'termin' as const,
        id: event.id,
        titel: event.titel,
        ...(event.start === undefined ? {} : { start: event.start }),
        ...(event.ende === undefined ? {} : { ende: event.ende }),
        ...(event.ort === undefined ? {} : { ort: event.ort }),
      })),
    ...tickets
      .filter((ticket) => ticket.faellig === iso)
      .map((ticket) => ({
        art: 'ticket' as const,
        id: ticket.id,
        titel: ticket.titel,
        erledigt: ticket.status === 'erledigt',
      })),
  ]

  return eintraege.sort((a, b) => sortierschluessel(a).localeCompare(sortierschluessel(b)))
}

/** `HH:MM` als Minuten seit Mitternacht – Grundlage der Wochenansicht. */
export function minuten(uhrzeit: string): number {
  const [stunde, minute] = uhrzeit.split(':').map(Number)
  return (stunde ?? 0) * 60 + (minute ?? 0)
}
