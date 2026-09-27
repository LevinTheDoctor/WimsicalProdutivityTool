import { useCallback, useEffect, useRef, useState } from 'react'
import type { Link, LinkAenderung } from '../../../shared/types.ts'
import { api, type NeuerLink } from '../../shared/api.ts'
import { useStream } from '../../shared/useStream.ts'

/**
 * Lädt die gespeicherten Links und hält sie über den Live-Sync aktuell –
 * dasselbe Muster wie `useTickets` und `useEvents`.
 */
export function useLinks() {
  const [links, setLinks] = useState<Link[]>([])
  const [laedt, setLaedt] = useState(true)
  const [fehler, setFehler] = useState<string | null>(null)

  const laden = useCallback(async () => {
    try {
      setLinks(await api.links())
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

  useStream('links', () => void laden())

  // Dieselbe Sperre wie bei den Tickets: Eine gedrückt gehaltene Eingabetaste
  // auf der Anlegen-Schaltfläche darf keine Dateiflut auslösen.
  const legtAn = useRef(false)

  const anlegen = useCallback(
    async (neu: NeuerLink) => {
      if (legtAn.current) return null
      legtAn.current = true
      try {
        const angelegt = await api.linkAnlegen(neu)
        await laden()
        return angelegt
      } finally {
        legtAn.current = false
      }
    },
    [laden],
  )

  const aendern = useCallback(
    async (id: string, aenderung: LinkAenderung) => {
      const geaendert = await api.linkAendern(id, aenderung)
      await laden()
      return geaendert
    },
    [laden],
  )

  const loeschen = useCallback(
    async (id: string) => {
      await api.linkLoeschen(id)
      await laden()
    },
    [laden],
  )

  return { links, laedt, fehler, anlegen, aendern, loeschen }
}
