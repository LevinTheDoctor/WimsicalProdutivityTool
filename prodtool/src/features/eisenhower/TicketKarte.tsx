import { useDraggable } from '@dnd-kit/core'
import { LuCircle, LuCircleCheck, LuCircleDot, LuGripVertical } from 'react-icons/lu'
import type { IconType } from 'react-icons'
import type { Ticket, TicketStatus } from '../../../shared/types.ts'

interface TicketKarteProps {
  ticket: Ticket
  /** Beim Anklicken das Ticket in der Ticketansicht öffnen. */
  beiKlick: (id: string) => void
}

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
 * Eine ziehbare Ticketkarte auf dem Eisenhower-Brett.
 *
 * Die Karte selbst ist anklickbar, gezogen wird am Griff links. Das trennt
 * die beiden Gesten sauber, statt sie über eine Mindest-Ziehdistanz zu raten –
 * gerade auf Touch ist das sonst kaum zuverlässig zu treffen.
 */
export function TicketKarte({ ticket, beiKlick }: TicketKarteProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
  })

  const Icon = STATUS_ICON[ticket.status] ?? LuCircle

  return (
    <div
      ref={setNodeRef}
      style={
        transform === null
          ? undefined
          : { transform: `translate(${transform.x}px, ${transform.y}px)` }
      }
      // Während des Ziehens bleibt die Karte als blasser Platzhalter liegen;
      // das sichtbare Original hängt in der DragOverlay am Zeiger.
      className={`flex items-start gap-1 bg-hintergrund p-2 ${
        isDragging ? 'opacity-30' : ''
      }`}
    >
      <button
        type="button"
        // `touch-none` verhindert, dass der Browser das Ziehen als Scrollen deutet.
        className="cursor-grab touch-none p-1 text-gedimmt hover:text-lila active:cursor-grabbing"
        {...listeners}
        {...attributes}
        aria-label={`${ticket.titel} verschieben`}
      >
        <LuGripVertical aria-hidden className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => beiKlick(ticket.id)}
        className="min-w-0 flex-1 text-left"
        title="In der Ticketansicht öffnen"
      >
        <span className="flex items-center gap-2">
          <Icon aria-hidden className={`size-3 shrink-0 ${STATUS_FARBE[ticket.status] ?? ''}`} />
          <code className="schriftpixel shrink-0 text-[8px] text-lila">{ticket.id}</code>
        </span>
        <span
          className={`mt-1 block text-sm ${
            ticket.status === 'erledigt' ? 'text-gedimmt line-through' : 'text-text'
          }`}
        >
          {ticket.titel}
        </span>
        {ticket.tags.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1">
            {ticket.tags.map((tag) => (
              <span key={tag} className="bg-zeile px-1 text-[10px] text-cyan">
                #{tag}
              </span>
            ))}
          </span>
        )}
      </button>
    </div>
  )
}
