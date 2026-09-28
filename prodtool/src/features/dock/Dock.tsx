import { useRef, useState } from 'react'
import { ANSICHTEN, ANSICHT_TITEL, type Ansicht } from '../../shared/ansichten.ts'
import { useMediaQuery } from '../../shared/useMediaQuery.ts'
import { spiele } from '../../shared/sound.ts'
import type { CalendarEvent, Ticket } from '../../../shared/types.ts'
import { Kuh } from '../mascot/Kuh.tsx'
import { KuhEditor } from '../mascot/KuhEditor.tsx'
import { MusikPanel } from '../spotify/MusikPanel.tsx'
import { DockSymbol } from './DockSymbol.tsx'
import { useDockVergroesserung } from './useDockVergroesserung.ts'

interface DockProps {
  ansicht: Ansicht
  setzeAnsicht: (ansicht: Ansicht) => void
  toeneAn: boolean
  schalteToene: () => void
  neuesTicket: () => void
  /** Solange ein Ticket angelegt wird, bleibt die Schaltfläche gesperrt. */
  legtTicketAn: boolean
  musikOffen: boolean
  schalteMusik: () => void
  /** Gespeicherte Anziehsachen der Kuh. */
  kuhSachen: string[]
  speichereKuhSachen: (sachen: string[]) => void
  /** Für das Briefing in der Sprechblase. */
  tickets: Ticket[]
  events: CalendarEvent[]
  /** Ob Vergrößerung und Kuh-Animation laufen dürfen. */
  bewegungErlaubt: boolean
}

/**
 * Das Dock am unteren Rand – Navigation links, Schnellaktionen rechts,
 * getrennt wie im Vorbild. Darauf läuft die Kuh hin und her.
 */
export function Dock({
  ansicht,
  setzeAnsicht,
  toeneAn,
  schalteToene,
  neuesTicket,
  legtTicketAn,
  musikOffen,
  schalteMusik,
  kuhSachen,
  speichereKuhSachen,
  tickets,
  events,
  bewegungErlaubt,
}: DockProps) {
  const [ankleidenOffen, setAnkleidenOffen] = useState(false)
  // Ob gerade wirklich etwas läuft – das meldet das Musik-Panel von sich aus.
  const [musikLaeuft, setMusikLaeuft] = useState(false)

  // Sobald Musik läuft, setzt sie die Kopfhörer auf – ohne dass das in den
  // Einstellungen landet. Das offene Panel allein genügt nicht: Entscheidend
  // ist, ob tatsächlich etwas spielt.
  const automatisch = musikLaeuft ? ['kopfhoerer'] : []
  const getragen = [...new Set([...kuhSachen, ...automatisch])]
  const leisteRef = useRef<HTMLDivElement | null>(null)

  // Vergrößern nur dort, wo es Sinn ergibt:
  // - mit einem echten Zeigegerät (auf Touch gibt es kein Hover, die Leiste
  //   bliebe sonst in einem halb vergrößerten Zustand hängen),
  // - ab einer Mindestbreite. Denn beim Vergrößern darf die Leiste nicht
  //   scrollen, und in einem sehr schmalen Fenster liefen die Symbole sonst
  //   seitlich aus dem Bild heraus und wären nicht mehr erreichbar.
  const zeigergeraet = useMediaQuery('(hover: hover) and (pointer: fine)')
  const breitGenug = useMediaQuery('(min-width: 640px)')
  const vergroessert = bewegungErlaubt && zeigergeraet && breitGenug

  const { registriere, beiMausbewegung, beiVerlassen } = useDockVergroesserung(
    vergroessert,
    leisteRef,
  )

  /** Beim Überfahren eines neuen Symbols ein sehr leiser Hauch. */
  const hover = () => spiele('hover')

  const wechsle = (ziel: Ansicht) => {
    setzeAnsicht(ziel)
    spiele('klick')
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center pb-4">
      {/* Das Musik-Panel sitzt über der Leiste, aber außerhalb des Bereichs,
          in dem die Kuh läuft – sonst stünde sie auf dem Panel statt auf dem Dock. */}
      <MusikPanel offen={musikOffen} beiWiedergabe={setMusikLaeuft} />

      <KuhEditor
        offen={ankleidenOffen}
        sachen={kuhSachen}
        automatisch={automatisch}
        speichern={speichereKuhSachen}
        schliessen={() => setAnkleidenOffen(false)}
      />

      <div className="pointer-events-auto relative">
        {/* Die Kuh gehört ins Dock-Gerüst, damit sie dessen Breite kennt und
            beim Fenstergrößenändern automatisch mitwandert. */}
        <Kuh
          leisteRef={leisteRef}
          bewegungErlaubt={bewegungErlaubt}
          reagiertAufDock={vergroessert}
          sachen={getragen}
          tickets={tickets}
          events={events}
          beiKlick={() => setAnkleidenOffen((vorher) => !vorher)}
          zeigtBriefing={!ankleidenOffen}
        />

        <div
          ref={leisteRef}
          onMouseMove={beiMausbewegung}
          onMouseLeave={beiVerlassen}
          // Beim Vergrößern muss die Leiste **sichtbar überlaufen**: Ein
          // wachsendes Symbol ragt oben heraus, mit `overflow: auto` würde es
          // abgeschnitten. Ohne Vergrößerung (Touch) darf stattdessen
          // gescrollt werden, damit auf schmalen Geräten alles erreichbar ist.
          className={`pixelrahmen-dick flex max-w-[92vw] items-end gap-3 bg-flaeche px-4 py-2 sm:gap-4 sm:px-5 ${
            vergroessert ? 'overflow-visible' : 'overflow-x-auto'
          }`}
        >
          {ANSICHTEN.map((ziel, index) => (
            <DockSymbol
              key={ziel}
              icon={ziel}
              label={ANSICHT_TITEL[ziel]}
              aktiv={ziel === ansicht}
              index={index}
              registriere={registriere}
              beiKlick={() => wechsle(ziel)}
              beiHover={hover}
            />
          ))}

          {/* Pixel-Trenner zwischen Bereichen und Aktionen. */}
          <span
            aria-hidden
            className="mb-2 h-8 w-1 shrink-0 self-center bg-zeile"
          />

          <DockSymbol
            icon="musik"
            label={musikOffen ? 'Musik zuklappen' : 'Musik aufklappen'}
            aktiv={musikOffen}
            index={ANSICHTEN.length}
            registriere={registriere}
            beiKlick={() => {
              schalteMusik()
              spiele('klick')
            }}
            beiHover={hover}
          />
          <DockSymbol
            icon="neu"
            label="Neues Ticket"
            index={ANSICHTEN.length + 1}
            registriere={registriere}
            gesperrt={legtTicketAn}
            beiKlick={() => {
              neuesTicket()
              spiele('klick')
            }}
            beiHover={hover}
          />
          <DockSymbol
            icon={toeneAn ? 'ton-an' : 'ton-aus'}
            label={toeneAn ? 'Töne aus' : 'Töne an'}
            index={ANSICHTEN.length + 2}
            registriere={registriere}
            beiKlick={schalteToene}
            beiHover={hover}
          />
        </div>
      </div>
    </div>
  )
}
