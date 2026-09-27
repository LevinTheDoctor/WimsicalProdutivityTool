/**
 * Die Hauptbereiche der Anwendung.
 *
 * Liegt in `shared/`, weil sowohl das Dock als auch die App-Shell die Liste
 * braucht – so gibt es keine zweite Aufzählung, die auseinanderlaufen könnte.
 */

export const ANSICHTEN = ['tickets', 'matrix', 'kalender', 'musik', 'kuh'] as const
export type Ansicht = (typeof ANSICHTEN)[number]

/** Beschriftung im Dock-Tooltip. Der Icon-Dateiname ist gleich dem Schlüssel. */
export const ANSICHT_TITEL: Record<Ansicht, string> = {
  tickets: 'Tickets',
  matrix: 'Matrix',
  kalender: 'Kalender',
  musik: 'Musik',
  kuh: 'Kuh',
}
