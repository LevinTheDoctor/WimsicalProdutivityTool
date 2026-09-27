/**
 * Wo der Mauszeiger gerade über dem Dock steht – in Pixeln ab dem linken Rand
 * der Leiste, oder `null`, wenn die Maus das Dock verlassen hat.
 *
 * Bewusst ein Modulwert statt React-State: Sowohl die Vergrößerung als auch die
 * Kuh lesen diesen Wert in ihrer `requestAnimationFrame`-Schleife, also bis zu
 * sechzigmal pro Sekunde. Über State würde das die halbe App neu rendern.
 *
 * Fachlich ist der Zeiger zugleich das *Hindernis*: Genau unter ihm ist ein
 * Dock-Symbol am größten und ragt aus der Leiste heraus – dort springt die Kuh.
 */

let zeigerX: number | null = null

export function setzeZeiger(x: number | null): void {
  zeigerX = x
}

export function holeZeiger(): number | null {
  return zeigerX
}
