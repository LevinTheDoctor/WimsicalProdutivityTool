import type { CalendarEvent, Ticket } from '../../../shared/types.ts'
import { Eintrag } from './Eintrag.tsx'
import {
  beschriftung,
  eintraegeAmTag,
  heuteIso,
  minuten,
  wochenTage,
  zuIso,
  type Kalendereintrag,
} from './kalenderModell.ts'

interface WochenAnsichtProps {
  anker: Date
  events: CalendarEvent[]
  tickets: Ticket[]
  beiEintrag: (eintrag: Kalendereintrag) => void
  beiTag: (iso: string) => void
}

/** Sichtbarer Ausschnitt des Tages, wenn nichts anderes nötig ist. */
const STANDARD_VON = 8
const STANDARD_BIS = 19
/** Höhe einer Stunde in Pixeln. */
const STUNDE_HOCH = 44

/**
 * Wochenansicht mit Stundenraster.
 *
 * Der sichtbare Ausschnitt wächst nach Bedarf: Liegt ein Termin um 6 Uhr oder
 * um 22 Uhr, wird das Raster entsprechend erweitert, statt ihn abzuschneiden.
 */
function zeitfenster(eintraege: Kalendereintrag[][]): [number, number] {
  let von = STANDARD_VON
  let bis = STANDARD_BIS

  for (const tag of eintraege) {
    for (const eintrag of tag) {
      if (eintrag.art !== 'termin' || eintrag.start === undefined) continue
      von = Math.min(von, Math.floor(minuten(eintrag.start) / 60))
      const endMinuten = minuten(eintrag.ende ?? eintrag.start) + 60
      bis = Math.max(bis, Math.ceil(endMinuten / 60))
    }
  }
  return [von, Math.min(24, bis)]
}

export function WochenAnsicht({
  anker,
  events,
  tickets,
  beiEintrag,
  beiTag,
}: WochenAnsichtProps) {
  const tage = wochenTage(anker)
  const heute = heuteIso()
  const proTag = tage.map((tag) => eintraegeAmTag(zuIso(tag), events, tickets))
  const [von, bis] = zeitfenster(proTag)
  const stunden = Array.from({ length: bis - von }, (_, index) => von + index)
  const gesamtMinuten = (bis - von) * 60

  return (
    <div className="pixelrahmen m-1 overflow-x-auto bg-flaeche p-2">
      <div className="min-w-160">
        {/* Kopf: Wochentag und Datum */}
        <div className="grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] gap-1">
          <div />
          {tage.map((tag) => {
            const iso = zuIso(tag)
            return (
              <button
                key={iso}
                type="button"
                onClick={() => beiTag(iso)}
                title={`Termin am ${beschriftung.tagVoll(tag)} anlegen`}
                className={`schriftpixel px-1 py-2 text-center text-[8px] ${
                  iso === heute ? 'bg-lila text-hintergrund' : 'text-gedimmt hover:text-lila'
                }`}
              >
                {beschriftung.wochentagKurz(tag)} {beschriftung.tagImMonat(tag)}
              </button>
            )
          })}
        </div>

        {/* Ganztägiges: Termine ohne Uhrzeit und fällige Tickets */}
        <div className="mt-1 grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] gap-1">
          <div className="schriftpixel py-1 text-right text-[7px] text-gedimmt">ganztags</div>
          {proTag.map((eintraege, index) => (
            <div
              key={`ganztags-${zuIso(tage[index] ?? new Date())}`}
              className="flex min-h-7 flex-col gap-0.5 bg-hintergrund p-0.5"
            >
              {eintraege
                .filter((e) => e.art === 'ticket' || e.start === undefined)
                .map((eintrag) => (
                  <Eintrag
                    key={`${eintrag.art}-${eintrag.id}`}
                    eintrag={eintrag}
                    klein
                    beiKlick={beiEintrag}
                  />
                ))}
            </div>
          ))}
        </div>

        {/* Stundenraster mit absolut platzierten Terminen */}
        <div className="mt-1 grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] gap-1">
          <div className="relative" style={{ height: stunden.length * STUNDE_HOCH }}>
            {stunden.map((stunde, index) => (
              <span
                key={stunde}
                className="schriftpixel absolute right-1 text-[7px] text-gedimmt"
                style={{ top: index * STUNDE_HOCH }}
              >
                {String(stunde).padStart(2, '0')}
              </span>
            ))}
          </div>

          {proTag.map((eintraege, index) => {
            const tag = tage[index] ?? new Date()
            const iso = zuIso(tag)
            const mitZeit = eintraege.filter(
              (e) => e.art === 'termin' && e.start !== undefined,
            )

            return (
              <div
                key={`raster-${iso}`}
                className={`relative bg-hintergrund ${iso === heute ? 'outline-2 outline-lila/50' : ''}`}
                style={{ height: stunden.length * STUNDE_HOCH }}
              >
                {/* Stundenlinien */}
                {stunden.map((stunde, zeile) => (
                  <div
                    key={stunde}
                    className="absolute inset-x-0 border-t border-zeile/40"
                    style={{ top: zeile * STUNDE_HOCH }}
                  />
                ))}

                {mitZeit.map((eintrag) => {
                  if (eintrag.art !== 'termin' || eintrag.start === undefined) return null
                  const beginn = minuten(eintrag.start) - von * 60
                  const dauer = Math.max(
                    30,
                    minuten(eintrag.ende ?? eintrag.start) - minuten(eintrag.start),
                  )
                  return (
                    <div
                      key={eintrag.id}
                      className="absolute inset-x-0.5 overflow-hidden"
                      style={{
                        // Prozent statt Pixel: Das Raster darf seine Höhe
                        // ändern, ohne dass hier gerechnet werden muss.
                        top: `${(beginn / gesamtMinuten) * 100}%`,
                        height: `${(dauer / gesamtMinuten) * 100}%`,
                      }}
                    >
                      <Eintrag eintrag={eintrag} klein fuellt beiKlick={beiEintrag} />
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
