import { z } from 'zod'
import type { Settings, SettingsAenderung } from '../../shared/types.ts'
import { SETTINGS_DATEI } from '../paths.ts'
import { lesen, schreiben } from './markdown.ts'

/**
 * Repository für `data/settings.md`. Eine einzelne Datei, deshalb ohne IDs und
 * ohne Pfadprüfung – der Pfad ist fest verdrahtet und stammt nie aus Eingaben.
 */

/**
 * Gehört der Hostname wirklich zu Spotify?
 *
 * `hostname.endsWith('spotify.com')` reichte **nicht**: Darauf passt auch
 * `boesespotify.com`. Es muss die Domain selbst sein oder eine Subdomain davon.
 */
function istSpotifyHost(hostname: string): boolean {
  const klein = hostname.toLowerCase()
  return klein === 'spotify.com' || klein.endsWith('.spotify.com')
}

/** Fällt hierauf zurück, wenn die Datei fehlt oder unlesbar ist. */
const VORGABE: Settings = { sounds: true, kuhSachen: [] }

const settingsFrontmatter = z.object({
  // Nur echte Spotify-Links zulassen; alles andere wird verworfen statt eingebettet.
  spotifyPlaylist: z
    .string()
    .url()
    .refine((wert) => istSpotifyHost(new URL(wert).hostname), {
      message: 'Nur URLs von spotify.com sind erlaubt',
    })
    .optional()
    .catch(undefined),
  // Die Client-ID der eigenen Spotify-App. Kein Geheimnis (siehe shared/types).
  spotifyClientId: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{32}$/i, 'Eine Spotify-Client-ID hat 32 Hex-Zeichen')
    .optional()
    .catch(undefined),
  sounds: z.boolean().catch(true),
  // Was die Kuh trägt. Unbekannte Namen stören nicht – das Frontend zeigt
  // nur, was es als Sprite auch wirklich gibt.
  kuhSachen: z
    .union([z.array(z.string()), z.string()])
    .transform((wert) => (Array.isArray(wert) ? wert : [wert]))
    .catch([]),
})

/** Fällt auf sinnvolle Vorgaben zurück, wenn die Datei fehlt oder kaputt ist. */
export async function laden(): Promise<Settings> {
  try {
    const { daten } = await lesen(SETTINGS_DATEI)
    const ergebnis = settingsFrontmatter.safeParse(daten)
    if (!ergebnis.success) {
      console.warn('[settings] Frontmatter ungültig:', z.prettifyError(ergebnis.error))
      return VORGABE
    }
    return ergebnis.data
  } catch {
    // Datei fehlt – das Tool bleibt trotzdem benutzbar.
    return VORGABE
  }
}

/**
 * Schreibt geänderte Einstellungen zurück.
 *
 * Der Markdown-Text unter dem Frontmatter – die Erklärungen zu den Feldern –
 * bleibt dabei erhalten; geschrieben werden nur die Felder selbst.
 */
export async function speichern(aenderung: SettingsAenderung): Promise<Settings> {
  const vorhanden = await laden()
  let body = ''
  try {
    body = (await lesen(SETTINGS_DATEI)).body
  } catch {
    // Datei fehlt noch – dann entsteht sie jetzt.
  }

  const neu: Settings = { ...vorhanden }
  if (aenderung.sounds !== undefined) neu.sounds = aenderung.sounds
  if (aenderung.kuhSachen !== undefined) neu.kuhSachen = aenderung.kuhSachen
  if (aenderung.spotifyPlaylist !== undefined) {
    if (aenderung.spotifyPlaylist === null) delete neu.spotifyPlaylist
    else neu.spotifyPlaylist = aenderung.spotifyPlaylist
  }
  if (aenderung.spotifyClientId !== undefined) {
    if (aenderung.spotifyClientId === null) delete neu.spotifyClientId
    else neu.spotifyClientId = aenderung.spotifyClientId
  }

  const daten: Record<string, unknown> = { sounds: neu.sounds, kuhSachen: neu.kuhSachen }
  if (neu.spotifyPlaylist !== undefined) daten.spotifyPlaylist = neu.spotifyPlaylist
  if (neu.spotifyClientId !== undefined) daten.spotifyClientId = neu.spotifyClientId

  await schreiben(SETTINGS_DATEI, daten, body)
  return neu
}
