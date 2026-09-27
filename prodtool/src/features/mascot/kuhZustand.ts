/**
 * Zustandsmaschine des Maskottchens.
 *
 * Bewusst als reine Funktion ohne React: Die Kuh hat vier Zustände und eine
 * überschaubare Menge Auslöser. In einer Übergangstabelle steht auf einen
 * Blick, was wann passiert – verteilt über `if`-Ketten in Effekten wäre das
 * schnell unübersichtlich geworden.
 */

export const KUH_ZUSTAENDE = ['idle', 'rollen', 'freuen', 'schlafen'] as const
export type KuhZustand = (typeof KUH_ZUSTAENDE)[number]

/** Was der Kuh widerfahren kann. */
export type KuhEreignis =
  /** Der aktuelle Zustand ist lange genug gelaufen. */
  | 'weiter'
  /** Ein Ticket wurde erledigt oder die Kuh wurde angeklickt. */
  | 'jubel'
  /** Nutzer hat etwas getan – aufwachen. */
  | 'aktivitaet'
  /** Fünf Minuten nichts passiert. */
  | 'langeweile'

/**
 * Übergangstabelle: Zustand → Ereignis → Folgezustand.
 *
 * Nicht eingetragene Kombinationen ändern nichts. `Partial` macht das im Typ
 * sichtbar, statt jede Zelle mit dem Ausgangszustand füllen zu müssen.
 */
const UEBERGAENGE: Record<KuhZustand, Partial<Record<KuhEreignis, KuhZustand>>> = {
  // Im Stehen rollt sie irgendwann von selbst wieder los.
  idle: { weiter: 'rollen', jubel: 'freuen', langeweile: 'schlafen' },
  // Beim Rollen legt sie gelegentlich eine Pause ein.
  rollen: { weiter: 'idle', jubel: 'freuen', langeweile: 'schlafen' },
  // Nach dem Jubeln geht es normal weiter.
  freuen: { weiter: 'rollen' },
  // Aus dem Schlaf holt sie nur Aktivität oder ein Jubel.
  schlafen: { aktivitaet: 'idle', jubel: 'freuen' },
}

/** Wie lange ein Zustand mindestens läuft, bevor `weiter` greift (ms). */
export const DAUER: Record<KuhZustand, number> = {
  idle: 2_500,
  rollen: 6_000,
  // Vier Frames à 10 fps ergeben 400 ms; zweimal durchlaufen wirkt runder.
  freuen: 800,
  // Schlafen endet nicht von selbst.
  schlafen: Number.POSITIVE_INFINITY,
}

/** Nach dieser Zeit ohne Eingabe schläft die Kuh ein. */
export const EINSCHLAFEN_NACH = 5 * 60 * 1000

export function naechsterZustand(
  zustand: KuhZustand,
  ereignis: KuhEreignis,
): KuhZustand {
  // `??` lässt den Zustand unverändert, wenn die Tabelle nichts vorsieht.
  return UEBERGAENGE[zustand][ereignis] ?? zustand
}
