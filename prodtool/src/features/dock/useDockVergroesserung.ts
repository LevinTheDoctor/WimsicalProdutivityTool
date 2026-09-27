import { useCallback, useEffect, useRef } from 'react'
import { setzeZeiger } from './zeiger.ts'

/**
 * Die Vergrößerung des Docks wie in macOS.
 *
 * Jedes Symbol wächst umso stärker, je näher der Mauszeiger ihm ist. Die Skala
 * landet **nicht** im React-State, sondern direkt als CSS-Variable am Element:
 * Bei jeder Mausbewegung neu zu rendern würde bei zehn Symbolen spürbar ruckeln.
 */

/** Wie weit ein Symbol nach links und rechts „spürt", in Pixeln. */
const EINFLUSS = 110

/** Maximaler Zuwachs direkt unter dem Zeiger (0.8 = 180 % Größe). */
const MAX_ZUWACHS = 0.8

export interface DockVergroesserung {
  /** Jedes Symbol meldet sich hiermit an; die Rückgabe meldet es wieder ab. */
  registriere: (element: HTMLElement | null, index: number) => void
  beiMausbewegung: (event: React.MouseEvent) => void
  beiVerlassen: () => void
}

/**
 * @param aktiv    Ob überhaupt vergrößert wird (aus bei Touch und reduzierter Bewegung).
 * @param leisteRef Die Dock-Leiste – nötig, um die Zeigerposition relativ dazu
 *                  zu melden, damit die Kuh weiß, wo sie ausweichen muss.
 */
export function useDockVergroesserung(
  aktiv: boolean,
  leisteRef: React.RefObject<HTMLDivElement | null>,
): DockVergroesserung {
  // Index → Element. Map statt Array, weil Symbole beim Filtern wegfallen können.
  const symbole = useRef(new Map<number, HTMLElement>())
  const mausX = useRef<number | null>(null)
  const frame = useRef<number | null>(null)

  const registriere = useCallback((element: HTMLElement | null, index: number) => {
    if (element === null) symbole.current.delete(index)
    else symbole.current.set(index, element)
  }, [])

  /** Rechnet für jedes Symbol die Skala aus und schreibt sie ans Element. */
  const zeichne = useCallback(() => {
    frame.current = null
    const x = mausX.current

    for (const element of symbole.current.values()) {
      if (x === null) {
        element.style.setProperty('--skala', '1')
        continue
      }
      const kasten = element.getBoundingClientRect()
      const mitte = kasten.left + kasten.width / 2
      const abstand = Math.abs(x - mitte)
      // 1 direkt darüber, 0 außerhalb des Einflussbereichs.
      const naehe = Math.max(0, 1 - abstand / EINFLUSS)
      // Quadratisch: der Abfall wird zum Rand hin sanfter, das fühlt sich
      // näher am Vorbild an als ein linearer Verlauf.
      element.style.setProperty('--skala', String(1 + MAX_ZUWACHS * naehe ** 2))
    }
  }, [])

  const planeZeichnen = useCallback(() => {
    // Auf einen Frame drosseln: mousemove feuert weit häufiger als der Bildschirm
    // zeichnet, alles dazwischen wäre verschenkte Arbeit.
    frame.current ??= requestAnimationFrame(zeichne)
  }, [zeichne])

  const beiMausbewegung = useCallback(
    (event: React.MouseEvent) => {
      if (!aktiv) return
      mausX.current = event.clientX
      // Position relativ zur Leiste weitergeben – die Kuh rechnet in
      // Leistenkoordinaten, nicht in Fensterkoordinaten.
      const kasten = leisteRef.current?.getBoundingClientRect()
      setzeZeiger(kasten === undefined ? null : event.clientX - kasten.left)
      planeZeichnen()
    },
    [aktiv, leisteRef, planeZeichnen],
  )

  const beiVerlassen = useCallback(() => {
    mausX.current = null
    setzeZeiger(null)
    planeZeichnen()
  }, [planeZeichnen])

  // Aufräumen: ein offener Frame nach dem Aushängen liefe ins Leere, und ein
  // stehengebliebener Zeigerwert ließe die Kuh ewig springen.
  useEffect(() => {
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      setzeZeiger(null)
    }
  }, [])

  return { registriere, beiMausbewegung, beiVerlassen }
}
