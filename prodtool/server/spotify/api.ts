import type {
  SpotifyGeraet,
  SpotifyWiedergabe,
} from '../../shared/types.ts'
import { gueltigerToken } from './auth.ts'

/**
 * Dünner Zugriff auf die Spotify-Web-API.
 *
 * Die Antworten von Spotify werden hier sofort auf die eigenen Typen
 * heruntergebrochen. Das Frontend bekommt damit nie die rohe Fremdstruktur zu
 * sehen – dieselbe Trennung wie beim Repository-Pattern für die Dateien.
 */

const BASIS = 'https://api.spotify.com/v1'

/** Fehler eines API-Aufrufs, mit dem HTTP-Status für die Routen. */
export class SpotifyFehler extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'SpotifyFehler'
    this.status = status
  }
}

/**
 * Ruft die Spotify-API auf.
 *
 * `null` als Rückgabe heißt „204 No Content" – bei Spotify der Normalfall,
 * wenn gerade kein Gerät aktiv ist oder eine Steuerung erfolgreich war.
 */
async function anfrage<T>(
  pfad: string,
  init: RequestInit = {},
): Promise<T | null> {
  const token = await gueltigerToken()
  if (token === null) throw new SpotifyFehler('Nicht mit Spotify verbunden', 401)

  const antwort = await fetch(`${BASIS}${pfad}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  if (antwort.status === 204) return null
  if (antwort.status === 401) throw new SpotifyFehler('Anmeldung abgelaufen', 401)
  if (antwort.status === 403) {
    // Der häufigste Grund: Steuerung ohne Premium.
    throw new SpotifyFehler('Spotify erlaubt das nicht – meist fehlt Premium', 403)
  }
  if (antwort.status === 404) {
    throw new SpotifyFehler('Kein aktives Spotify-Gerät gefunden', 404)
  }
  if (antwort.status === 429) {
    throw new SpotifyFehler('Zu viele Anfragen an Spotify – kurz warten', 429)
  }
  if (!antwort.ok) {
    throw new SpotifyFehler(`Spotify antwortete mit ${antwort.status}`, 502)
  }

  const text = await antwort.text()
  return text.length === 0 ? null : (JSON.parse(text) as T)
}

// --- Rohformen, nur so weit getippt wie hier gebraucht ------------------------

interface RohBild {
  url?: string
  width?: number
}

interface RohTitel {
  name?: string
  duration_ms?: number
  artists?: { name?: string }[]
  album?: { name?: string; images?: RohBild[] }
  external_urls?: { spotify?: string }
}

interface RohWiedergabe {
  is_playing?: boolean
  progress_ms?: number
  item?: RohTitel | null
  device?: { name?: string }
}

interface RohGeraet {
  id?: string | null
  name?: string
  type?: string
  is_active?: boolean
}

/** Nimmt das kleinste Bild, das noch gut aussieht – spart Ladezeit. */
function coverAus(bilder: RohBild[] | undefined): string | undefined {
  if (bilder === undefined || bilder.length === 0) return undefined
  const sortiert = [...bilder].sort((a, b) => (a.width ?? 0) - (b.width ?? 0))
  const passend = sortiert.find((bild) => (bild.width ?? 0) >= 120) ?? sortiert.at(-1)
  return passend?.url
}

/** Was gerade läuft. `null`, wenn kein Gerät aktiv ist. */
export async function wiedergabe(): Promise<SpotifyWiedergabe | null> {
  const roh = await anfrage<RohWiedergabe>('/me/player')
  if (roh === null) return null

  const titel = roh.item
  if (titel === null || titel === undefined) return null

  // Einmal auswerten und in eine Konstante – die optionalen Felder werden
  // darunter über bedingte Spreads gesetzt, und dort soll nicht zweimal
  // gerechnet werden.
  const cover = coverAus(titel.album?.images)
  const url = titel.external_urls?.spotify
  const geraet = roh.device?.name

  return {
    laeuft: roh.is_playing === true,
    titel: titel.name ?? 'Unbekannter Titel',
    // Mehrere Mitwirkende zu einer Zeile zusammenziehen.
    interpret: (titel.artists ?? []).map((a) => a.name ?? '').filter(Boolean).join(', '),
    album: titel.album?.name ?? '',
    dauerMs: titel.duration_ms ?? 0,
    positionMs: roh.progress_ms ?? 0,
    // Optionale Felder nur setzen, wenn es sie gibt: Ein ausdrückliches
    // `undefined` wäre im JSON ein anderer Fall als ein fehlender Schlüssel.
    ...(cover === undefined ? {} : { coverUrl: cover }),
    ...(url === undefined ? {} : { url }),
    ...(geraet === undefined ? {} : { geraet }),
  }
}

/** Alle Geräte, auf denen Spotify gerade erreichbar ist. */
export async function geraete(): Promise<SpotifyGeraet[]> {
  const roh = await anfrage<{ devices?: RohGeraet[] }>('/me/player/devices')
  return (roh?.devices ?? [])
    .filter((geraet): geraet is RohGeraet & { id: string } => typeof geraet.id === 'string')
    .map((geraet) => ({
      id: geraet.id,
      name: geraet.name ?? 'Unbenannt',
      typ: geraet.type ?? '',
      aktiv: geraet.is_active === true,
    }))
}

/** Anzeigename und ob das Konto Premium hat. */
export async function konto(): Promise<{ name: string; premium: boolean }> {
  const roh = await anfrage<{ display_name?: string; product?: string }>('/me')
  return {
    name: roh?.display_name ?? 'Spotify',
    premium: roh?.product === 'premium',
  }
}

/** Startet die Wiedergabe – optional mit einem Kontext wie einer Playlist. */
export async function abspielen(kontextUri?: string, geraetId?: string): Promise<void> {
  const suffix = geraetId === undefined ? '' : `?device_id=${encodeURIComponent(geraetId)}`
  await anfrage(`/me/player/play${suffix}`, {
    method: 'PUT',
    body: kontextUri === undefined ? undefined : JSON.stringify({ context_uri: kontextUri }),
  })
}

export async function pausieren(): Promise<void> {
  await anfrage('/me/player/pause', { method: 'PUT' })
}

export async function weiter(): Promise<void> {
  await anfrage('/me/player/next', { method: 'POST' })
}

export async function zurueck(): Promise<void> {
  await anfrage('/me/player/previous', { method: 'POST' })
}

/** Legt die Wiedergabe auf ein anderes Gerät um. */
export async function geraetWaehlen(geraetId: string, sofortSpielen: boolean): Promise<void> {
  await anfrage('/me/player', {
    method: 'PUT',
    body: JSON.stringify({ device_ids: [geraetId], play: sofortSpielen }),
  })
}
