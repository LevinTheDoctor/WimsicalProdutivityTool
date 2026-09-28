import { useCallback, useEffect, useState } from 'react'
import type {
  SpotifyGeraet,
  SpotifyStatus,
  SpotifyWiedergabe,
} from '../../../shared/types.ts'
import { api } from '../../shared/api.ts'

/**
 * Verbindung zum eigenen Spotify-Konto.
 *
 * Spotify schickt keine Ereignisse – was gerade läuft, muss abgefragt werden.
 * Gefragt wird deshalb nur, wenn das Panel offen **und** der Tab sichtbar ist:
 * Im Hintergrund weiterzupollen wäre verschenkte Last und liefe irgendwann in
 * Spotifys Anfragegrenze.
 */

/** Abstand zwischen zwei Abfragen, solange etwas läuft. */
const TAKT_AKTIV = 4000
/** Ist nichts aktiv, reicht ein gemächlicherer Takt. */
const TAKT_RUHE = 12_000

export function useSpotify(aktiv: boolean) {
  const [status, setStatus] = useState<SpotifyStatus | null>(null)
  const [wiedergabe, setWiedergabe] = useState<SpotifyWiedergabe | null>(null)
  const [geraete, setGeraete] = useState<SpotifyGeraet[]>([])
  const [fehler, setFehler] = useState<string | null>(null)

  const statusLaden = useCallback(async () => {
    try {
      setStatus(await api.spotifyStatus())
    } catch {
      setStatus({ eingerichtet: false, verbunden: false })
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void statusLaden()
  }, [statusLaden])

  /**
   * Fortschritt zwischen zwei Abfragen weiterlaufen lassen.
   *
   * Ohne das stünde der Balken vier Sekunden still und spränge dann. Der Wert
   * wird lokal hochgezählt und bei der nächsten Antwort wieder geradegezogen.
   */
  const laeuftGerade = wiedergabe?.laeuft === true
  useEffect(() => {
    if (!aktiv || !laeuftGerade) return
    const id = window.setInterval(() => {
      // Funktionale Form: Der Effekt braucht den aktuellen Wert nicht zu kennen
      // und hängt deshalb nur am Schalter „läuft", nicht am ganzen Objekt.
      // Sonst würde er sich alle 500 ms selbst neu aufsetzen.
      setWiedergabe((vorher) => {
        if (vorher === null || !vorher.laeuft) return vorher
        const gewachsen = vorher.positionMs + 500
        return { ...vorher, positionMs: Math.min(gewachsen, vorher.dauerMs) }
      })
    }, 500)
    return () => window.clearInterval(id)
  }, [aktiv, laeuftGerade])

  const abfragen = useCallback(async () => {
    try {
      const antwort = await api.spotifyAktuell()
      setWiedergabe(antwort.wiedergabe)
      setFehler(null)
    } catch (ursache) {
      // 401 heißt: Anmeldung weg. Dann den Status neu holen, damit das Panel
      // wieder die Anmelde-Schaltfläche zeigt.
      const text = ursache instanceof Error ? ursache.message : 'Unbekannter Fehler'
      if (text.includes('Nicht mit Spotify verbunden') || text.includes('abgelaufen')) {
        void statusLaden()
        setWiedergabe(null)
      } else {
        setFehler(text)
      }
    }
  }, [statusLaden])

  // Der eigentliche Takt.
  useEffect(() => {
    if (!aktiv || status?.verbunden !== true) return

    let id = 0
    const planen = (abstand: number) => {
      id = window.setTimeout(async () => {
        if (document.visibilityState === 'visible') await abfragen()
        planen(abstand)
      }, abstand)
    }

    // Die Zustände werden erst nach dem `await` in `abfragen` gesetzt, also
    // nicht synchron im Effekt – hier greift die Regel zu weit.
    // oxlint-disable-next-line react/set-state-in-effect
    void abfragen()
    planen(wiedergabe?.laeuft === true ? TAKT_AKTIV : TAKT_RUHE)
    return () => window.clearTimeout(id)
    // `wiedergabe?.laeuft` steuert den Takt – läuft etwas, wird öfter gefragt.
  }, [aktiv, status?.verbunden, wiedergabe?.laeuft, abfragen])

  const geraeteLaden = useCallback(async () => {
    try {
      setGeraete((await api.spotifyGeraete()).geraete)
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Geräte nicht abrufbar')
    }
  }, [])

  const steuern = useCallback(
    async (befehl: string) => {
      setFehler(null)
      try {
        await api.spotifySteuerung(befehl)
        // Spotify braucht einen Moment, bis der neue Zustand abrufbar ist.
        window.setTimeout(() => void abfragen(), 350)
      } catch (ursache) {
        setFehler(ursache instanceof Error ? ursache.message : 'Befehl fehlgeschlagen')
      }
    },
    [abfragen],
  )

  const geraetWaehlen = useCallback(
    async (geraetId: string) => {
      setFehler(null)
      try {
        await api.spotifyGeraetWaehlen(geraetId)
        window.setTimeout(() => void abfragen(), 500)
      } catch (ursache) {
        setFehler(ursache instanceof Error ? ursache.message : 'Gerät nicht erreichbar')
      }
    },
    [abfragen],
  )

  const abmelden = useCallback(async () => {
    await api.spotifyAbmelden()
    setWiedergabe(null)
    await statusLaden()
  }, [statusLaden])

  return {
    status,
    wiedergabe,
    geraete,
    fehler,
    geraeteLaden,
    steuern,
    geraetWaehlen,
    abmelden,
    statusLaden,
  }
}
