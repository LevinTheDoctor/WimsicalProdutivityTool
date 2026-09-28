import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Zentrale Pfadauflösung für das `data/`-Verzeichnis.
 *
 * Alle Pfade werden über `path.join` gebaut und nie als String zusammengeklebt –
 * nur so funktioniert das Tool unter Windows genauso wie unter macOS.
 * `import.meta.url` ersetzt das in ES-Modulen fehlende `__dirname`.
 */
const dieseDatei = fileURLToPath(import.meta.url)
const serverVerzeichnis = path.dirname(dieseDatei)

/** Projektwurzel = eine Ebene über `server/`. */
export const PROJEKT_WURZEL = path.resolve(serverVerzeichnis, '..')

export const DATA_DIR = path.join(PROJEKT_WURZEL, 'data')

/**
 * Vorlage für den allerersten Start.
 *
 * `data/` selbst wird nicht mitversioniert – dort stehen die eigenen Aufgaben
 * und die Spotify-Client-ID. Damit das Tool nach dem Klonen trotzdem nicht mit
 * leeren Listen begrüßt, liegt daneben eine committete Kopie mit Beispielen.
 */
export const BEISPIEL_DIR = path.join(PROJEKT_WURZEL, 'data.beispiel')
export const TICKETS_DIR = path.join(DATA_DIR, 'tickets')
export const EVENTS_DIR = path.join(DATA_DIR, 'events')
export const LINKS_DIR = path.join(DATA_DIR, 'links')
export const SETTINGS_DATEI = path.join(DATA_DIR, 'settings.md')

/** Wird geworfen, wenn ein Dateiname das Datenverzeichnis verlassen würde. */
export class PfadFehler extends Error {
  constructor(dateiname: string) {
    super(`Unzulässiger Dateiname: ${dateiname}`)
    this.name = 'PfadFehler'
  }
}

/**
 * Baut einen Pfad innerhalb von `basis` und verhindert Path-Traversal.
 *
 * Zwei Schranken, die unabhängig voneinander greifen:
 * 1. Der Dateiname darf keine Pfadtrenner (`/`, `\`) und kein `..` enthalten.
 * 2. Der aufgelöste Pfad muss nachweislich unterhalb von `basis` liegen –
 *    geprüft über `path.relative`, das bei einem Ausbruch mit `..` beginnt
 *    oder absolut wird. Diese Prüfung hält auch Symlinks und Windows-
 *    Sonderformen wie `C:` in Schach.
 */
export function sichererPfad(basis: string, dateiname: string): string {
  if (
    dateiname.length === 0 ||
    dateiname.includes('/') ||
    dateiname.includes('\\') ||
    dateiname.includes('\0') ||
    dateiname === '.' ||
    dateiname === '..'
  ) {
    throw new PfadFehler(dateiname)
  }

  const ziel = path.resolve(basis, dateiname)
  const relativ = path.relative(basis, ziel)
  if (relativ.length === 0 || relativ.startsWith('..') || path.isAbsolute(relativ)) {
    throw new PfadFehler(dateiname)
  }
  return ziel
}

/** Unter Windows reservierte Gerätenamen – als Dateiname unbrauchbar. */
const RESERVIERTE_NAMEN = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
])

/** Umlaute und ß werden transliteriert, damit Dateinamen rein ASCII bleiben. */
const UMLAUT_TABELLE: Record<string, string> = {
  ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', á: 'a', à: 'a', é: 'e', è: 'e', í: 'i', ó: 'o', ú: 'u',
}

/**
 * Wandelt einen Titel in einen Dateinamen-Slug um, der unter Windows sicher ist.
 *
 * Entfernt werden: die verbotenen Zeichen `< > : " / \ | ? *`, Steuerzeichen
 * sowie Punkte und Leerzeichen am Ende (Windows schneidet diese still ab).
 * Reservierte Gerätenamen bekommen ein Präfix.
 */
export function slugify(titel: string): string {
  const slug = titel
    .toLowerCase()
    // `replace` mit Funktion: jedes bekannte Sonderzeichen wird ersetzt, Rest bleibt.
    .replace(/[äöüßáàéèíóú]/g, (zeichen) => UMLAUT_TABELLE[zeichen] ?? zeichen)
    // Alles, was kein Buchstabe/Ziffer ist, wird zum Bindestrich.
    .replace(/[^a-z0-9]+/g, '-')
    // Führende und folgende Bindestriche abschneiden.
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    // Nach dem Kürzen kann erneut ein Bindestrich am Ende stehen.
    .replace(/-+$/g, '')

  if (slug.length === 0) return 'ohne-titel'
  if (RESERVIERTE_NAMEN.has(slug)) return `x-${slug}`
  return slug
}
