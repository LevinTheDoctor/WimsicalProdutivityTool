import { useCallback, useEffect, useState } from 'react'
import type { Ticket, TicketAenderung } from '../../../shared/types.ts'
import { api, type NeuesTicket } from '../../shared/api.ts'
import { useStream } from '../../shared/useStream.ts'
import { feiere } from '../mascot/ereignisse.ts'
import { spiele } from '../../shared/sound.ts'
import { quadrantFuer, type Feld } from '../../shared/quadranten.ts'

/**
 * Lädt die Tickets und hält sie über den Live-Sync aktuell.
 *
 * Alle Schreibvorgänge laufen über diesen Hook, damit die Liste danach genau
 * einmal neu geladen wird – die Datei ist die Wahrheit, nicht der Zustand im
 * Browser.
 */
export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [laedt, setLaedt] = useState(true)
  const [fehler, setFehler] = useState<string | null>(null)

  const laden = useCallback(async () => {
    try {
      setTickets(await api.tickets())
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

  // Ändert jemand eine Datei – im Browser oder in Neovim – kommt das hier an.
  useStream('tickets', () => void laden())

  const anlegen = useCallback(
    async (neu: NeuesTicket) => {
      const angelegt = await api.ticketAnlegen(neu)
      await laden()
      return angelegt
    },
    [laden],
  )

  const aendern = useCallback(
    async (id: string, aenderung: TicketAenderung) => {
      const vorher = tickets.find((ticket) => ticket.id === id)
      const geaendert = await api.ticketAendern(id, aenderung)
      // Erst jetzt jubeln: vorher könnte der Schreibvorgang noch scheitern.
      if (aenderung.status === 'erledigt' && vorher?.status !== 'erledigt') {
        spiele('erledigt')
        feiere()
      }
      await laden()
      return geaendert
    },
    [laden, tickets],
  )

  const loeschen = useCallback(
    async (id: string) => {
      await api.ticketLoeschen(id)
      await laden()
    },
    [laden],
  )

  /**
   * Verschiebt ein Ticket in ein Feld der Matrix – **optimistisch**.
   *
   * Beim Ziehen muss die Karte sofort am Ziel liegen, sonst springt sie sichtbar
   * zurück, bis der Server geantwortet hat. Schlägt das Schreiben fehl, wird
   * genau dieses eine Ticket zurückgesetzt (nicht die ganze Liste) – so geht
   * eine zwischenzeitlich eingetroffene Live-Sync-Aktualisierung nicht verloren.
   *
   * @returns eine Fehlermeldung, oder `null` bei Erfolg.
   */
  const verschieben = useCallback(async (id: string, feld: Feld) => {
    const quadrant = quadrantFuer(feld)
    let vorheriges: Ticket['quadrant']

    setTickets((liste) =>
      liste.map((ticket) => {
        if (ticket.id !== id) return ticket
        vorheriges = ticket.quadrant
        return { ...ticket, quadrant: quadrant ?? undefined }
      }),
    )

    try {
      await api.ticketAendern(id, { quadrant })
      spiele('verschoben')
      return null
    } catch (ursache) {
      // Rollback nur für dieses Ticket.
      setTickets((liste) =>
        liste.map((ticket) =>
          ticket.id === id ? { ...ticket, quadrant: vorheriges } : ticket,
        ),
      )
      spiele('fehler')
      return ursache instanceof Error ? ursache.message : 'Verschieben fehlgeschlagen'
    }
  }, [])

  return { tickets, laedt, fehler, laden, anlegen, aendern, loeschen, verschieben }
}
