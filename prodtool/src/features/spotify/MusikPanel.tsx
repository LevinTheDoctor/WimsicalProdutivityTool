import { useEffect, useState } from 'react'
import {
  LuExternalLink,
  LuLaptop,
  LuLogOut,
  LuPause,
  LuPlay,
  LuSkipBack,
  LuSkipForward,
} from 'react-icons/lu'
import type { SpotifyWiedergabe } from '../../../shared/types.ts'
import { spiele } from '../../shared/sound.ts'
import { useSpotify } from './useSpotify.ts'

interface MusikPanelProps {
  offen: boolean
  /** Meldet nach oben, ob gerade wirklich Musik läuft – die Kuh reagiert darauf. */
  beiWiedergabe?: (laeuft: boolean) => void
}

/** `2:07` aus Millisekunden. */
function zeit(ms: number): string {
  const gesamt = Math.floor(ms / 1000)
  const minuten = Math.floor(gesamt / 60)
  return `${minuten}:${String(gesamt % 60).padStart(2, '0')}`
}

/**
 * Das Musik-Panel über dem Dock – verbunden mit dem echten Spotify-Konto.
 *
 * Kein Embed mehr: Das Tool fragt über die Web-API, was gerade läuft, und
 * steuert die Wiedergabe auf dem Gerät, das Spotify ohnehin gerade benutzt.
 * Angemeldet wird per OAuth mit PKCE, die Anmeldung läuft über das Backend.
 */
export function MusikPanel({ offen, beiWiedergabe }: MusikPanelProps) {
  const {
    status,
    wiedergabe,
    geraete,
    fehler,
    geraeteLaden,
    steuern,
    geraetWaehlen,
    abmelden,
  } = useSpotify(offen)
  const [geraeteOffen, setGeraeteOffen] = useState(false)

  // Die Kuh soll die Kopfhörer aufsetzen, wenn wirklich etwas läuft.
  const laeuft = wiedergabe?.laeuft === true
  useEffect(() => {
    beiWiedergabe?.(laeuft)
  }, [laeuft, beiWiedergabe])

  return (
    <div
      inert={!offen}
      aria-hidden={!offen}
      className={`pointer-events-auto w-[min(92vw,30rem)] overflow-hidden transition-opacity duration-200 ${
        offen ? 'mb-4 h-auto opacity-100' : 'h-0 opacity-0'
      }`}
    >
      <div className="pixelrahmen-dick m-2 bg-flaeche p-3">
        {status === null ? (
          <p className="p-2 text-xs text-gedimmt">Spotify wird geprüft …</p>
        ) : !status.eingerichtet ? (
          <Einrichtung />
        ) : !status.verbunden ? (
          <Anmelden />
        ) : (
          <>
            <Jetztlaeuft
              wiedergabe={wiedergabe}
              premium={status.premium === true}
              steuern={steuern}
            />

            {fehler !== null && <p className="mt-2 text-[11px] text-rot">{fehler}</p>}

            <footer className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-gedimmt">
              <span className="truncate">
                {status.konto}
                {status.premium === false && ' · ohne Premium nur Anzeige'}
              </span>

              <button
                type="button"
                onClick={() => {
                  setGeraeteOffen((vorher) => !vorher)
                  if (!geraeteOffen) void geraeteLaden()
                }}
                className="ml-auto flex shrink-0 items-center gap-1 hover:text-lila"
              >
                <LuLaptop aria-hidden className="size-3" />
                {wiedergabe?.geraet ?? 'Gerät'}
              </button>

              <button
                type="button"
                onClick={() => void abmelden()}
                title="Spotify-Konto trennen"
                className="flex shrink-0 items-center gap-1 hover:text-rot"
              >
                <LuLogOut aria-hidden className="size-3" />
                Trennen
              </button>
            </footer>

            {geraeteOffen && (
              <ul className="mt-2 flex flex-col gap-1">
                {geraete.length === 0 ? (
                  <li className="text-[11px] text-gedimmt">
                    Kein Gerät gefunden. Spotify auf Handy oder Rechner öffnen –
                    dann taucht es hier auf.
                  </li>
                ) : (
                  geraete.map((geraet) => (
                    <li key={geraet.id}>
                      <button
                        type="button"
                        onClick={() => {
                          void geraetWaehlen(geraet.id)
                          setGeraeteOffen(false)
                        }}
                        className={`w-full px-2 py-1 text-left text-[11px] ${
                          geraet.aktiv ? 'bg-lila text-hintergrund' : 'bg-zeile text-text'
                        }`}
                      >
                        {geraet.name}
                        <span className="ml-2 opacity-60">{geraet.typ}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

interface JetztlaeuftProps {
  wiedergabe: SpotifyWiedergabe | null
  premium: boolean
  steuern: (befehl: string) => Promise<void>
}

/** Cover, Titel, Fortschritt und Steuerung. */
function Jetztlaeuft({ wiedergabe, premium, steuern }: JetztlaeuftProps) {
  const knopf = 'p-2 text-text disabled:text-gedimmt hover:text-lila'

  if (wiedergabe === null) {
    return (
      <div className="flex flex-col gap-2 p-1">
        <p className="text-xs text-gedimmt">
          Gerade läuft nichts. Starte Spotify auf einem Gerät – oder leg die
          Playlist aus den Einstellungen auf.
        </p>
        <button
          type="button"
          onClick={() => {
            void steuern('playlist')
            spiele('klick')
          }}
          disabled={!premium}
          className="schriftpixel self-start bg-gruen px-3 py-2 text-[8px] text-hintergrund disabled:bg-zeile disabled:text-gedimmt"
        >
          Playlist starten
        </button>
        {!premium && (
          <p className="text-[10px] text-gedimmt">
            Steuern geht nur mit Spotify Premium.
          </p>
        )}
      </div>
    )
  }

  const anteil =
    wiedergabe.dauerMs === 0 ? 0 : (wiedergabe.positionMs / wiedergabe.dauerMs) * 100

  return (
    <div className="flex items-center gap-3">
      {wiedergabe.coverUrl !== undefined && (
        <img
          src={wiedergabe.coverUrl}
          alt=""
          width={72}
          height={72}
          // Das Cover ist ein Foto – hier wäre `pixelated` fehl am Platz.
          className="size-18 shrink-0 object-cover"
        />
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-text">{wiedergabe.titel}</p>
        <p className="truncate text-xs text-gedimmt">{wiedergabe.interpret}</p>

        {/* Fortschritt als Pixelbalken, passend zum übrigen Stil. */}
        <div className="mt-2 flex items-center gap-2 text-[10px] text-gedimmt">
          <span className="shrink-0">{zeit(wiedergabe.positionMs)}</span>
          <span className="h-1 flex-1 bg-zeile">
            <span className="block h-full bg-lila" style={{ width: `${anteil}%` }} />
          </span>
          <span className="shrink-0">{zeit(wiedergabe.dauerMs)}</span>
        </div>

        <div className="mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => void steuern('zurueck')}
            disabled={!premium}
            title="Vorheriger Titel"
            className={knopf}
          >
            <LuSkipBack aria-hidden className="size-4" />
            <span className="sr-only">Vorheriger Titel</span>
          </button>
          <button
            type="button"
            onClick={() => void steuern(wiedergabe.laeuft ? 'pausieren' : 'abspielen')}
            disabled={!premium}
            title={wiedergabe.laeuft ? 'Pause' : 'Abspielen'}
            className={knopf}
          >
            {wiedergabe.laeuft ? (
              <LuPause aria-hidden className="size-5" />
            ) : (
              <LuPlay aria-hidden className="size-5" />
            )}
            <span className="sr-only">{wiedergabe.laeuft ? 'Pause' : 'Abspielen'}</span>
          </button>
          <button
            type="button"
            onClick={() => void steuern('weiter')}
            disabled={!premium}
            title="Nächster Titel"
            className={knopf}
          >
            <LuSkipForward aria-hidden className="size-4" />
            <span className="sr-only">Nächster Titel</span>
          </button>

          {wiedergabe.url !== undefined && (
            <a
              href={wiedergabe.url}
              target="_blank"
              rel="noreferrer"
              title="In Spotify öffnen"
              className="ml-auto p-2 text-gedimmt hover:text-lila"
            >
              <LuExternalLink aria-hidden className="size-4" />
              <span className="sr-only">In Spotify öffnen</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

/** Wird gezeigt, solange keine Client-ID hinterlegt ist. */
function Einrichtung() {
  return (
    <div className="flex flex-col gap-2 p-1 text-[11px] text-gedimmt">
      <p className="schriftpixel text-[9px] text-lila">Spotify einrichten</p>
      <ol className="list-decimal space-y-1 pl-4">
        <li>
          Auf{' '}
          <a
            href="https://developer.spotify.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="text-cyan underline"
          >
            developer.spotify.com/dashboard
          </a>{' '}
          eine App anlegen (kostenlos, kein Antrag nötig).
        </li>
        <li>
          Als Redirect&nbsp;URI genau eintragen:
          <code className="mt-1 block bg-zeile px-1 font-mono text-[10px] text-text">
            http://127.0.0.1:5174/api/spotify/callback
          </code>
        </li>
        <li>
          Die Client-ID in <code className="font-mono">data/settings.md</code> als{' '}
          <code className="font-mono">spotifyClientId</code> eintragen.
        </li>
      </ol>
      <p>
        Die Client-ID ist kein Geheimnis – das Verfahren (PKCE) kommt ohne
        Client-Secret aus.
      </p>
    </div>
  )
}

/** Wird gezeigt, wenn eine Client-ID da ist, aber noch keine Anmeldung. */
function Anmelden() {
  return (
    <div className="flex flex-col gap-3 p-1">
      <p className="text-xs text-gedimmt">
        Noch nicht mit deinem Spotify-Konto verbunden.
      </p>
      <a
        href="/api/spotify/login"
        className="schriftpixel self-start bg-gruen px-3 py-2 text-[8px] text-hintergrund"
      >
        Mit Spotify verbinden
      </a>
      <p className="text-[10px] text-gedimmt">
        Öffnet die Anmeldeseite von Spotify. Das Tool sieht dein Passwort nie –
        es bekommt nur ein Zugriffsrecht, das du jederzeit wieder entziehen
        kannst.
      </p>
    </div>
  )
}
