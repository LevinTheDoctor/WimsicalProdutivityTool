import { unlink } from 'node:fs/promises'
import { z } from 'zod'
import type { Link, LinkAenderung } from '../../shared/types.ts'
import { LINKS_DIR, sichererPfad, slugify } from '../paths.ts'
import { lesen, markdownDateien, schreiben } from './markdown.ts'

/**
 * Repository für gespeicherte Links. Aufbau wie bei Tickets und Terminen:
 * eine Markdown-Datei je Eintrag, der Dateiname ohne `.md` ist die ID.
 */

/** Gültige Link-ID: reiner Kleinbuchstaben-Slug. */
export const LINK_ID_MUSTER = /^[a-z0-9][a-z0-9-]*$/

/** YAML liefert Datumswerte teils als `Date` – auf `YYYY-MM-DD` normalisieren. */
const isoDatum = z
  .union([z.string(), z.date()])
  .transform((wert) =>
    wert instanceof Date ? wert.toISOString().slice(0, 10) : wert.trim(),
  )
  .refine((wert) => /^\d{4}-\d{2}-\d{2}$/.test(wert), {
    message: 'Datum muss im Format YYYY-MM-DD vorliegen',
  })

/**
 * Nur `http` und `https` zulassen.
 *
 * Ohne diese Prüfung könnte in der Datei `javascript:…` stehen und im Browser
 * als anklickbarer Link landen – das wäre eine offene Tür für eingeschleusten
 * Code aus einer vermeintlich harmlosen Notizdatei.
 */
const webAdresse = z
  .string()
  .trim()
  .min(1)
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

const linkFrontmatter = z.object({
  titel: z.string().min(1),
  url: webAdresse,
  tags: z
    .union([z.array(z.string()), z.string()])
    .transform((wert) => (Array.isArray(wert) ? wert : [wert]))
    .catch([]),
  erstellt: isoDatum,
})

function idAusDateiname(dateiname: string): string {
  return dateiname.slice(0, -'.md'.length)
}

/** Liest und validiert eine Datei; `null` bei kaputtem Frontmatter. */
async function linkAusDatei(dateiname: string): Promise<Link | null> {
  const { daten, body } = await lesen(sichererPfad(LINKS_DIR, dateiname))
  const ergebnis = linkFrontmatter.safeParse(daten)
  if (!ergebnis.success) {
    console.warn(`[links] ${dateiname} übersprungen:`, z.prettifyError(ergebnis.error))
    return null
  }
  return { id: idAusDateiname(dateiname), ...ergebnis.data, body }
}

/** Alle Links, die neuesten zuerst. */
export async function alle(): Promise<Link[]> {
  const dateien = await markdownDateien(LINKS_DIR).catch(() => [])
  const ergebnisse = await Promise.all(dateien.map(linkAusDatei))
  return ergebnisse
    .filter((eintrag): eintrag is Link => eintrag !== null)
    .sort((a, b) => b.erstellt.localeCompare(a.erstellt) || a.titel.localeCompare(b.titel, 'de'))
}

export async function nachId(id: string): Promise<Link | null> {
  if (!LINK_ID_MUSTER.test(id)) return null
  return linkAusDatei(`${id}.md`).catch(() => null)
}

/** Frontmatter aus einem Link bauen – `id` und `body` gehören nicht hinein. */
function zuFrontmatter(link: Link): Record<string, unknown> {
  return { titel: link.titel, url: link.url, tags: link.tags, erstellt: link.erstellt }
}

/** Sucht eine freie ID, damit zwei gleich benannte Links sich nicht überschreiben. */
async function freieId(basis: string): Promise<string> {
  const vorhanden = new Set(await markdownDateien(LINKS_DIR).catch(() => []))
  if (!vorhanden.has(`${basis}.md`)) return basis
  for (let nummer = 2; nummer < 100; nummer += 1) {
    if (!vorhanden.has(`${basis}-${nummer}.md`)) return `${basis}-${nummer}`
  }
  throw new Error(`Keine freie ID für ${basis} gefunden`)
}

/** Legt einen Link an. Die ID entsteht aus dem Titel. */
export async function anlegen(link: Omit<Link, 'id'>): Promise<Link> {
  const id = await freieId(slugify(link.titel))
  const angelegt: Link = { ...link, id }
  await schreiben(
    sichererPfad(LINKS_DIR, `${id}.md`),
    zuFrontmatter(angelegt),
    angelegt.body,
  )
  return angelegt
}

/**
 * Aktualisiert einen Link teilweise.
 *
 * Der Dateiname bleibt stabil, auch wenn sich der Titel ändert – anders als
 * bei Terminen steckt hier keine Sortierinformation im Namen, und ein
 * Umbenennen bei jedem Speichern würde nur offene Editor-Puffer zerreißen.
 */
export async function aktualisieren(
  id: string,
  aenderung: LinkAenderung,
): Promise<Link | null> {
  const vorhanden = await nachId(id)
  if (vorhanden === null) return null

  const aktualisiert: Link = { ...vorhanden }
  if (aenderung.titel !== undefined) aktualisiert.titel = aenderung.titel
  if (aenderung.url !== undefined) aktualisiert.url = aenderung.url
  if (aenderung.tags !== undefined) aktualisiert.tags = aenderung.tags
  if (aenderung.body !== undefined) aktualisiert.body = aenderung.body

  await schreiben(
    sichererPfad(LINKS_DIR, `${id}.md`),
    zuFrontmatter(aktualisiert),
    aktualisiert.body,
  )
  return aktualisiert
}

export async function loeschen(id: string): Promise<boolean> {
  if (!LINK_ID_MUSTER.test(id)) return false
  if ((await nachId(id)) === null) return false
  await unlink(sichererPfad(LINKS_DIR, `${id}.md`))
  return true
}
