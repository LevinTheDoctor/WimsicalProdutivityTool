import { useEffect, useState } from 'react'
import { LuX } from 'react-icons/lu'
import { spiele } from '../../shared/sound.ts'
import type { AnziehsacheManifest, KuhManifest } from './manifest.ts'

interface KuhEditorProps {
  offen: boolean
  /** Namen der gespeicherten Anziehsachen aus `data/settings.md`. */
  sachen: string[]
  /** Automatisch getragen, aber nicht gespeichert – z. B. Kopfhörer bei Musik. */
  automatisch: string[]
  speichern: (sachen: string[]) => void
  schliessen: () => void
}

/**
 * Der Ankleide-Kasten. Öffnet sich mit einem Klick auf die Kuh.
 *
 * Die Auswahl landet in `data/settings.md` – wie alles andere also auch in
 * Neovim änderbar.
 */
export function KuhEditor({
  offen,
  sachen,
  automatisch,
  speichern,
  schliessen,
}: KuhEditorProps) {
  const [verfuegbar, setVerfuegbar] = useState<AnziehsacheManifest[]>([])

  // Welche Teile es gibt, steht im Manifest des Generators – nicht hier.
  useEffect(() => {
    let abgebrochen = false
    fetch('/sprites/kuh.json')
      .then((antwort) => antwort.json() as Promise<KuhManifest>)
      .then((manifest) => {
        if (!abgebrochen) setVerfuegbar(manifest.anziehsachen)
      })
      .catch(() => undefined)
    return () => {
      abgebrochen = true
    }
  }, [])

  if (!offen) return null

  const umschalten = (name: string) => {
    const neu = sachen.includes(name)
      ? sachen.filter((eintrag) => eintrag !== name)
      : [...sachen, name]
    speichern(neu)
    spiele('klick')
  }

  return (
    <div className="pointer-events-auto mb-4 w-[min(92vw,26rem)]">
      <div className="pixelrahmen-dick m-2 bg-flaeche p-3">
        <header className="mb-3 flex items-center gap-3">
          <h3 className="schriftpixel text-[10px] text-lila">Kuh anziehen</h3>
          <button
            type="button"
            onClick={schliessen}
            title="Schließen"
            className="ml-auto p-1 text-gedimmt hover:text-text"
          >
            <LuX aria-hidden className="size-4" />
            <span className="sr-only">Schließen</span>
          </button>
        </header>

        <div className="flex flex-wrap gap-2">
          {verfuegbar.map((sache) => {
            const anGespeichert = sachen.includes(sache.name)
            const anAutomatisch = automatisch.includes(sache.name)
            return (
              <button
                key={sache.name}
                type="button"
                onClick={() => umschalten(sache.name)}
                aria-pressed={anGespeichert}
                className={`schriftpixel px-3 py-2 text-[8px] ${
                  anGespeichert
                    ? 'bg-lila text-hintergrund'
                    : anAutomatisch
                      ? 'bg-cyan/30 text-cyan'
                      : 'bg-zeile text-gedimmt'
                }`}
                title={
                  anAutomatisch && !anGespeichert
                    ? 'Trägt sie gerade automatisch'
                    : undefined
                }
              >
                {sache.beschriftung}
              </button>
            )
          })}
        </div>

        <p className="mt-3 text-[11px] text-gedimmt">
          Gespeichert in <code className="font-mono">data/settings.md</code>. Die
          Kopfhörer setzt sie von selbst auf, solange das Musik-Panel offen ist.
        </p>
      </div>
    </div>
  )
}
