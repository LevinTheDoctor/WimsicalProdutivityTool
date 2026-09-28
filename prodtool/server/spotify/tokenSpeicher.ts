import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { PROJEKT_WURZEL } from '../paths.ts'

/**
 * Ablage für die Spotify-Token.
 *
 * Bewusst **nicht** unter `data/`: Dieser Ordner wird mitversioniert, und ein
 * Refresh-Token gehört niemals in ein Git-Repository. Er liegt stattdessen in
 * `.local/`, das die `.gitignore` ausschließt.
 */

const LOCAL_DIR = path.join(PROJEKT_WURZEL, '.local')
const TOKEN_DATEI = path.join(LOCAL_DIR, 'spotify.json')

export interface Token {
  zugriffsToken: string
  aktualisierungsToken: string
  /** Zeitpunkt in Millisekunden, ab dem der Zugriffs-Token ungültig ist. */
  ablauf: number
  scope: string
}

export async function lesen(): Promise<Token | null> {
  try {
    const roh = await readFile(TOKEN_DATEI, 'utf8')
    const daten = JSON.parse(roh) as Partial<Token>
    if (
      typeof daten.zugriffsToken !== 'string' ||
      typeof daten.aktualisierungsToken !== 'string' ||
      typeof daten.ablauf !== 'number'
    ) {
      return null
    }
    return {
      zugriffsToken: daten.zugriffsToken,
      aktualisierungsToken: daten.aktualisierungsToken,
      ablauf: daten.ablauf,
      scope: daten.scope ?? '',
    }
  } catch {
    // Noch nie angemeldet, oder die Datei ist unlesbar.
    return null
  }
}

export async function schreiben(token: Token): Promise<void> {
  await mkdir(LOCAL_DIR, { recursive: true })
  await writeFile(TOKEN_DATEI, `${JSON.stringify(token, null, 2)}\n`, 'utf8')
  try {
    // Nur der Besitzer darf lesen. Unter Windows ist das weitgehend wirkungslos,
    // schadet aber nichts – dort schützt die Benutzerkontentrennung.
    await chmod(TOKEN_DATEI, 0o600)
  } catch {
    // Dateisysteme ohne Rechteverwaltung: dann eben ohne.
  }
}

export async function loeschen(): Promise<void> {
  await rm(TOKEN_DATEI, { force: true })
}
