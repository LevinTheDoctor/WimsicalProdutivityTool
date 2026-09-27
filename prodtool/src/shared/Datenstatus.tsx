import { useCallback, useEffect, useState } from 'react'
import { LuFileText, LuRefreshCw } from 'react-icons/lu'
import type { CalendarEvent, Ticket } from '../../shared/types.ts'
import { api } from './api.ts'
import { useStream } from './useStream.ts'

/**
 * Beleg dafür, dass die Kette Datei → Repository → API → SSE → React steht.
 *
 * Zeigt, was gerade in `data/` liegt, und lädt sich selbst neu, sobald dort
 * eine Datei geschrieben wird. Wird in Phase 1 durch die echte Ticketliste
 * ersetzt – die Mechanik dahinter bleibt dieselbe.
 */
export function Datenstatus() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [fehler, setFehler] = useState<string | null>(null)
  const [zuletzt, setZuletzt] = useState<Date | null>(null)

  // `useCallback` hält die Funktion stabil, damit der Effekt unten nicht
  // bei jedem Render erneut lädt.
  const laden = useCallback(async () => {
    try {
      // Beide Anfragen parallel – sie hängen nicht voneinander ab.
      const [geladeneTickets, geladeneEvents] = await Promise.all([
        api.tickets(),
        api.events(),
      ])
      setTickets(geladeneTickets)
      setEvents(geladeneEvents)
      setZuletzt(new Date())
      setFehler(null)
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Unbekannter Fehler')
    }
  }, [])

  // Einmaliges Laden beim Einhängen.
  useEffect(() => {
    // Die Zustände werden erst nach dem `await` in `laden` gesetzt, also nicht
    // synchron im Effekt – hier greift die Regel zu weit.
    // oxlint-disable-next-line react/set-state-in-effect
    void laden()
  }, [laden])

  // Live-Sync: Jede Änderung in data/ löst ein Neuladen aus.
  useStream('tickets', () => void laden())
  useStream('events', () => void laden())

  return (
    <section className="rounded-lg border border-zeile bg-flaeche p-6">
      <header className="mb-4 flex items-center gap-3">
        <LuRefreshCw aria-hidden className="size-5 text-gruen" />
        <h2 className="font-pixel text-sm">Live-Sync</h2>
        <span className="ml-auto text-xs text-gedimmt">
          {zuletzt === null
            ? 'lädt …'
            : `aktualisiert ${zuletzt.toLocaleTimeString('de-DE')}`}
        </span>
      </header>

      {fehler !== null ? (
        <p className="text-sm text-rot">Backend nicht erreichbar: {fehler}</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-gedimmt">
            {tickets.length} Ticket(s) und {events.length} Termin(e) in{' '}
            <code className="rounded bg-zeile px-1 font-mono text-xs">data/</code>.
            Ändere eine Datei in Neovim – diese Liste aktualisiert sich von selbst.
          </p>
          <ul className="space-y-2">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex items-center gap-3 rounded border border-zeile px-3 py-2 text-sm"
              >
                <LuFileText aria-hidden className="size-4 shrink-0 text-gedimmt" />
                <code className="font-mono text-xs text-lila">{ticket.id}</code>
                <span className="truncate">{ticket.titel}</span>
                <span className="ml-auto shrink-0 rounded bg-zeile px-2 py-0.5 text-xs text-cyan">
                  {ticket.status}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
