---
sounds: true
kuhSachen:
  - hut
  - becher
spotifyPlaylist: https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ
---

# Einstellungen

Diese Datei ist beim ersten Start aus `data.beispiel/settings.md` entstanden.
Ab jetzt gehört sie dir – `data/` wird nicht mitversioniert.

- `spotifyClientId`: Client-ID einer eigenen Spotify-App, damit sich das Tool
  mit deinem Konto verbinden kann. Anlegen auf developer.spotify.com/dashboard,
  als Redirect-URI genau `http://127.0.0.1:5174/api/spotify/callback`
  eintragen. Das Client-**Secret** wird nicht gebraucht – das Verfahren (PKCE)
  kommt ohne aus, die Client-ID ist dabei kein Geheimnis.
- `spotifyPlaylist`: was „Playlist starten" auflegt, wenn gerade nichts läuft.
  Vollständige Adresse von open.spotify.com; Album oder Interpret gehen auch.
- `sounds`: schaltet die kleinen Oberflächen-Töne global an oder aus.
- `kuhSachen`: was die Kuh trägt. Möglich sind `hut`, `brille`, `kopfhoerer`
  und `becher`. Bequemer geht es mit einem Klick auf die Kuh selbst.
