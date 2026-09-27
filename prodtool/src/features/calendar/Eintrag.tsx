import { LuCircleCheck, LuMapPin, LuTicket } from 'react-icons/lu'
import type { Kalendereintrag } from './kalenderModell.ts'

interface EintragProps {
  eintrag: Kalendereintrag
  /** Kompakte Darstellung für die Monatsansicht. */
  klein?: boolean
  /** Füllt die Höhe des Elternelements – im Stundenraster der Wochenansicht,
   *  damit der farbige Block die Dauer des Termins zeigt. */
  fuellt?: boolean
  beiKlick: (eintrag: Kalendereintrag) => void
}

/**
 * Ein Eintrag im Kalender – Termin oder fälliges Ticket.
 *
 * Beide sehen bewusst unterschiedlich aus: Termine in Lila, Tickets in Cyan
 * mit Ticket-Symbol. Sonst wüsste man auf einen Blick nicht, was man vor sich
 * hat, und würde beim Klick etwas anderes erwarten.
 */
export function Eintrag({ eintrag, klein = false, fuellt = false, beiKlick }: EintragProps) {
  const istTicket = eintrag.art === 'ticket'
  const erledigt = eintrag.art === 'ticket' && eintrag.erledigt

  return (
    <button
      type="button"
      onClick={() => beiKlick(eintrag)}
      title={istTicket ? 'Ticket öffnen' : 'Termin bearbeiten'}
      className={`flex w-full gap-1 px-1 py-0.5 text-left ${
        fuellt ? 'h-full items-start' : 'items-center'
      } ${klein ? 'text-[10px]' : 'text-[11px]'} ${
        istTicket
          ? 'bg-cyan/15 text-cyan hover:bg-cyan/25'
          : 'bg-lila/20 text-lila hover:bg-lila/35'
      } ${erledigt ? 'opacity-50' : ''}`}
    >
      {istTicket ? (
        erledigt ? (
          <LuCircleCheck aria-hidden className="size-3 shrink-0" />
        ) : (
          <LuTicket aria-hidden className="size-3 shrink-0" />
        )
      ) : eintrag.start !== undefined ? (
        <span className="schriftpixel shrink-0 text-[7px]">{eintrag.start}</span>
      ) : null}

      <span className={`truncate ${erledigt ? 'line-through' : ''}`}>{eintrag.titel}</span>

      {!klein && eintrag.art === 'termin' && eintrag.ort !== undefined && (
        <span className="ml-auto flex shrink-0 items-center gap-1 text-gedimmt">
          <LuMapPin aria-hidden className="size-3" />
          {eintrag.ort}
        </span>
      )}
    </button>
  )
}
