import { GiCow } from 'react-icons/gi'
import { Platzhalter } from '../../shared/Platzhalter.tsx'

/** Platzhalter bis Phase 4: die Pixel-Kuh als Zustandsmaschine. */
export function MascotPanel() {
  return (
    <Platzhalter icon={GiCow} titel="Pixel-Kuh" phase="Phase 4">
      Das Maskottchen rollt über den unteren Bildschirmrand, freut sich über
      erledigte Tickets und schläft nach fünf Minuten Ruhe ein. Die Sprites
      erzeugt der Python-Generator in
      <code className="mx-1 rounded bg-zeile px-1 font-mono text-xs">Assets/</code>.
    </Platzhalter>
  )
}
