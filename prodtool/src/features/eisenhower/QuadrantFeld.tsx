import { useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import { FELD_INFO, type Feld } from '../../shared/quadranten.ts'

interface QuadrantFeldProps {
  feld: Feld
  anzahl: number
  children: ReactNode
}

/**
 * Ein Ablagefeld der Matrix. Die Kennung des Droppables ist der Feldname –
 * beim Loslassen liest `EisenhowerPanel` ihn direkt als Ziel aus.
 */
export function QuadrantFeld({ feld, anzahl, children }: QuadrantFeldProps) {
  const { setNodeRef, isOver } = useDroppable({ id: feld })
  const info = FELD_INFO[feld]

  return (
    <section
      ref={setNodeRef}
      // `--rahmen` steuert die Farbe der Pixelkanten; beim Überfahren leuchtet
      // das Feld auf, damit klar ist, wo die Karte landet.
      style={{ '--rahmen': isOver ? 'var(--color-lila)' : 'var(--color-zeile)' } as React.CSSProperties}
      className={`pixelrahmen m-1 flex min-h-40 flex-col bg-flaeche p-3 transition-colors ${
        isOver ? 'bg-zeile/40' : ''
      }`}
    >
      <header className="mb-3 flex items-center gap-2">
        <img
          src={`/sprites/icons/${feld}${isOver ? '-aktiv' : ''}.png`}
          alt=""
          width={20}
          height={20}
          className="pixelig size-5 shrink-0"
        />
        <h3 className={`schriftpixel text-[9px] ${info.farbe}`}>{info.titel}</h3>
        <span className="schriftpixel ml-auto text-[8px] text-gedimmt">{anzahl}</span>
      </header>

      <p className="mb-3 text-[11px] leading-snug text-gedimmt">
        {info.achse}
        <br />
        <span className="text-text/70">{info.rat}</span>
      </p>

      <div className="flex flex-1 flex-col gap-2">{children}</div>
    </section>
  )
}
