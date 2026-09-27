import { Platzhalter } from '../../shared/Platzhalter.tsx'

/** Platzhalter bis Phase 5: einklappbares Spotify-Embed. */
export function SpotifyPanel() {
  return (
    <Platzhalter icon="musik" titel="Musik" phase="Phase 5">
      Einklappbares Panel mit dem offiziellen Spotify-Embed. Die Playlist-URL
      kommt aus
      <code className="mx-1 bg-zeile px-1 font-mono text-xs">data/settings.md</code>
      – kein API-Schlüssel, kein Login nötig.
    </Platzhalter>
  )
}
