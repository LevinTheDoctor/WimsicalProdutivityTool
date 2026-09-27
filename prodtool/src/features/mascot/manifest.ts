import type { KuhZustand } from './kuhZustand.ts'

/**
 * Typen für `public/sprites/kuh.json`.
 *
 * Framegröße, Frameanzahl, Tempo und die Liste der Anziehsachen stehen nur im
 * Manifest, das der Python-Generator schreibt. Dadurch kann sich die Zeichnung
 * ändern, ohne dass hier Zahlen oder Dateinamen nachgezogen werden müssen.
 */

export interface ZustandsManifest {
  datei: string
  frames: number
  fps: number
}

export interface AnziehsacheManifest {
  name: string
  beschriftung: string
  /** Zustand → Dateiname des zugehörigen Sprite-Sheets. */
  dateien: Record<KuhZustand, string>
}

export interface KuhManifest {
  frameBreite: number
  frameHoehe: number
  /** Faktor, mit dem der Generator die PNGs hochskaliert hat. */
  faktor: number
  zustaende: Record<KuhZustand, ZustandsManifest>
  anziehsachen: AnziehsacheManifest[]
}
