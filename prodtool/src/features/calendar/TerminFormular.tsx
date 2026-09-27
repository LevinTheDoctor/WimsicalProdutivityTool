import { useState } from 'react'
import { LuSave, LuTrash2, LuX } from 'react-icons/lu'
import type { CalendarEvent, CalendarEventAenderung } from '../../../shared/types.ts'
import { spiele } from '../../shared/sound.ts'
import { MarkdownEditor } from '../tickets/MarkdownEditor.tsx'
import { beschriftung, ausIso } from './kalenderModell.ts'

/** Die Werte, die das Formular bearbeitet – alles als String wie im Eingabefeld. */
interface Werte {
  titel: string
  datum: string
  start: string
  ende: string
  ort: string
  body: string
}

interface TerminFormularProps {
  /** Vorhandener Termin, oder `null` für einen neuen. */
  termin: CalendarEvent | null
  /** Vorgabedatum beim Anlegen. */
  datum: string
  anlegen: (werte: Werte) => Promise<CalendarEvent>
  aendern: (id: string, aenderung: CalendarEventAenderung) => Promise<CalendarEvent>
  loeschen: (id: string) => Promise<void>
  schliessen: () => void
  /** Nach dem Speichern: Die ID kann sich geändert haben, wenn das Datum umzog. */
  beiGespeichert: (termin: CalendarEvent) => void
}

function ausTermin(termin: CalendarEvent | null, datum: string): Werte {
  return {
    titel: termin?.titel ?? '',
    datum: termin?.datum ?? datum,
    start: termin?.start ?? '',
    ende: termin?.ende ?? '',
    ort: termin?.ort ?? '',
    body: termin?.body ?? '',
  }
}

/**
 * Formular für einen Termin – dient zugleich zum Anlegen und zum Bearbeiten.
 *
 * Leere optionale Felder werden als `null` geschickt, nicht weggelassen: Nur so
 * lässt sich eine Uhrzeit wieder entfernen (ein fehlendes Feld hieße „nicht
 * anfassen"). Beim Anlegen entfallen sie stattdessen ganz.
 */
export function TerminFormular({
  termin,
  datum,
  anlegen,
  aendern,
  loeschen,
  schliessen,
  beiGespeichert,
}: TerminFormularProps) {
  const [werte, setWerte] = useState<Werte>(() => ausTermin(termin, datum))
  const [speichert, setSpeichert] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)

  // Wechselt die Auswahl, das Formular neu befüllen – während des Renders,
  // damit nicht kurz die Werte des vorigen Termins stehen bleiben.
  const kennung = termin?.id ?? `neu-${datum}`
  const [letzteKennung, setLetzteKennung] = useState(kennung)
  if (letzteKennung !== kennung) {
    setLetzteKennung(kennung)
    setWerte(ausTermin(termin, datum))
    setFehler(null)
  }

  const setzen = (feld: keyof Werte) => (wert: string) =>
    setWerte((vorher) => ({ ...vorher, [feld]: wert }))

  const speichern = async () => {
    if (werte.titel.trim().length === 0) {
      setFehler('Ohne Titel geht es nicht.')
      return
    }
    setSpeichert(true)
    setFehler(null)
    try {
      const gespeichert =
        termin === null
          ? await anlegen(werte)
          : await aendern(termin.id, {
              titel: werte.titel,
              datum: werte.datum,
              // Leeres Feld heißt: löschen.
              start: werte.start === '' ? null : werte.start,
              ende: werte.ende === '' ? null : werte.ende,
              ort: werte.ort === '' ? null : werte.ort,
              body: werte.body,
            })
      spiele('speichern')
      beiGespeichert(gespeichert)
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Speichern fehlgeschlagen')
      spiele('fehler')
    } finally {
      setSpeichert(false)
    }
  }

  const feldKlasse = 'bg-hintergrund px-2 py-1 text-sm text-text'

  return (
    <section className="pixelrahmen m-1 mt-4 bg-flaeche p-5">
      <header className="mb-4 flex items-center gap-3">
        <h3 className="schriftpixel text-[10px] text-lila">
          {termin === null ? 'Neuer Termin' : 'Termin'}
        </h3>
        <span className="text-xs text-gedimmt">
          {beschriftung.tagVoll(ausIso(werte.datum))}
        </span>
        {termin !== null && (
          <button
            type="button"
            onClick={() => void loeschen(termin.id).then(schliessen)}
            title="Termin löschen"
            className="ml-auto p-2 text-gedimmt hover:text-rot"
          >
            <LuTrash2 aria-hidden className="size-4" />
            <span className="sr-only">Termin löschen</span>
          </button>
        )}
        <button
          type="button"
          onClick={schliessen}
          title="Schließen"
          className={`p-2 text-gedimmt hover:text-text ${termin === null ? 'ml-auto' : ''}`}
        >
          <LuX aria-hidden className="size-4" />
          <span className="sr-only">Schließen</span>
        </button>
      </header>

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs text-gedimmt">Titel</span>
          <input
            value={werte.titel}
            onChange={(event) => setzen('titel')(event.target.value)}
            className={feldKlasse}
            autoFocus
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Datum</span>
          <input
            type="date"
            value={werte.datum}
            onChange={(event) => setzen('datum')(event.target.value)}
            className={feldKlasse}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Ort</span>
          <input
            value={werte.ort}
            onChange={(event) => setzen('ort')(event.target.value)}
            className={feldKlasse}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Beginn (leer = ganztägig)</span>
          <input
            type="time"
            value={werte.start}
            onChange={(event) => setzen('start')(event.target.value)}
            className={feldKlasse}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Ende</span>
          <input
            type="time"
            value={werte.ende}
            onChange={(event) => setzen('ende')(event.target.value)}
            className={feldKlasse}
          />
        </label>
      </div>

      <p className="mb-1 text-xs text-gedimmt">Notizen</p>
      <MarkdownEditor
        wert={werte.body}
        beiAenderung={setzen('body')}
        vimModus={false}
        beiSpeichern={() => void speichern()}
      />

      {fehler !== null && <p className="mt-2 text-xs text-rot">{fehler}</p>}

      <button
        type="button"
        onClick={() => void speichern()}
        disabled={speichert}
        className="schriftpixel mt-3 flex items-center gap-2 bg-gruen px-3 py-2 text-[8px] text-hintergrund disabled:bg-zeile disabled:text-gedimmt"
      >
        <LuSave aria-hidden className="size-3" />
        {speichert ? 'Speichert' : 'Speichern'}
      </button>
    </section>
  )
}
