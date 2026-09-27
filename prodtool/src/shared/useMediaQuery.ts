import { useEffect, useState } from 'react'

/**
 * Wertet eine CSS-Medienabfrage aus und aktualisiert sich, wenn sie umschlägt.
 *
 * Wichtig ist das Mithören: Eine einmalige Abfrage beim Einhängen läge falsch,
 * sobald das Fenster verkleinert wird oder jemand im Betriebssystem „Bewegung
 * reduzieren" umstellt.
 */
export function useMediaQuery(abfrage: string): boolean {
  const [trifftZu, setTrifftZu] = useState(() => window.matchMedia(abfrage).matches)

  useEffect(() => {
    const mq = window.matchMedia(abfrage)
    const aktualisiere = () => setTrifftZu(mq.matches)
    // Einmal angleichen: Zwischen Render und Effekt kann sich etwas geändert haben.
    aktualisiere()
    mq.addEventListener('change', aktualisiere)
    return () => mq.removeEventListener('change', aktualisiere)
  }, [abfrage])

  return trifftZu
}
