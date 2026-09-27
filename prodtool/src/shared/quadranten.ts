import { QUADRANTEN, type Quadrant } from '../../shared/types.ts'

/**
 * Beschreibung der Eisenhower-Felder für die Oberfläche.
 *
 * Die Inbox ist fachlich **kein** Quadrant, sondern das Fehlen eines solchen
 * (`quadrant` ist dann nicht gesetzt). Fürs Brett braucht sie aber eine
 * Spalte wie jedes andere Feld – deshalb dieser erweiterte Typ.
 */

export const INBOX = 'inbox'
export type Feld = Quadrant | typeof INBOX

/** Reihenfolge auf dem Brett: Inbox zuerst, dann die vier Quadranten. */
export const FELDER: readonly Feld[] = [INBOX, ...QUADRANTEN]

export interface FeldInfo {
  titel: string
  /** Die Einordnung nach Eisenhower. */
  achse: string
  /** Was man mit den Aufgaben tun soll. */
  rat: string
  /** Tailwind-Klasse für die Akzentfarbe des Feldes. */
  farbe: string
}

export const FELD_INFO: Record<Feld, FeldInfo> = {
  inbox: {
    titel: 'Inbox',
    achse: 'noch nicht einsortiert',
    rat: 'Einordnen',
    farbe: 'text-gedimmt',
  },
  sofort: {
    titel: 'Sofort',
    achse: 'wichtig · dringend',
    rat: 'Selbst erledigen, jetzt',
    farbe: 'text-rot',
  },
  planen: {
    titel: 'Planen',
    achse: 'wichtig · nicht dringend',
    rat: 'Termin dafür setzen',
    farbe: 'text-gruen',
  },
  delegieren: {
    titel: 'Delegieren',
    achse: 'nicht wichtig · dringend',
    rat: 'Abgeben',
    farbe: 'text-orange',
  },
  streichen: {
    titel: 'Streichen',
    achse: 'nicht wichtig · nicht dringend',
    rat: 'Weglassen',
    farbe: 'text-gedimmt',
  },
}

/** Das Feld, in dem ein Ticket liegt. Ohne Quadrant ist das die Inbox. */
export function feldVon(quadrant: Quadrant | undefined): Feld {
  return quadrant ?? INBOX
}

/**
 * Wert fürs `PATCH`: In der Inbox hat das Ticket keinen Quadranten, und `null`
 * löscht das Feld in der Datei – `undefined` würde beim Serialisieren
 * verschwinden und damit gar nichts ändern.
 */
export function quadrantFuer(feld: Feld): Quadrant | null {
  return feld === INBOX ? null : feld
}

/** Prüft, ob ein beliebiger Wert ein gültiges Feld ist. */
export function istFeld(wert: unknown): wert is Feld {
  return typeof wert === 'string' && (FELDER as readonly string[]).includes(wert)
}
