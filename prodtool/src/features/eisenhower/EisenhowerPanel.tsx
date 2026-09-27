import { LuLayoutGrid } from 'react-icons/lu'
import { Platzhalter } from '../../shared/Platzhalter.tsx'

/** Platzhalter bis Phase 2: vier Quadranten plus Inbox mit Drag & Drop. */
export function EisenhowerPanel() {
  return (
    <Platzhalter icon={LuLayoutGrid} titel="Eisenhower-Matrix" phase="Phase 2">
      Vier Quadranten (sofort, planen, delegieren, streichen) und eine Inbox.
      Ein Ticket per Drag &amp; Drop zu verschieben setzt sein Feld
      <code className="mx-1 rounded bg-zeile px-1 font-mono text-xs">quadrant</code>
      direkt in der Markdown-Datei.
    </Platzhalter>
  )
}
