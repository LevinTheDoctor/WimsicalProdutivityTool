import { unlink } from 'node:fs/promises'
import { z } from 'zod'
import {
  QUADRANTEN,
  TICKET_STATUS,
  type Ticket,
  type TicketAenderung,
} from '../../shared/types.ts'
import { sichererPfad, slugify, TICKETS_DIR } from '../paths.ts'
import { lesen, markdownDateien, schreiben } from './markdown.ts'

/**
 * Repository für Tickets. **Nur diese Klasse kennt das Dateisystem** – Routen
 * und Frontend arbeiten ausschließlich mit dem Typ `Ticket`. Dadurch ließe sich
 * der Speicher später gegen eine Datenbank tauschen, ohne die API anzufassen.
 */

/** Gültiges ID-Format. Wird vor jedem Dateizugriff geprüft. */
export const TICKET_ID_MUSTER = /^T-\d{4}$/

/**
 * YAML kennt echte Datumswerte: `faellig: 2026-10-02` kommt als `Date` an,
 * `faellig: "2026-10-02"` als String. Beides wird hier auf `YYYY-MM-DD`
 * normalisiert, damit das Frontend nur ein Format kennt.
 */
const isoDatum = z
  .union([z.string(), z.date()])
  .transform((wert) =>
    wert instanceof Date ? wert.toISOString().slice(0, 10) : wert.trim(),
  )
  .refine((wert) => /^\d{4}-\d{2}-\d{2}$/.test(wert), {
    message: 'Datum muss im Format YYYY-MM-DD vorliegen',
  })

/**
 * Schema des Ticket-Frontmatters. `catch`/`default` sorgen dafür, dass eine von
 * Hand geschriebene Datei mit kleinen Unsauberkeiten trotzdem geladen wird –
 * das Tool soll beim Tippfehler nicht die ganze Liste verweigern.
 */
const ticketFrontmatter = z.object({
  id: z.string().regex(TICKET_ID_MUSTER),
  titel: z.string().min(1),
  status: z.enum(TICKET_STATUS).catch('offen'),
  quadrant: z.enum(QUADRANTEN).optional(),
  faellig: isoDatum.optional(),
  // Tags dürfen fehlen oder als einzelner String stehen.
  tags: z
    .union([z.array(z.string()), z.string()])
    .transform((wert) => (Array.isArray(wert) ? wert : [wert]))
    .catch([]),
  erstellt: isoDatum,
})

/** Ergebnis eines Datei-Lesevorgangs inklusive des Dateinamens. */
interface TicketMitDatei {
  ticket: Ticket
  dateiname: string
}

/** Liest eine Datei und validiert sie; `null` bei kaputtem Frontmatter. */
async function ticketAusDatei(dateiname: string): Promise<TicketMitDatei | null> {
  const pfad = sichererPfad(TICKETS_DIR, dateiname)
  const { daten, body } = await lesen(pfad)
  const ergebnis = ticketFrontmatter.safeParse(daten)
  if (!ergebnis.success) {
    // Bewusst nur warnen statt werfen: eine defekte Datei darf die Liste nicht kippen.
    console.warn(`[tickets] ${dateiname} übersprungen:`, z.prettifyError(ergebnis.error))
    return null
  }
  return { ticket: { ...ergebnis.data, body }, dateiname }
}

/** Sucht den Dateinamen zu einer ID (`T-0001` → `T-0001-kurztitel.md`). */
async function dateinameZuId(id: string): Promise<string | null> {
  if (!TICKET_ID_MUSTER.test(id)) return null
  const dateien = await markdownDateien(TICKETS_DIR)
  // Der Dateiname beginnt immer mit der ID, gefolgt von `-` und dem Slug.
  return dateien.find((name) => name.startsWith(`${id}-`)) ?? null
}

/** Alle Tickets, nach ID sortiert. Defekte Dateien werden ausgelassen. */
export async function alle(): Promise<Ticket[]> {
  const dateien = await markdownDateien(TICKETS_DIR)
  // Parallel lesen – bei wenigen hundert Dateien deutlich schneller als seriell.
  const ergebnisse = await Promise.all(dateien.map(ticketAusDatei))
  return ergebnisse
    .filter((eintrag): eintrag is TicketMitDatei => eintrag !== null)
    .map((eintrag) => eintrag.ticket)
}

/** Ein einzelnes Ticket oder `null`, wenn es die ID nicht gibt. */
export async function nachId(id: string): Promise<Ticket | null> {
  const dateiname = await dateinameZuId(id)
  if (dateiname === null) return null
  const eintrag = await ticketAusDatei(dateiname)
  return eintrag?.ticket ?? null
}

/** Nächste freie ID im Format `T-0001`. */
export async function naechsteId(): Promise<string> {
  const dateien = await markdownDateien(TICKETS_DIR)
  const hoechste = dateien.reduce((max, name) => {
    const treffer = /^T-(\d{4})-/.exec(name)
    if (treffer === null) return max
    // `treffer[1]` ist wegen `noUncheckedIndexedAccess` optional typisiert.
    const nummer = Number.parseInt(treffer[1] ?? '0', 10)
    return nummer > max ? nummer : max
  }, 0)
  return `T-${String(hoechste + 1).padStart(4, '0')}`
}

/** Frontmatter aus einem Ticket-Objekt bauen (ohne `body`, ohne leere Felder). */
function zuFrontmatter(ticket: Ticket): Record<string, unknown> {
  const daten: Record<string, unknown> = {
    id: ticket.id,
    titel: ticket.titel,
    status: ticket.status,
  }
  if (ticket.quadrant !== undefined) daten.quadrant = ticket.quadrant
  if (ticket.faellig !== undefined) daten.faellig = ticket.faellig
  daten.tags = ticket.tags
  daten.erstellt = ticket.erstellt
  return daten
}

/** Legt ein neues Ticket als Datei an und gibt es zurück. */
export async function anlegen(ticket: Ticket): Promise<Ticket> {
  const dateiname = `${ticket.id}-${slugify(ticket.titel)}.md`
  const pfad = sichererPfad(TICKETS_DIR, dateiname)
  await schreiben(pfad, zuFrontmatter(ticket), ticket.body)
  return ticket
}

/**
 * Führt eine Teiländerung mit dem vorhandenen Ticket zusammen.
 *
 * Ein einfaches Spread reicht hier **nicht**: Felder, die der Aufrufer gar
 * nicht erwähnt, dürfen nicht verschwinden, und `null` muss ein optionales
 * Feld gezielt löschen. Genau das trennt diese Funktion sauber auf.
 */
function zusammenfuehren(vorhanden: Ticket, aenderung: TicketAenderung): Ticket {
  const ergebnis: Ticket = { ...vorhanden }

  if (aenderung.titel !== undefined) ergebnis.titel = aenderung.titel
  if (aenderung.status !== undefined) ergebnis.status = aenderung.status
  if (aenderung.tags !== undefined) ergebnis.tags = aenderung.tags
  if (aenderung.body !== undefined) ergebnis.body = aenderung.body

  // Bei den optionalen Feldern löscht `null` den Eintrag ganz.
  if (aenderung.quadrant !== undefined) {
    if (aenderung.quadrant === null) delete ergebnis.quadrant
    else ergebnis.quadrant = aenderung.quadrant
  }
  if (aenderung.faellig !== undefined) {
    if (aenderung.faellig === null) delete ergebnis.faellig
    else ergebnis.faellig = aenderung.faellig
  }

  return ergebnis
}

/**
 * Aktualisiert ein Ticket teilweise. `null`, wenn die ID unbekannt ist.
 * Der Dateiname bleibt stabil, auch wenn sich der Titel ändert – so brechen
 * offene Editor-Puffer und Links nicht auf.
 */
export async function aktualisieren(
  id: string,
  aenderung: TicketAenderung,
): Promise<Ticket | null> {
  const dateiname = await dateinameZuId(id)
  if (dateiname === null) return null
  const eintrag = await ticketAusDatei(dateiname)
  if (eintrag === null) return null

  const aktualisiert = zusammenfuehren(eintrag.ticket, aenderung)
  const pfad = sichererPfad(TICKETS_DIR, dateiname)
  await schreiben(pfad, zuFrontmatter(aktualisiert), aktualisiert.body)
  return aktualisiert
}

/** Löscht ein Ticket. `false`, wenn die ID unbekannt war. */
export async function loeschen(id: string): Promise<boolean> {
  const dateiname = await dateinameZuId(id)
  if (dateiname === null) return false
  await unlink(sichererPfad(TICKETS_DIR, dateiname))
  return true
}
