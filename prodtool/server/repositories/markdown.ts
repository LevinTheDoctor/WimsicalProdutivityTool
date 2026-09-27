import { readFile, readdir, writeFile } from 'node:fs/promises'
import matter from 'gray-matter'

/** Eine gelesene Markdown-Datei, zerlegt in Frontmatter und Rumpf. */
export interface MarkdownDatei {
  /** Rohes Frontmatter – noch ungeprüft, deshalb `unknown` statt `any`. */
  daten: Record<string, unknown>
  /** Markdown unterhalb des Frontmatters, exakt wie in der Datei. */
  body: string
}

/**
 * Liest eine Markdown-Datei und trennt YAML-Frontmatter vom Rumpf.
 *
 * `gray-matter` liefert den Rumpf inklusive führendem Zeilenumbruch; der wird
 * hier entfernt, damit der Body im Editor sauber beginnt. Alles Weitere bleibt
 * unangetastet – Einrückung, Leerzeilen und Formatierung aus Neovim überleben.
 */
export async function lesen(pfad: string): Promise<MarkdownDatei> {
  const roh = await readFile(pfad, 'utf8')
  const { data, content } = matter(roh)
  return { daten: data as Record<string, unknown>, body: content.replace(/^\n+/, '') }
}

/**
 * Schreibt Frontmatter und Body zurück.
 *
 * Der Body wird **nicht** verändert, nur neu angehängt. So bleibt der vom
 * Nutzer von Hand geschriebene Markdown-Text Zeichen für Zeichen erhalten,
 * während das Tool ausschließlich die Frontmatter-Felder pflegt.
 *
 * Geschrieben wird mit `\n`: Git normalisiert über `.gitattributes` ohnehin auf
 * LF, und Neovim wie VS Code kommen unter Windows damit problemlos zurecht.
 */
export async function schreiben(
  pfad: string,
  daten: Record<string, unknown>,
  body: string,
): Promise<void> {
  // `matter.stringify` erzeugt den kompletten Dateiinhalt inkl. `---`-Trennern.
  const inhalt = matter.stringify(`${body.replace(/\s+$/, '')}\n`, daten)
  await writeFile(pfad, inhalt, 'utf8')
}

/** Listet alle `.md`-Dateien eines Verzeichnisses, alphabetisch sortiert. */
export async function markdownDateien(verzeichnis: string): Promise<string[]> {
  const eintraege = await readdir(verzeichnis, { withFileTypes: true })
  return eintraege
    .filter((eintrag) => eintrag.isFile() && eintrag.name.endsWith('.md'))
    .map((eintrag) => eintrag.name)
    .sort((a, b) => a.localeCompare(b, 'de'))
}
