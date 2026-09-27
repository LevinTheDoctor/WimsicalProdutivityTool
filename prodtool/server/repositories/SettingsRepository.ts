import { z } from 'zod'
import type { Settings } from '../../shared/types.ts'
import { SETTINGS_DATEI } from '../paths.ts'
import { lesen } from './markdown.ts'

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
  sounds: z.boolean().catch(true),
})

/** Fällt auf sinnvolle Vorgaben zurück, wenn die Datei fehlt oder kaputt ist. */
export async function laden(): Promise<Settings> {
  try {
    const { daten } = await lesen(SETTINGS_DATEI)
    const ergebnis = settingsFrontmatter.safeParse(daten)
    if (!ergebnis.success) {
      console.warn('[settings] Frontmatter ungültig:', z.prettifyError(ergebnis.error))
      return { sounds: true }
    }
    return ergebnis.data
  } catch {
    // Datei fehlt – das Tool bleibt trotzdem benutzbar.
    return { sounds: true }
  }
}
