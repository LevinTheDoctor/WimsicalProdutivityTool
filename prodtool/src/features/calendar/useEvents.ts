import { useCallback, useEffect, useState } from 'react'
import type { CalendarEvent, CalendarEventAenderung } from '../../../shared/types.ts'
import { api, type NeuerTermin } from '../../shared/api.ts'
import { useStream } from '../../shared/useStream.ts'

/**
 * Lädt die Termine und hält sie über den Live-Sync aktuell – dasselbe Muster
 * wie `useTickets`, nur für `data/events/`.
 */
export function useEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [laedt, setLaedt] = useState(true)
  const [fehler, setFehler] = useState<string | null>(null)

  const laden = useCallback(async () => {
    try {
      setEvents(await api.events())
      setFehler(null)
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Unbekannter Fehler')
    } finally {
      setLaedt(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void laden()
  }, [laden])

  useStream('events', () => void laden())

  const anlegen = useCallback(
    async (neu: NeuerTermin) => {
      const angelegt = await api.terminAnlegen(neu)
      await laden()
      return angelegt
    },
    [laden],
  )

  const aendern = useCallback(
    async (id: string, aenderung: CalendarEventAenderung) => {
      const geaendert = await api.terminAendern(id, aenderung)
      await laden()
      return geaendert
    },
    [laden],
  )

  const loeschen = useCallback(
    async (id: string) => {
      await api.terminLoeschen(id)
      await laden()
    },
    [laden],
  )

  return { events, laedt, fehler, laden, anlegen, aendern, loeschen }
}
