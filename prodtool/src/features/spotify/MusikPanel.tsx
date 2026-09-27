import { useEffect, useRef, useState } from 'react'
import { LuExternalLink, LuMusic4 } from 'react-icons/lu'
import { embedAdresse, spotifyAdresse } from './spotifyEmbed.ts'

interface MusikPanelProps {
  offen: boolean
  /** Rohwert aus `data/settings.md`. */
  playlist: string | undefined
}

/**
 * Das einklappbare Spotify-Panel über dem Dock.
 *
 * Es bleibt **immer eingehängt** und wird nur auf Höhe null zusammengefaltet.
 * Würde man es beim Zuklappen aus dem Baum nehmen, bräche die Wiedergabe jedes
 * Mal ab – genau das soll ein Musik-Panel ja nicht tun.
 *
 * Eingebettet wird das offizielle Spotify-Embed per `iframe`; es braucht weder
 * API-Schlüssel noch Anmeldung im Tool.
 */
export function MusikPanel({ offen, playlist }: MusikPanelProps) {
  const adresse = embedAdresse(playlist)
  const rahmenRef = useRef<HTMLIFrameElement | null>(null)

  /**
   * Das `iframe` entsteht erst beim ersten Aufklappen und bleibt dann stehen:
   * Beim Start wird nichts von Spotify nachgeladen, und beim Zuklappen läuft
   * die Musik weiter.
   */
  const [jeGeoeffnet, setJeGeoeffnet] = useState(offen)
  if (offen && !jeGeoeffnet) setJeGeoeffnet(true)

  /**
   * Die Adresse wird **nachträglich** gesetzt, nicht als `src`-Attribut beim
   * Rendern.
   *
   * Der Grund ist eine Eigenheit des Browsers: Bekommt ein `iframe` seine
   * Adresse, solange es noch nicht gezeichnet wurde, hält Chrome es für
   * unsichtbar und stellt die Anfrage **nie** – auch später nicht mehr.
   * Genau das passierte hier, weil Aufklappen und Einhängen im selben
   * Durchlauf geschehen. (`loading="lazy"` hatte denselben Effekt und ist
   * deshalb ebenfalls nicht gesetzt.)
   *
   * Zwei verschachtelte `requestAnimationFrame` warten das nächste
   * Zeichnen ab – danach ist der Kasten vermessen und sichtbar, und das
   * Laden startet zuverlässig.
   */
  useEffect(() => {
    const rahmen = rahmenRef.current
    if (!offen || adresse === null || rahmen === null) return
    if (rahmen.src === adresse) return

    let zweiter = 0
    const erster = requestAnimationFrame(() => {
      zweiter = requestAnimationFrame(() => {
        rahmen.src = adresse
      })
    })
    return () => {
      cancelAnimationFrame(erster)
      cancelAnimationFrame(zweiter)
    }
  }, [offen, adresse])

  return (
    <div
      // `inert` nimmt den Inhalt im zugeklappten Zustand aus der Tabreihenfolge
      // und aus der Vorlesereihenfolge – sichtbar ist er ohnehin nicht.
      inert={!offen}
      aria-hidden={!offen}
      // Die Höhe springt bewusst ohne Übergang; nur die Deckkraft wird weich
      // geblendet. Eine Höhen-Animation ließe den Kasten beim Einhängen des
      // `iframe` noch auf null stehen (siehe oben).
      className={`pointer-events-auto w-[min(92vw,30rem)] overflow-hidden transition-opacity duration-200 ${
        offen ? 'mb-4 h-52 opacity-100' : 'h-0 opacity-0'
      }`}
    >
      {/* Derselbe kräftige Pixelrahmen wie am Dock, damit Panel und Leiste
          als ein Stück wirken. `m-2` lässt der Rahmenkante Platz – sie liegt
          als Schatten außerhalb des Elements. */}
      <div className="pixelrahmen-dick m-2 bg-flaeche p-2">
        {adresse === null ? (
          <p className="flex h-36 items-center gap-2 p-3 text-xs text-gedimmt">
            <LuMusic4 aria-hidden className="size-4 shrink-0" />
            Keine Playlist hinterlegt. Trage in data/settings.md ein Feld
            spotifyPlaylist mit einer Adresse von open.spotify.com ein.
          </p>
        ) : jeGeoeffnet ? (
          <iframe
            ref={rahmenRef}
            // Kein `src` hier – das setzt der Effekt oben, sobald der Kasten steht.
            title="Spotify"
            width="100%"
            height="152"
            // Nur das Nötige erlauben – kein Kamera-, Mikrofon-, Standort- oder
            // Zahlungszugriff. Ein `sandbox`-Attribut steht bewusst nicht hier:
            // damit lädt der Spotify-Player nicht, und die offizielle
            // Einbindung verwendet ebenfalls keines. Vertretbar ist das, weil
            // die Adresse aus geprüftem Typ und geprüfter ID selbst gebaut wird.
            //
            // `storage-access` ist der entscheidende Eintrag für volle Titel
            // statt 30-Sekunden-Ausschnitten: Chrome und Brave geben einem
            // fremden Rahmen seine eigenen Cookies nur noch heraus, wenn er
            // sie über die Storage Access API anfordern darf – und das muss
            // die einbettende Seite hier ausdrücklich gestatten. Ohne den
            // Eintrag sieht Spotify die Anmeldung nicht und schaltet auf
            // Vorschau. `encrypted-media` braucht der Player für die
            // DRM-Wiedergabe, `fullscreen` steht so auch in Spotifys eigener
            // Einbindung.
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; storage-access"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block border-0"
          />
        ) : (
          <div className="h-36" />
        )}

        {adresse !== null && (
          <p className="mt-1 flex items-center gap-2 px-1 text-[10px] text-gedimmt">
            <span>Nur Ausschnitte? Braucht Premium und ein Login bei Spotify.</span>
            <a
              href={spotifyAdresse(playlist) ?? '#'}
              target="_blank"
              rel="noreferrer"
              className="ml-auto flex shrink-0 items-center gap-1 text-lila hover:underline"
            >
              <LuExternalLink aria-hidden className="size-3" />
              In Spotify öffnen
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
