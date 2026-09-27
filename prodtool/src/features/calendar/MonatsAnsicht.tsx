import type { CalendarEvent, Ticket } from '../../../shared/types.ts'
import { Eintrag } from './Eintrag.tsx'
import {
  beschriftung,
  eintraegeAmTag,
  heuteIso,
  imMonat,
  monatsRaster,
  zuIso,
  type Kalendereintrag,
} from './kalenderModell.ts'

interface MonatsAnsichtProps {
  anker: Date
  events: CalendarEvent[]
  tickets: Ticket[]
  beiEintrag: (eintrag: Kalendereintrag) => void
  beiTag: (iso: string) => void
}

/** Wie viele Einträge eine Tageszelle zeigt, bevor sie zusammenfasst. */
const MAX_SICHTBAR = 3

/**
 * Monatsansicht: sechs Wochen à sieben Tage, Montag zuerst.
 *
 * Eigenbau statt Kalender-Library – die Logik sind ein paar Zeilen `date-fns`
 * (siehe `kalenderModell.ts`), und so bleibt die Pixel-Optik unter Kontrolle.
 */
export function MonatsAnsicht({
  anker,
  events,
  tickets,
  beiEintrag,
  beiTag,
}: MonatsAnsichtProps) {
  const tage = monatsRaster(anker)
  const heute = heuteIso()
  // Die ersten sieben Tage des Rasters liefern die Wochentagsnamen.
  const kopfzeile = tage.slice(0, 7)

  return (
    <div className="pixelrahmen m-1 bg-flaeche p-2">
      <div className="grid grid-cols-7 gap-1">
        {kopfzeile.map((tag) => (
          <div
            key={`kopf-${tag.getDay()}`}
            className="schriftpixel px-1 py-2 text-center text-[8px] text-gedimmt"
          >
            {beschriftung.wochentagKurz(tag)}
          </div>
        ))}

        {tage.map((tag) => {
          const iso = zuIso(tag)
          const eintraege = eintraegeAmTag(iso, events, tickets)
          const istHeute = iso === heute
          const gehoert = imMonat(tag, anker)

          return (
            <div
              key={iso}
              className={`flex min-h-24 flex-col gap-0.5 p-1 ${
                gehoert ? 'bg-hintergrund' : 'bg-hintergrund/40'
              } ${istHeute ? 'outline-2 outline-lila' : ''}`}
            >
              <button
                type="button"
                onClick={() => beiTag(iso)}
                title={`Termin am ${beschriftung.tagVoll(tag)} anlegen`}
                className={`schriftpixel self-start px-1 text-[8px] ${
                  istHeute
                    ? 'bg-lila text-hintergrund'
                    : gehoert
                      ? 'text-text hover:text-lila'
                      : 'text-gedimmt'
                }`}
              >
                {beschriftung.tagImMonat(tag)}
              </button>

              {eintraege.slice(0, MAX_SICHTBAR).map((eintrag) => (
                <Eintrag
                  key={`${eintrag.art}-${eintrag.id}`}
                  eintrag={eintrag}
                  klein
                  beiKlick={beiEintrag}
                />
              ))}

              {eintraege.length > MAX_SICHTBAR && (
                <span className="px-1 text-[10px] text-gedimmt">
                  + {eintraege.length - MAX_SICHTBAR} weitere
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
