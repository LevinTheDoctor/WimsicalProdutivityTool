import { LuCalendarDays } from 'react-icons/lu'
import { Platzhalter } from '../../shared/Platzhalter.tsx'

/** Platzhalter bis Phase 3: eigene Monats- und Wochenansicht. */
export function CalendarPanel() {
  return (
    <Platzhalter icon={LuCalendarDays} titel="Kalender" phase="Phase 3">
      Eigene Monats- und Wochenansicht, Woche beginnt montags. Termine aus
      <code className="mx-1 rounded bg-zeile px-1 font-mono text-xs">data/events/</code>
      und fällige Tickets erscheinen gemeinsam.
    </Platzhalter>
  )
}
