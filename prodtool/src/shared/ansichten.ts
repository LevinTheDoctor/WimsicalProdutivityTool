/**
 * Die Hauptbereiche der Anwendung.
 *
 * Liegt in `shared/`, weil sowohl das Dock als auch die App-Shell die Liste
 * braucht – so gibt es keine zweite Aufzählung, die auseinanderlaufen könnte.
 */

// Musik steht bewusst **nicht** hier: Es ist kein Bereich, sondern ein
// einklappbares Panel über dem Dock. Als eigener Bereich würde die Wiedergabe
// bei jedem Wechsel abbrechen.
//
// Die Kuh ebenfalls nicht: Sie sitzt ohnehin immer sichtbar auf dem Dock, und
// angezogen wird sie per Klick auf sie selbst.
export const ANSICHTEN = ['tickets', 'matrix', 'kalender', 'links'] as const
export type Ansicht = (typeof ANSICHTEN)[number]

/** Beschriftung im Dock-Tooltip. Der Icon-Dateiname ist gleich dem Schlüssel. */
export const ANSICHT_TITEL: Record<Ansicht, string> = {
  tickets: 'Tickets',
  matrix: 'Matrix',
  kalender: 'Kalender',
  links: 'Links',
}
