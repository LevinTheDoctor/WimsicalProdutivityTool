import { LuListTodo } from 'react-icons/lu'
import { Platzhalter } from '../../shared/Platzhalter.tsx'

/** Platzhalter bis Phase 1: Liste, Filter, Detailansicht, Vim-Editor. */
export function TicketsPanel() {
  return (
    <Platzhalter icon={LuListTodo} titel="Tickets" phase="Phase 1">
      Hier entstehen die Ticketliste mit Filtern nach Status und Tags, die
      Detailansicht und der Markdown-Editor mit Vim-Modus. Die Daten liegen
      schon bereit – siehe die Live-Vorschau unten.
    </Platzhalter>
  )
}
