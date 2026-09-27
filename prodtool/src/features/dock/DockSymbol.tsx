import { useEffect, useRef } from 'react'

interface DockSymbolProps {
  /** Dateiname ohne Endung in `public/sprites/icons/`. */
  icon: string
  label: string
  aktiv?: boolean
  /** Gesperrt, solange die zugehörige Aktion läuft. */
  gesperrt?: boolean
  index: number
  registriere: (element: HTMLElement | null, index: number) => void
  beiKlick: () => void
  beiHover: () => void
}

/**
 * Ein einzelnes Dock-Symbol.
 *
 * Die Vergrößerung kommt über die CSS-Variable `--skala`, die der Hook von
 * außen ans Element schreibt. Das Symbol selbst weiß nichts davon – es reicht
 * die Variable an `transform` weiter.
 */
export function DockSymbol({
  icon,
  label,
  aktiv = false,
  gesperrt = false,
  index,
  registriere,
  beiKlick,
  beiHover,
}: DockSymbolProps) {
  const ref = useRef<HTMLButtonElement | null>(null)

  // An- und Abmelden beim Vergrößerungs-Hook.
  useEffect(() => {
    const element = ref.current
    registriere(element, index)
    return () => registriere(null, index)
  }, [index, registriere])

  return (
    <button
      ref={ref}
      type="button"
      onClick={beiKlick}
      onMouseEnter={beiHover}
      // Gesperrt verhindert auch die Tastenwiederholung: Hält man Enter auf
      // einer fokussierten Schaltfläche, feuert der Browser den Klick sonst
      // im Dauerfeuer.
      disabled={gesperrt}
      aria-current={aktiv ? 'page' : undefined}
      // `group` erlaubt es dem Tooltip unten, auf das Überfahren zu reagieren.
      className="group relative flex shrink-0 flex-col items-center disabled:opacity-40"
      style={{
        // Nach oben wachsen statt das Layout zu verschieben.
        transform: 'scale(var(--skala, 1))',
        transformOrigin: 'bottom center',
        transition: 'transform 90ms ease-out',
      }}
    >
      <span className="pointer-events-none absolute bottom-full mb-3 hidden whitespace-nowrap bg-flaeche px-2 py-1 text-[8px] text-text opacity-0 transition-opacity group-hover:opacity-100 sm:block">
        <span className="schriftpixel">{label}</span>
      </span>

      <img
        src={`/sprites/icons/${icon}${aktiv ? '-aktiv' : ''}.png`}
        alt=""
        width={32}
        height={32}
        // Die PNGs sind 4-fach vorskaliert (64 px) und werden hier exakt
        // halbiert – das bleibt mit `pixelig` scharf und flimmerfrei.
        className="pixelig size-8"
      />

      {/* Punkt-Marke unter dem aktiven Bereich, wie im Vorbild. */}
      <span
        className={`mt-1 size-1 ${aktiv ? 'bg-lila' : 'bg-transparent'}`}
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </button>
  )
}
