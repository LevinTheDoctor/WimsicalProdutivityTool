import { addMonths, addWeeks } from 'date-fns'
import { useState } from 'react'
import { LuChevronLeft, LuChevronRight, LuPlus } from 'react-icons/lu'
import type { Ticket } from '../../../shared/types.ts'
import { MonatsAnsicht } from './MonatsAnsicht.tsx'
import { TerminFormular } from './TerminFormular.tsx'
import { WochenAnsicht } from './WochenAnsicht.tsx'
import { useEvents } from './useEvents.ts'
import {
  beschriftung,
  heuteIso,
  wochenTage,
  type Kalendereintrag,
} from './kalenderModell.ts'

interface CalendarPanelProps {
  /** Die Termine liegen in der App, weil auch die Kuh sie braucht. */
  termine: ReturnType<typeof useEvents>
  /** Fällige Tickets erscheinen als Einträge im Kalender. */
  tickets: Ticket[]
  /** Öffnet ein Ticket in der Ticketansicht. */
  oeffneTicket: (id: string) => void
}

const MODI = ['monat', 'woche'] as const
type Modus = (typeof MODI)[number]

/**
 * Der Kalender: eigene Monats- und Wochenansicht, Woche ab Montag.
 *
 * Neben den Terminen aus `data/events/` erscheinen hier auch die Tickets mit
 * einem Fälligkeitsdatum – deshalb bekommt das Panel die Ticketliste gereicht,
 * statt sie ein zweites Mal zu laden.
 */
export function CalendarPanel({ termine, tickets, oeffneTicket }: CalendarPanelProps) {
  const { events, fehler, anlegen, aendern, loeschen } = termine
  const [anker, setAnker] = useState(() => new Date())
  const [modus, setModus] = useState<Modus>('monat')
  /** Welcher Termin bearbeitet wird, oder ein Datum für einen neuen. */
  const [bearbeitet, setBearbeitet] = useState<
    { art: 'vorhanden'; id: string } | { art: 'neu'; datum: string } | null
  >(null)

  const blaettern = (richtung: -1 | 1) =>
    setAnker((vorher) =>
      modus === 'monat' ? addMonths(vorher, richtung) : addWeeks(vorher, richtung),
    )

  const beiEintrag = (eintrag: Kalendereintrag) => {
    if (eintrag.art === 'ticket') oeffneTicket(eintrag.id)
    else setBearbeitet({ art: 'vorhanden', id: eintrag.id })
  }

  const beiTag = (iso: string) => setBearbeitet({ art: 'neu', datum: iso })

  // Die Auswahl wird als ID geführt: Nach dem Live-Sync ist das Objekt ein
  // anderes, die ID bleibt dieselbe.
  const gewaehlt =
    bearbeitet?.art === 'vorhanden'
      ? (events.find((event) => event.id === bearbeitet.id) ?? null)
      : null

  const titel =
    modus === 'monat' ? beschriftung.monat(anker) : beschriftung.woche(wochenTage(anker))

  if (fehler !== null) {
    return (
      <p className="pixelrahmen m-1 bg-flaeche p-5 text-sm text-rot">
        Backend nicht erreichbar: {fehler}
      </p>
    )
  }

  const ansichtProps = { anker, events, tickets, beiEintrag, beiTag }

  return (
    <div>
      <header className="m-1 mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => blaettern(-1)}
          aria-label="Zurück"
          className="bg-zeile p-2 text-text hover:bg-lila hover:text-hintergrund"
        >
          <LuChevronLeft aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => setAnker(new Date())}
          className="schriftpixel bg-zeile px-3 py-2 text-[8px] text-text hover:bg-lila hover:text-hintergrund"
        >
          Heute
        </button>
        <button
          type="button"
          onClick={() => blaettern(1)}
          aria-label="Weiter"
          className="bg-zeile p-2 text-text hover:bg-lila hover:text-hintergrund"
        >
          <LuChevronRight aria-hidden className="size-4" />
        </button>

        {/* `first-letter:uppercase`, weil date-fns den Monatsnamen klein liefert. */}
        <h2 className="schriftpixel ml-2 text-[10px] text-lila first-letter:uppercase">
          {titel}
        </h2>

        <div className="ml-auto flex gap-1">
          {MODI.map((ziel) => (
            <button
              key={ziel}
              type="button"
              onClick={() => setModus(ziel)}
              className={`schriftpixel px-3 py-2 text-[8px] ${
                modus === ziel ? 'bg-lila text-hintergrund' : 'bg-zeile text-gedimmt'
              }`}
            >
              {ziel === 'monat' ? 'Monat' : 'Woche'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => beiTag(heuteIso())}
            title="Neuer Termin"
            className="bg-gruen p-2 text-hintergrund"
          >
            <LuPlus aria-hidden className="size-4" />
            <span className="sr-only">Neuer Termin</span>
          </button>
        </div>
      </header>

      {modus === 'monat' ? (
        <MonatsAnsicht {...ansichtProps} />
      ) : (
        <WochenAnsicht {...ansichtProps} />
      )}

      <p className="m-1 mt-2 text-[11px] text-gedimmt">
        Auf eine Tageszahl klicken legt dort einen Termin an. Cyanfarbene
        Einträge sind fällige Tickets.
      </p>

      {bearbeitet !== null && (
        <TerminFormular
          termin={gewaehlt}
          datum={bearbeitet.art === 'neu' ? bearbeitet.datum : (gewaehlt?.datum ?? heuteIso())}
          anlegen={anlegen}
          aendern={aendern}
          loeschen={loeschen}
          schliessen={() => setBearbeitet(null)}
          // Beim Verschieben auf einen anderen Tag ändert sich die ID mit,
          // weil der Dateiname mit dem Datum beginnt.
          beiGespeichert={(termin) => setBearbeitet({ art: 'vorhanden', id: termin.id })}
        />
      )}
    </div>
  )
}
