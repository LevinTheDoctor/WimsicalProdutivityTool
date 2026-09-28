import { createHash, randomBytes } from 'node:crypto'
import * as SettingsRepository from '../repositories/SettingsRepository.ts'
import { lesen, loeschen, schreiben, type Token } from './tokenSpeicher.ts'

/**
 * Anmeldung bei Spotify über **Authorization Code mit PKCE**.
 *
 * PKCE ist hier genau richtig: Das Tool läuft auf dem Rechner des Nutzers und
 * könnte ein Client-Geheimnis gar nicht geheim halten. Bei PKCE braucht es
 * keines – die Client-ID ist öffentlich, und der Code-Tausch wird stattdessen
 * mit einem frisch gewürfelten Geheimnis pro Anmeldung abgesichert.
 */

const AUTORISIEREN = 'https://accounts.spotify.com/authorize'
const TOKEN_ENDPUNKT = 'https://accounts.spotify.com/api/token'

/**
 * Muss in den Einstellungen der Spotify-App genauso eingetragen sein.
 * Spotify erlaubt `http` nur für die Loopback-Adresse – deshalb `127.0.0.1`
 * und ausdrücklich nicht `localhost`.
 */
export const REDIRECT_URI = 'http://127.0.0.1:5174/api/spotify/callback'

/** Wohin es nach der Anmeldung zurückgeht. */
export const FRONTEND = 'http://127.0.0.1:5173'

/**
 * Was das Tool können soll. Bewusst knapp gehalten – jeder Scope, den es nicht
 * anfordert, ist einer, den es auch nicht missbrauchen kann.
 */
const SCOPES = [
  'user-read-playback-state',
  'user-read-currently-playing',
  'user-modify-playback-state',
]

/** Base64 in der URL-sicheren Variante, ohne Auffüllzeichen. */
function base64url(puffer: Buffer): string {
  return puffer.toString('base64url')
}

/** Offene Anmeldevorgänge: `state` → `code_verifier`. */
const laufendeVorgaenge = new Map<string, { verifier: string; zeit: number }>()

/** Ein Anmeldevorgang verfällt nach zehn Minuten. */
const VORGANG_GUELTIG = 10 * 60 * 1000

function raeumeAuf(): void {
  const jetzt = Date.now()
  for (const [state, vorgang] of laufendeVorgaenge) {
    if (jetzt - vorgang.zeit > VORGANG_GUELTIG) laufendeVorgaenge.delete(state)
  }
}

/** Die Client-ID aus `data/settings.md`; `null`, wenn noch keine eingetragen ist. */
export async function clientId(): Promise<string | null> {
  const { spotifyClientId } = await SettingsRepository.laden()
  const id = spotifyClientId?.trim()
  return id === undefined || id.length === 0 ? null : id
}

/**
 * Baut die Adresse, auf die der Browser zur Anmeldung geschickt wird, und
 * merkt sich den zugehörigen `code_verifier`.
 */
export function anmeldeAdresse(id: string): string {
  raeumeAuf()

  // 64 Zufallsbytes ergeben 86 Zeichen – innerhalb der von PKCE erlaubten 43–128.
  const verifier = base64url(randomBytes(64))
  const challenge = base64url(createHash('sha256').update(verifier).digest())
  // `state` schützt vor untergeschobenen Rückläufern: Nur ein Callback mit
  // einem selbst vergebenen state wird angenommen.
  const state = base64url(randomBytes(16))

  laufendeVorgaenge.set(state, { verifier, zeit: Date.now() })

  const parameter = new URLSearchParams({
    client_id: id,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    state,
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: challenge,
  })
  return `${AUTORISIEREN}?${parameter.toString()}`
}

/** Antwort des Token-Endpunkts, soweit hier gebraucht. */
interface TokenAntwort {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  scope?: string
  error?: string
  error_description?: string
}

/** Rechnet die Antwort in einen gespeicherten Token um. */
function zuToken(antwort: TokenAntwort, bisherigerRefresh?: string): Token | null {
  const zugriff = antwort.access_token
  // Beim Auffrischen schickt Spotify nicht immer einen neuen Refresh-Token mit;
  // dann gilt der bisherige weiter.
  const refresh = antwort.refresh_token ?? bisherigerRefresh
  if (zugriff === undefined || refresh === undefined) return null

  // Eine Minute Sicherheitsabstand, damit kein Aufruf auf der Kippe steht.
  const gueltigkeit = (antwort.expires_in ?? 3600) * 1000 - 60_000
  return {
    zugriffsToken: zugriff,
    aktualisierungsToken: refresh,
    ablauf: Date.now() + gueltigkeit,
    scope: antwort.scope ?? '',
  }
}

/** Tauscht den Rückgabecode gegen Token. Wirft mit einer lesbaren Meldung. */
export async function codeEinloesen(
  id: string,
  code: string,
  state: string,
): Promise<void> {
  const vorgang = laufendeVorgaenge.get(state)
  laufendeVorgaenge.delete(state)
  if (vorgang === undefined) {
    throw new Error('Anmeldevorgang unbekannt oder abgelaufen. Bitte neu starten.')
  }

  const antwort = await fetch(TOKEN_ENDPUNKT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: id,
      code_verifier: vorgang.verifier,
    }),
  })

  const daten = (await antwort.json()) as TokenAntwort
  if (!antwort.ok || daten.error !== undefined) {
    throw new Error(daten.error_description ?? daten.error ?? 'Token-Tausch fehlgeschlagen')
  }

  const token = zuToken(daten)
  if (token === null) throw new Error('Spotify hat keinen vollständigen Token geliefert')
  await schreiben(token)
}

/**
 * Liefert einen gültigen Zugriffs-Token und frischt ihn bei Bedarf auf.
 * `null`, wenn keine Anmeldung vorliegt oder sie nicht mehr gilt.
 */
export async function gueltigerToken(): Promise<string | null> {
  const token = await lesen()
  if (token === null) return null
  if (Date.now() < token.ablauf) return token.zugriffsToken

  const id = await clientId()
  if (id === null) return null

  const antwort = await fetch(TOKEN_ENDPUNKT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: token.aktualisierungsToken,
      client_id: id,
    }),
  })

  const daten = (await antwort.json().catch(() => ({}))) as TokenAntwort
  if (!antwort.ok || daten.error !== undefined) {
    // `invalid_grant` heißt: Der Refresh-Token gilt nicht mehr – etwa weil der
    // Zugriff in den Spotify-Einstellungen entzogen wurde. Dann aufräumen,
    // statt bei jedem Aufruf erneut anzulaufen.
    if (daten.error === 'invalid_grant') await loeschen()
    return null
  }

  const neu = zuToken(daten, token.aktualisierungsToken)
  if (neu === null) return null
  await schreiben(neu)
  return neu.zugriffsToken
}

export async function abmelden(): Promise<void> {
  await loeschen()
}

export async function istVerbunden(): Promise<boolean> {
  return (await lesen()) !== null
}
