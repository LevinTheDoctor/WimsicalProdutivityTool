import type { IconType } from 'react-icons'
import type { ReactNode } from 'react'

interface PlatzhalterProps {
  icon: IconType
  titel: string
  phase: string
  children: ReactNode
}

/**
 * Einheitliche Platzhalter-Karte für noch nicht gebaute Features.
 *
 * Bewusst eine gemeinsame Komponente statt fünf ähnlicher Dateien: Der Aufbau
 * ist überall gleich, nur Icon, Titel und Text unterscheiden sich (DRY).
 */
export function Platzhalter({ icon: Icon, titel, phase, children }: PlatzhalterProps) {
  return (
    <section className="rounded-lg border border-zeile bg-flaeche p-6">
      <header className="mb-3 flex items-center gap-3">
        <Icon aria-hidden className="size-6 text-lila" />
        <h2 className="font-pixel text-sm text-text">{titel}</h2>
        <span className="ml-auto rounded border border-gedimmt px-2 py-0.5 text-xs text-gedimmt">
          {phase}
        </span>
      </header>
      <div className="max-w-prose text-sm text-gedimmt">{children}</div>
    </section>
  )
}
