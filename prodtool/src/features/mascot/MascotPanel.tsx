import { spiele } from '../../shared/sound.ts'
import { Platzhalter } from '../../shared/Platzhalter.tsx'
import { feiere } from './ereignisse.ts'

/** Erklärt das Maskottchen und lässt es auf Knopfdruck jubeln. */
export function MascotPanel() {
  return (
    <Platzhalter icon="kuh" titel="Pixel-Kuh" phase="Phase 1">
      <p>
        Die Kuh fährt auf dem Dock hin und her. Sie legt zwischendurch Pausen
        ein, freut sich über erledigte Tickets und schläft nach fünf Minuten
        ohne Eingabe ein. Anstupsen kannst du sie mit einem Klick.
      </p>
      <p className="mt-3">
        Die Sprites stammen aus dem Python-Generator in
        <code className="mx-1 bg-zeile px-1 font-mono text-xs">Assets/</code>
        und liegen als PNG im Repository – das Tool selbst braucht kein Python.
      </p>
      <button
        type="button"
        onClick={() => {
          feiere()
          spiele('muh')
        }}
        className="schriftpixel mt-4 bg-lila px-3 py-2 text-[8px] text-hintergrund"
      >
        Kuh jubeln lassen
      </button>
    </Platzhalter>
  )
}
