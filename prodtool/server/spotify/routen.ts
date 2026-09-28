import { Hono } from 'hono'
import { z } from 'zod'
import type { SpotifyStatus } from '../../shared/types.ts'
import * as SettingsRepository from '../repositories/SettingsRepository.ts'
import * as api from './api.ts'
import {
  abmelden,
  anmeldeAdresse,
  clientId,
  codeEinloesen,
  FRONTEND,
  istVerbunden,
} from './auth.ts'

/**
 * Routen rund um Spotify.
 *
 * Eigene Datei statt alles in `server/index.ts`: Der Anmeldeablauf bringt
 * genug eigene Begriffe mit, dass er besser für sich steht.
 */
export const spotifyRouten = new Hono()

/** Wandelt eine Playlist-Adresse in die `spotify:`-URI, die die API erwartet. */
function playlistUri(url: string | undefined): string | undefined {
  if (url === undefined) return undefined
  const treffer = /\/(playlist|album|artist)\/([A-Za-z0-9]{22})/.exec(url)
  if (treffer === null) return undefined
  return `spotify:${treffer[1]}:${treffer[2]}`
}

spotifyRouten.get('/status', async (c) => {
  const id = await clientId()
  if (id === null) {
    return c.json<SpotifyStatus>({ eingerichtet: false, verbunden: false })
  }
  if (!(await istVerbunden())) {
    return c.json<SpotifyStatus>({
      eingerichtet: true,
      verbunden: false,
      anmeldeAdresse: '/api/spotify/login',
    })
  }

  try {
    const { name, premium } = await api.konto()
    return c.json<SpotifyStatus>({
      eingerichtet: true,
      verbunden: true,
      konto: name,
      premium,
    })
  } catch {
    // Token vorhanden, aber nicht mehr brauchbar.
    return c.json<SpotifyStatus>({
      eingerichtet: true,
      verbunden: false,
      anmeldeAdresse: '/api/spotify/login',
    })
  }
})

spotifyRouten.get('/login', async (c) => {
  const id = await clientId()
  if (id === null) {
    return c.json({ fehler: 'Keine spotifyClientId in data/settings.md' }, 400)
  }
  return c.redirect(anmeldeAdresse(id))
})

/**
 * Rückläufer von Spotify. Antwortet mit einer kleinen HTML-Seite statt eines
 * JSON-Objekts, weil hier ein echter Browser landet.
 */
spotifyRouten.get('/callback', async (c) => {
  const { code, state, error } = c.req.query()

  const seite = (titel: string, text: string, gutgegangen: boolean) =>
    c.html(
      `<!doctype html><html lang="de"><head><meta charset="utf-8">
       <title>${titel}</title>
       <style>
         body{background:#282a36;color:#f8f8f2;font-family:Segoe UI,system-ui,sans-serif;
              display:grid;place-items:center;height:100vh;margin:0;text-align:center}
         a{color:#bd93f9}
         .kasten{border:4px solid ${gutgegangen ? '#50fa7b' : '#ff5555'};padding:2rem}
       </style></head>
       <body><div class="kasten"><h1>${titel}</h1><p>${text}</p>
       <p><a href="${FRONTEND}">Zurück zum Aufgaben-Tool</a></p></div>
       <script>setTimeout(function(){location.href=${JSON.stringify(FRONTEND)}}, ${gutgegangen ? 1500 : 8000})</script>
       </body></html>`,
      gutgegangen ? 200 : 400,
    )

  if (error !== undefined) {
    return seite('Anmeldung abgebrochen', `Spotify meldet: ${error}`, false)
  }
  if (code === undefined || state === undefined) {
    return seite('Unvollständige Antwort', 'Spotify hat keinen Code geschickt.', false)
  }

  const id = await clientId()
  if (id === null) {
    return seite('Nicht eingerichtet', 'Es ist keine Client-ID hinterlegt.', false)
  }

  try {
    await codeEinloesen(id, code, state)
    return seite('Verbunden', 'Das Tool ist jetzt mit deinem Spotify-Konto verbunden.', true)
  } catch (ursache) {
    const text = ursache instanceof Error ? ursache.message : 'Unbekannter Fehler'
    return seite('Anmeldung fehlgeschlagen', text, false)
  }
})

spotifyRouten.post('/logout', async (c) => {
  await abmelden()
  return c.body(null, 204)
})

/**
 * Was gerade läuft. Antwortet auch dann mit 200, wenn nichts läuft – der
 * Zustand „nichts aktiv" ist für das Panel eine normale Auskunft, kein Fehler.
 */
spotifyRouten.get('/aktuell', async (c) => {
  try {
    return c.json({ wiedergabe: await api.wiedergabe() })
  } catch (ursache) {
    if (ursache instanceof api.SpotifyFehler) {
      return c.json({ fehler: ursache.message }, ursache.status === 401 ? 401 : 502)
    }
    throw ursache
  }
})

spotifyRouten.get('/geraete', async (c) => {
  try {
    return c.json({ geraete: await api.geraete() })
  } catch (ursache) {
    if (ursache instanceof api.SpotifyFehler) {
      return c.json({ fehler: ursache.message }, 502)
    }
    throw ursache
  }
})

const steuerungSchema = z.object({
  befehl: z.enum(['abspielen', 'pausieren', 'weiter', 'zurueck', 'playlist']),
  geraetId: z.string().trim().min(1).max(200).optional(),
})

spotifyRouten.post('/steuerung', async (c) => {
  const ergebnis = steuerungSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }

  const { befehl, geraetId } = ergebnis.data
  try {
    if (befehl === 'playlist') {
      const { spotifyPlaylist } = await SettingsRepository.laden()
      const uri = playlistUri(spotifyPlaylist)
      if (uri === undefined) {
        return c.json({ fehler: 'Keine gültige spotifyPlaylist in settings.md' }, 400)
      }
      await api.abspielen(uri, geraetId)
    } else if (befehl === 'abspielen') await api.abspielen(undefined, geraetId)
    else if (befehl === 'pausieren') await api.pausieren()
    else if (befehl === 'weiter') await api.weiter()
    else await api.zurueck()

    return c.body(null, 204)
  } catch (ursache) {
    if (ursache instanceof api.SpotifyFehler) {
      return c.json({ fehler: ursache.message }, ursache.status === 401 ? 401 : 502)
    }
    throw ursache
  }
})

const geraetSchema = z.object({
  geraetId: z.string().trim().min(1).max(200),
  spielen: z.boolean().default(true),
})

spotifyRouten.post('/geraet', async (c) => {
  const ergebnis = geraetSchema.safeParse(await c.req.json().catch(() => null))
  if (!ergebnis.success) {
    return c.json({ fehler: z.prettifyError(ergebnis.error) }, 400)
  }
  try {
    await api.geraetWaehlen(ergebnis.data.geraetId, ergebnis.data.spielen)
    return c.body(null, 204)
  } catch (ursache) {
    if (ursache instanceof api.SpotifyFehler) {
      return c.json({ fehler: ursache.message }, 502)
    }
    throw ursache
  }
})
