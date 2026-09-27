import type { ReactNode } from 'react'

interface PlatzhalterProps {
  /** Dateiname ohne Endung in `public/sprites/icons/`. */
  icon: string
  titel: string
  phase: string
  children: ReactNode
}

/**
 * Einheitliche Platzhalter-Karte für noch nicht gebaute Features.
 *
 * Bewusst eine gemeinsame Komponente statt mehrerer ähnlicher Dateien: Der
 * Aufbau ist überall gleich, nur Icon, Titel und Text unterscheiden sich.
 */
export function Platzhalter({ icon, titel, phase, children }: PlatzhalterProps) {
  return (
    <section className="pixelrahmen m-1 bg-flaeche p-6">
      <header className="mb-4 flex items-center gap-3">
        <img
          src={`/sprites/icons/${icon}-aktiv.png`}
          alt=""
          width={24}
          height={24}
          className="pixelig size-6"
        />
        <h2 className="schriftpixel text-[10px] text-text">{titel}</h2>
        <span className="schriftpixel ml-auto bg-zeile px-2 py-1 text-[8px] text-gedimmt">
          {phase}
        </span>
      </header>
      <div className="max-w-prose text-sm text-gedimmt">{children}</div>
    </section>
  )
}
