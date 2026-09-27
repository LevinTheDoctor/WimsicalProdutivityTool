/**
 * Wandelt eine Spotify-Adresse in die Adresse des offiziellen Embeds um.
 *
 * Der entscheidende Punkt für die Sicherheit: Aus der Eingabe werden nur
 * **Typ und ID** herausgelesen und gegen enge Muster geprüft. Die Adresse fürs
 * `iframe` baut diese Funktion anschließend selbst zusammen. Dadurch kann aus
 * `data/settings.md` nichts in das `src`-Attribut gelangen, was nicht vorher
 * Zeichen für Zeichen geprüft wurde.
 */

/** Welche Spotify-Inhalte sich einbetten lassen. */
const TYPEN = ['playlist', 'album', 'track', 'artist', 'show', 'episode'] as const
type Typ = (typeof TYPEN)[number]

/** Spotify-IDs sind 22 Zeichen aus dem Base62-Alphabet. */
const ID_MUSTER = /^[A-Za-z0-9]{22}$/

function istTyp(wert: string): wert is Typ {
  return (TYPEN as readonly string[]).includes(wert)
}

/** Nur spotify.com selbst und echte Subdomains – nicht `boesespotify.com`. */
function istSpotifyHost(hostname: string): boolean {
  const klein = hostname.toLowerCase()
  return klein === 'spotify.com' || klein.endsWith('.spotify.com')
}

/** Zerlegt eine Eingabe in Typ und ID, oder `null`, wenn sie nicht passt. */
function zerlege(eingabe: string): { typ: string; id: string } | null {
  // Form `spotify:playlist:37i9dQ…`, wie sie Spotify beim Kopieren anbietet.
  const uri = /^spotify:([a-z]+):([A-Za-z0-9]+)$/.exec(eingabe)
  if (uri !== null) return { typ: uri[1] ?? '', id: uri[2] ?? '' }

  let url: URL
  try {
    url = new URL(eingabe)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || !istSpotifyHost(url.hostname)) return null

  // Der Pfad kann `/playlist/ID`, `/intl-de/playlist/ID` oder schon
  // `/embed/playlist/ID` lauten – deshalb wird nach dem Typ gesucht statt
  // eine feste Position anzunehmen.
  const teile = url.pathname.split('/').filter((teil) => teil.length > 0)
  const stelle = teile.findIndex(istTyp)
  if (stelle === -1) return null

  return { typ: teile[stelle] ?? '', id: teile[stelle + 1] ?? '' }
}

/** Prüft die Eingabe und liefert das geprüfte Paar aus Typ und ID. */
function geprueft(eingabe: string | undefined): { typ: Typ; id: string } | null {
  if (eingabe === undefined || eingabe.trim().length === 0) return null

  const zerlegt = zerlege(eingabe.trim())
  if (zerlegt === null) return null

  const { typ, id } = zerlegt
  if (!istTyp(typ) || !ID_MUSTER.test(id)) return null
  return { typ, id }
}

/**
 * Die Embed-Adresse zu einer Spotify-Playlist (oder einem Album, Track …).
 * `null`, wenn die Eingabe fehlt oder nicht erkannt wird.
 */
export function embedAdresse(eingabe: string | undefined): string | null {
  const teile = geprueft(eingabe)
  if (teile === null) return null
  // Selbst zusammengebaut – hier steht garantiert nichts aus der Eingabe.
  return `https://open.spotify.com/embed/${teile.typ}/${teile.id}?utm_source=generator`
}

/**
 * Die normale Spotify-Adresse – für den Ausweg „In Spotify öffnen", wenn das
 * Embed nur Ausschnitte spielt. Ebenfalls selbst zusammengebaut.
 */
export function spotifyAdresse(eingabe: string | undefined): string | null {
  const teile = geprueft(eingabe)
  if (teile === null) return null
  return `https://open.spotify.com/${teile.typ}/${teile.id}`
}
