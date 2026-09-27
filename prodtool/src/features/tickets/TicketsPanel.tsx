import { useMemo, useState } from 'react'
import { LuCircle, LuCircleCheck, LuCircleDot, LuPlus } from 'react-icons/lu'
import type { IconType } from 'react-icons'
import {
  TICKET_STATUS,
  type Ticket,
  type TicketStatus,
} from '../../../shared/types.ts'
import { TicketDetail } from './TicketDetail.tsx'
import type { useTickets } from './useTickets.ts'

interface TicketsPanelProps {
  daten: ReturnType<typeof useTickets>
  /** Liegt in der App, damit auch die Matrix ein Ticket öffnen kann. */
  gewaehlt: string | null
  setzeGewaehlt: (id: string | null) => void
}

/** Symbol je Status – react-icons für die funktionale Kleinteiligkeit. */
const STATUS_ICON: Record<TicketStatus, IconType> = {
  offen: LuCircle,
  'in-arbeit': LuCircleDot,
  erledigt: LuCircleCheck,
}

const STATUS_FARBE: Record<TicketStatus, string> = {
  offen: 'text-gedimmt',
  'in-arbeit': 'text-orange',
  erledigt: 'text-gruen',
}

/**
 * Ticketliste mit Filtern und Detailansicht.
 *
 * Die Auswahl wird als ID geführt, nicht als Objekt: Nach dem Live-Sync ist
 * das Objekt ein anderes, die ID bleibt dieselbe.
 */
export function TicketsPanel({ daten, gewaehlt, setzeGewaehlt }: TicketsPanelProps) {
  const { tickets, laedt, fehler, laeuftAnlegen, anlegen, aendern, loeschen } = daten
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'alle'>('alle')
  const [tagFilter, setTagFilter] = useState<string | null>(null)

  // Alle vorkommenden Tags, einmalig und alphabetisch. `Set` entfernt Dubletten.
  const tags = useMemo(
    () => [...new Set(tickets.flatMap((ticket) => ticket.tags))].sort(),
    [tickets],
  )

  const gefiltert = useMemo(
    () =>
      tickets.filter(
        (ticket) =>
          (statusFilter === 'alle' || ticket.status === statusFilter) &&
          (tagFilter === null || ticket.tags.includes(tagFilter)),
      ),
    [tickets, statusFilter, tagFilter],
  )

  const aktuell = tickets.find((ticket) => ticket.id === gewaehlt) ?? null

  /** Hakt ein Ticket direkt in der Liste ab bzw. wieder auf. */
  const umschalten = (ticket: Ticket) =>
    void aendern(ticket.id, {
      status: ticket.status === 'erledigt' ? 'offen' : 'erledigt',
    })

  const neuAnlegen = async () => {
    const angelegt = await anlegen({ titel: 'Neues Ticket', body: '## Problem\n\n' })
    if (angelegt !== null) setzeGewaehlt(angelegt.id)
  }

  if (fehler !== null) {
    return (
      <p className="pixelrahmen m-1 bg-flaeche p-5 text-sm text-rot">
        Backend nicht erreichbar: {fehler}
      </p>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <section className="pixelrahmen m-1 bg-flaeche p-4">
        <header className="mb-4 flex items-center gap-3">
          <h2 className="schriftpixel text-[10px]">Tickets</h2>
          <span className="ml-auto text-xs text-gedimmt">
            {gefiltert.length}/{tickets.length}
          </span>
          <button
            type="button"
            onClick={() => void neuAnlegen()}
            disabled={laeuftAnlegen}
            title="Neues Ticket"
            className="bg-gruen p-1 text-hintergrund disabled:bg-zeile disabled:text-gedimmt"
          >
            <LuPlus aria-hidden className="size-4" />
            <span className="sr-only">Neues Ticket</span>
          </button>
        </header>

        {/* Filter nach Status */}
        <div className="mb-2 flex flex-wrap gap-1">
          {(['alle', ...TICKET_STATUS] as const).map((wert) => (
            <button
              key={wert}
              type="button"
              onClick={() => setStatusFilter(wert)}
              className={`schriftpixel px-2 py-1 text-[8px] ${
                statusFilter === wert ? 'bg-lila text-hintergrund' : 'bg-zeile text-gedimmt'
              }`}
            >
              {wert}
            </button>
          ))}
        </div>

        {/* Filter nach Tag */}
        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                className={`px-2 py-0.5 text-xs ${
                  tagFilter === tag ? 'bg-cyan text-hintergrund' : 'bg-zeile text-cyan'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {laedt ? (
          <p className="text-xs text-gedimmt">lädt …</p>
        ) : gefiltert.length === 0 ? (
          <p className="text-xs text-gedimmt">
            Keine Tickets. Lege eins an – oder schreib eine Datei in{' '}
            <code className="font-mono">data/tickets/</code>.
          </p>
        ) : (
          <ul className="space-y-1">
            {gefiltert.map((ticket) => {
              // `?? LuCircle` nur, damit `noUncheckedIndexedAccess` zufrieden ist –
              // die Tabelle deckt jeden Status ab.
              const Icon = STATUS_ICON[ticket.status] ?? LuCircle
              const istGewaehlt = ticket.id === gewaehlt
              return (
                <li key={ticket.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => umschalten(ticket)}
                    title={ticket.status === 'erledigt' ? 'Wieder öffnen' : 'Erledigt'}
                    className={`p-1 ${STATUS_FARBE[ticket.status] ?? ''}`}
                  >
                    <Icon aria-hidden className="size-4" />
                    <span className="sr-only">Status umschalten</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setzeGewaehlt(ticket.id)}
                    aria-current={istGewaehlt ? 'true' : undefined}
                    className={`flex min-w-0 flex-1 items-center gap-2 px-2 py-1 text-left text-sm ${
                      istGewaehlt ? 'bg-zeile text-text' : 'text-gedimmt hover:text-text'
                    }`}
                  >
                    <code className="schriftpixel shrink-0 text-[8px] text-lila">
                      {ticket.id}
                    </code>
                    <span
                      className={`truncate ${
                        ticket.status === 'erledigt' ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {ticket.titel}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {aktuell === null ? (
        <section className="pixelrahmen m-1 flex items-center justify-center bg-flaeche p-8 text-center text-sm text-gedimmt">
          Wähle links ein Ticket – oder lege mit <LuPlus aria-hidden className="mx-1 inline size-4" />
          eins an.
        </section>
      ) : (
        <TicketDetail ticket={aktuell} aendern={aendern} loeschen={loeschen} />
      )}
    </div>
  )
}
