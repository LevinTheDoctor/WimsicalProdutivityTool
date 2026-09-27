import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import { LuTriangleAlert } from 'react-icons/lu'
import { QUADRANTEN, type Ticket } from '../../../shared/types.ts'
import { INBOX, feldVon, istFeld, type Feld } from '../../shared/quadranten.ts'
import type { useTickets } from '../tickets/useTickets.ts'
import { QuadrantFeld } from './QuadrantFeld.tsx'
import { TicketKarte } from './TicketKarte.tsx'

interface EisenhowerPanelProps {
  daten: ReturnType<typeof useTickets>
  /** Öffnet ein Ticket in der Ticketansicht. */
  oeffneTicket: (id: string) => void
}

/**
 * Die Eisenhower-Matrix: Inbox plus vier Quadranten, Karten per Drag & Drop
 * verschiebbar. Das Schreiben passiert optimistisch mit Rücknahme im Fehlerfall
 * (siehe `verschieben` in `useTickets`).
 */
export function EisenhowerPanel({ daten, oeffneTicket }: EisenhowerPanelProps) {
  const { tickets, laedt, fehler, verschieben } = daten
  const [gezogen, setGezogen] = useState<Ticket | null>(null)
  const [hinweis, setHinweis] = useState<string | null>(null)

  const sensoren = useSensors(
    // Erst ab acht Pixeln Bewegung gilt es als Ziehen – sonst würde jeder
    // Klick auf den Griff schon eine Ziehgeste auslösen.
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  /** Tickets nach Feld gruppieren – einmal pro Änderung statt je Feld. */
  const nachFeld = useMemo(() => {
    const gruppen = new Map<Feld, Ticket[]>()
    for (const feld of [INBOX, ...QUADRANTEN] as Feld[]) gruppen.set(feld, [])
    for (const ticket of tickets) gruppen.get(feldVon(ticket.quadrant))?.push(ticket)
    return gruppen
  }, [tickets])

  const beiZiehStart = (event: DragStartEvent) => {
    setGezogen(tickets.find((ticket) => ticket.id === event.active.id) ?? null)
  }

  const beiZiehEnde = async (event: DragEndEvent) => {
    setGezogen(null)
    const ziel = event.over?.id
    if (!istFeld(ziel)) return

    const ticket = tickets.find((eintrag) => eintrag.id === event.active.id)
    // Auf dasselbe Feld gezogen: nichts tun, sonst schriebe man die Datei umsonst.
    if (ticket === undefined || feldVon(ticket.quadrant) === ziel) return

    setHinweis(await verschieben(ticket.id, ziel))
  }

  if (fehler !== null) {
    return (
      <p className="pixelrahmen m-1 bg-flaeche p-5 text-sm text-rot">
        Backend nicht erreichbar: {fehler}
      </p>
    )
  }

  const karten = (feld: Feld) =>
    (nachFeld.get(feld) ?? []).map((ticket) => (
      <TicketKarte key={ticket.id} ticket={ticket} beiKlick={oeffneTicket} />
    ))

  return (
    <DndContext sensors={sensoren} onDragStart={beiZiehStart} onDragEnd={beiZiehEnde}>
      {hinweis !== null && (
        <p className="m-1 mb-3 flex items-center gap-3 bg-rot/15 p-3 text-xs text-rot">
          <LuTriangleAlert aria-hidden className="size-4 shrink-0" />
          {hinweis}
          <button
            type="button"
            onClick={() => setHinweis(null)}
            className="schriftpixel ml-auto bg-zeile px-2 py-1 text-[8px] text-text"
          >
            OK
          </button>
        </p>
      )}

      {laedt && <p className="m-1 mb-3 text-xs text-gedimmt">lädt …</p>}

      {/* Links die Inbox als hohe Spalte, rechts die vier Quadranten als 2x2.
          Unter `lg` stapelt sich alles untereinander. */}
      <div className="grid gap-2 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <QuadrantFeld feld={INBOX} anzahl={nachFeld.get(INBOX)?.length ?? 0}>
          {karten(INBOX)}
        </QuadrantFeld>

        <div className="grid gap-2 sm:grid-cols-2">
          {QUADRANTEN.map((quadrant) => (
            <QuadrantFeld
              key={quadrant}
              feld={quadrant}
              anzahl={nachFeld.get(quadrant)?.length ?? 0}
            >
              {karten(quadrant)}
            </QuadrantFeld>
          ))}
        </div>
      </div>

      <p className="m-1 mt-3 text-[11px] text-gedimmt">
        Karten am Griff links ziehen. Ohne Maus lässt sich der Quadrant auch in
        der Detailansicht eines Tickets setzen.
      </p>

      {/* Die Overlay-Karte hängt am Zeiger und liegt über allem – ohne sie
          würde die Karte beim Ziehen an den Rändern ihres Feldes beschnitten. */}
      <DragOverlay dropAnimation={null}>
        {gezogen === null ? null : (
          <div className="pixelrahmen opacity-90">
            <TicketKarte ticket={gezogen} beiKlick={() => undefined} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
