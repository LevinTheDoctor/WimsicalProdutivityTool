/**
 * Kleine Oberflächen-Töne, synthetisiert per Web Audio API.
 *
 * Bewusst ohne Audiodateien: Am Arbeitsrechner lassen sich keine Assets
 * herunterladen, und ein paar Oszillator-Töne passen ohnehin besser zum
 * Pixel-Look als Samples. Die Töne sind kurz (< 150 ms) und leise – das Tool
 * soll reagieren, nicht ablenken.
 */

/** Die verfügbaren Klänge und ihre Charakteristik. */
type Klang =
  | 'klick'
  | 'hover'
  | 'erledigt'
  | 'fehler'
  | 'verschoben'
  | 'speichern'
  | 'muh'

interface KlangProfil {
  /** Tonhöhen in Hertz, nacheinander gespielt. */
  frequenzen: number[]
  /** Länge eines Einzeltons in Sekunden. */
  dauer: number
  /** Spitzenlautstärke (0–1). Bewusst niedrig gehalten. */
  lautstaerke: number
  typ: OscillatorType
}

const PROFILE: Record<Klang, KlangProfil> = {
  // Kurzer, trockener Tick für Navigation und Buttons.
  klick: { frequenzen: [880], dauer: 0.04, lautstaerke: 0.05, typ: 'square' },
  // Aufsteigende Terz als kleine Belohnung beim Abhaken.
  erledigt: { frequenzen: [660, 880, 1320], dauer: 0.07, lautstaerke: 0.07, typ: 'square' },
  // Abfallender Zweiklang – hörbar, aber nicht schrill.
  fehler: { frequenzen: [330, 220], dauer: 0.09, lautstaerke: 0.06, typ: 'sawtooth' },
  // Weicher Doppelton beim Verschieben in der Matrix.
  verschoben: { frequenzen: [520, 700], dauer: 0.05, lautstaerke: 0.05, typ: 'triangle' },
  // Sehr leiser Hauch beim Überstreichen eines Dock-Symbols. Bewusst kaum
  // hörbar – das Dock wird oft überfahren, ein lauter Ton nervte sofort.
  hover: { frequenzen: [1200], dauer: 0.025, lautstaerke: 0.02, typ: 'triangle' },
  // Kurze Bestätigung beim Speichern.
  speichern: { frequenzen: [780, 1040], dauer: 0.05, lautstaerke: 0.05, typ: 'square' },
  // Die Kuh sagt Muh: ein tiefer, abfallender Ton.
  muh: { frequenzen: [200, 160], dauer: 0.16, lautstaerke: 0.07, typ: 'sawtooth' },
}

/** Globaler Schalter, gespeist aus `data/settings.md`. */
let toeneAn = true

export function setzeToene(an: boolean): void {
  toeneAn = an
}

/**
 * Der AudioContext wird erst beim ersten Ton erzeugt.
 * Browser blockieren Audio vor der ersten Nutzerinteraktion – ein Context
 * direkt beim Laden landete deshalb dauerhaft im Zustand `suspended`.
 */
let context: AudioContext | null = null

function holeContext(): AudioContext | null {
  // `?? null` fängt Umgebungen ohne Web Audio ab, statt dort zu werfen.
  if (typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

/** Wer Bewegung reduziert haben will, will meist auch keine Geräusche. */
function bewegungReduziert(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Spielt einen Klang. Tut nichts, wenn Töne aus sind, der Nutzer reduzierte
 * Bewegung wünscht oder der Browser kein Web Audio kann.
 */
export function spiele(klang: Klang): void {
  if (!toeneAn || bewegungReduziert()) return

  const ctx = holeContext()
  if (ctx === null) return

  const profil = PROFILE[klang]
  profil.frequenzen.forEach((frequenz, index) => {
    const start = ctx.currentTime + index * profil.dauer
    const oszillator = ctx.createOscillator()
    const huellkurve = ctx.createGain()

    oszillator.type = profil.typ
    oszillator.frequency.setValueAtTime(frequenz, start)

    // Kurze Hüllkurve statt hartem Ein/Aus: sonst knackt es hörbar.
    huellkurve.gain.setValueAtTime(0, start)
    huellkurve.gain.linearRampToValueAtTime(profil.lautstaerke, start + 0.005)
    huellkurve.gain.exponentialRampToValueAtTime(0.0001, start + profil.dauer)

    oszillator.connect(huellkurve).connect(ctx.destination)
    oszillator.start(start)
    oszillator.stop(start + profil.dauer)
  })
}
