import { useEffect, useState } from 'react'
import { GiCow } from 'react-icons/gi'
import type { IconType } from 'react-icons'
import {
  LuCalendarDays,
  LuLayoutGrid,
  LuListTodo,
  LuMusic4,
  LuVolume2,
  LuVolumeX,
} from 'react-icons/lu'
import { CalendarPanel } from './features/calendar/CalendarPanel.tsx'
import { EisenhowerPanel } from './features/eisenhower/EisenhowerPanel.tsx'
import { MascotPanel } from './features/mascot/MascotPanel.tsx'
import { SpotifyPanel } from './features/spotify/SpotifyPanel.tsx'
import { TicketsPanel } from './features/tickets/TicketsPanel.tsx'
import { api } from './shared/api.ts'
import { Datenstatus } from './shared/Datenstatus.tsx'
import { setzeToene, spiele } from './shared/sound.ts'

/**
 * App-Shell des Aufgaben-Tools.
 *
 * Phase 0 liefert nur das Gerüst: Navigation, Theme und den Nachweis, dass der
 * Live-Sync funktioniert. Die Panels sind Platzhalter und werden Phase für
 * Phase durch die echten Features ersetzt.
 */

/** Die Hauptbereiche der Anwendung. Union-Type statt Enum (siehe shared/types). */
const ANSICHTEN = ['tickets', 'matrix', 'kalender', 'musik', 'kuh'] as const
type Ansicht = (typeof ANSICHTEN)[number]

interface NavEintrag {
  ansicht: Ansicht
  label: string
  icon: IconType
}

const NAVIGATION: NavEintrag[] = [
  { ansicht: 'tickets', label: 'Tickets', icon: LuListTodo },
  { ansicht: 'matrix', label: 'Matrix', icon: LuLayoutGrid },
  { ansicht: 'kalender', label: 'Kalender', icon: LuCalendarDays },
  { ansicht: 'musik', label: 'Musik', icon: LuMusic4 },
  { ansicht: 'kuh', label: 'Kuh', icon: GiCow },
]

/** Ordnet jeder Ansicht ihr Panel zu – eine Tabelle statt einer switch-Kaskade. */
const PANELS: Record<Ansicht, () => React.JSX.Element> = {
  tickets: TicketsPanel,
  matrix: EisenhowerPanel,
  kalender: CalendarPanel,
  musik: SpotifyPanel,
  kuh: MascotPanel,
}

export default function App() {
  const [ansicht, setAnsicht] = useState<Ansicht>('tickets')
  const [toeneAn, setToeneAn] = useState(true)

  // Die Sound-Einstellung kommt aus data/settings.md, damit sie sich – wie
  // alles andere – direkt im Editor ändern lässt.
  useEffect(() => {
    api
      .settings()
      .then((einstellungen) => {
        setToeneAn(einstellungen.sounds)
        setzeToene(einstellungen.sounds)
      })
      .catch(() => {
        // Ohne Backend bleibt es bei der Vorgabe „an".
      })
  }, [])

  const wechsle = (ziel: Ansicht) => {
    setAnsicht(ziel)
    spiele('klick')
  }

  const schalteToene = () => {
    const neu = !toeneAn
    setToeneAn(neu)
    setzeToene(neu)
    // Beim Einschalten kurz hörbar machen, was man gerade aktiviert hat.
    if (neu) spiele('klick')
  }

  const AktivesPanel = PANELS[ansicht]

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-4 border-b border-zeile bg-flaeche px-4 py-3 sm:px-6">
        <GiCow aria-hidden className="size-7 shrink-0 text-lila" />
        <h1 className="font-pixel text-xs text-text sm:text-sm">Aufgaben-Tool</h1>

        <button
          type="button"
          onClick={schalteToene}
          // `aria-pressed` macht den Zustand des Schalters für Screenreader lesbar.
          aria-pressed={toeneAn}
          title={toeneAn ? 'Töne ausschalten' : 'Töne einschalten'}
          className="ml-auto rounded border border-zeile p-2 text-gedimmt transition-colors hover:border-lila hover:text-lila"
        >
          {toeneAn ? (
            <LuVolume2 aria-hidden className="size-4" />
          ) : (
            <LuVolumeX aria-hidden className="size-4" />
          )}
          <span className="sr-only">{toeneAn ? 'Töne sind an' : 'Töne sind aus'}</span>
        </button>
      </header>

      {/* Ab `sm` liegt die Navigation links, darunter waagerecht oben –
          so bleibt das Tool auch auf einem schmalen Fenster bedienbar. */}
      <div className="flex flex-1 flex-col sm:flex-row">
        <nav
          aria-label="Hauptbereiche"
          className="flex gap-1 overflow-x-auto border-b border-zeile bg-flaeche p-2 sm:w-44 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0"
        >
          {NAVIGATION.map(({ ansicht: ziel, label, icon: Icon }) => {
            const aktiv = ziel === ansicht
            return (
              <button
                key={ziel}
                type="button"
                onClick={() => wechsle(ziel)}
                aria-current={aktiv ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2 rounded px-3 py-2 text-sm transition-colors ${
                  aktiv
                    ? 'bg-zeile text-text'
                    : 'text-gedimmt hover:bg-zeile/50 hover:text-text'
                }`}
              >
                <Icon aria-hidden className={`size-4 ${aktiv ? 'text-lila' : ''}`} />
                {label}
              </button>
            )
          })}
        </nav>

        <main className="flex-1 space-y-6 p-4 sm:p-6">
          <AktivesPanel />
          <Datenstatus />
        </main>
      </div>

      <footer className="border-t border-zeile px-4 py-2 text-xs text-gedimmt sm:px-6">
        Läuft lokal auf 127.0.0.1 · Daten als Markdown in{' '}
        <code className="font-mono">data/</code> · Phase 0
      </footer>
    </div>
  )
}
