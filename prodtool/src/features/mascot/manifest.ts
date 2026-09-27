import type { KuhZustand } from './kuhZustand.ts'

/**
 * Typen für `public/sprites/kuh.json`.
 *
 * Framegröße, Frameanzahl und Tempo stehen nur im Manifest, das der
 * Python-Generator schreibt. Dadurch kann sich die Zeichnung ändern, ohne dass
 * hier Zahlen nachgezogen werden müssen.
 */

export interface ZustandsManifest {
  datei: string
  frames: number
  fps: number
}

export interface KuhManifest {
  frameBreite: number
  frameHoehe: number
  /** Faktor, mit dem der Generator die PNGs hochskaliert hat. */
  faktor: number
  zustaende: Record<KuhZustand, ZustandsManifest>
}
