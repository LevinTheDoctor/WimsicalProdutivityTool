/**
 * Winziges Pub/Sub, damit andere Features die Kuh jubeln lassen können.
 *
 * Die Alternative wäre, einen Callback durch die halbe Komponentenhierarchie
 * zu reichen – für ein einzelnes, seltenes Ereignis wäre das zu viel Gerüst.
 */

type Zuhoerer = () => void

const zuhoerer = new Set<Zuhoerer>()

/** Meldet einen Zuhörer an; die Rückgabe meldet ihn wieder ab. */
export function abonniere(zuhoerer_: Zuhoerer): () => void {
  zuhoerer.add(zuhoerer_)
  return () => zuhoerer.delete(zuhoerer_)
}

/** Löst den Jubel aus – z. B. wenn ein Ticket erledigt wurde. */
export function feiere(): void {
  for (const rufe of zuhoerer) rufe()
}
