# Aufgaben-Tool 🐄

Ein lokales Produktivitäts-Tool in Pixel-Optik: Tickets, Eisenhower-Matrix,
Kalender, Lesezeichen, Spotify – und eine Kuh auf Rollschuhen, die auf dem Dock
hin und her fährt.

![Ticketliste mit geöffnetem Markdown-Editor](docs/tickets.jpg)

**Alle Daten sind Markdown-Dateien.** Kein Konto, keine Cloud, keine Datenbank –
lesbar, mit `grep` durchsuchbar, mit `git` versionierbar und jederzeit direkt in
Neovim bearbeitbar. Speicherst du dort eine Datei, aktualisiert sich die
Oberfläche im selben Moment.

Gebaut für einen Arbeitsrechner **ohne Adminrechte**: Es braucht nur Node und
npm, startet mit einem einzigen Befehl und bindet ausschließlich an
`127.0.0.1`.

```bash
cd prodtool
npm install
npm run dev          # → http://127.0.0.1:5173
```

<table>
<tr>
<td width="50%"><img src="docs/matrix.jpg" alt="Eisenhower-Matrix mit Drag &amp; Drop"></td>
<td width="50%"><img src="docs/kalender.jpg" alt="Wochenansicht des Kalenders"></td>
</tr>
<tr>
<td>Eisenhower-Matrix – Karten am Griff ziehen</td>
<td>Kalender – Termine und fällige Tickets</td>
</tr>
</table>

---

## Inhalt

- [Warum so gebaut](#warum-so-gebaut)
- [Setup unter Windows](#setup-unter-windows)
- [Setup unter macOS / Linux](#setup-unter-macos--linux)
- [Wo deine Daten liegen](#wo-deine-daten-liegen)
- [Bedienung](#bedienung)
- [Datenformat](#datenformat)
- [Architektur](#architektur)
- [Projektstruktur](#projektstruktur)
- [Befehle](#befehle)
- [Asset-Generierung zu Hause](#asset-generierung-zu-hause)
- [Fahrplan](#fahrplan)
- [Problemlösung](#problemlösung)
- [Lizenz](#lizenz)

---

## Warum so gebaut

Der Arbeitsrechner hat **keine Adminrechte**. Daraus folgt alles Weitere:

| Einschränkung | Konsequenz |
|---|---|
| Keine `.exe`-Installationen | Nur Node.js + npm, alles andere kommt aus `node_modules` |
| Keine kompilierten Sprachen | Backend in TypeScript, direkt mit `tsx` ausgeführt |
| Keine Datenbank | Daten als Markdown-Dateien in `prodtool/data/` |
| Kein Serverbetrieb | Backend bindet fest an `127.0.0.1`, nie ans Netz |
| Python nur zu Hause | Pixel-Assets werden einmalig erzeugt und als PNG eingecheckt |

Dass die Daten reine Markdown-Dateien sind, ist kein Notbehelf, sondern der Kern:
Du kannst jedes Ticket in Neovim öffnen, mit `git` versionieren, mit `grep` durchsuchen
– und das Tool ist nur eine bequeme Oberfläche darauf.

---

## Setup unter Windows

Das Zielsystem ist Windows. Entwickelt wird zwar unter macOS, aber alle Skripte und
Pfade sind bewusst plattformneutral gehalten.

### 1. Node.js prüfen

Öffne PowerShell und prüfe, ob Node bereits vorhanden ist:

```powershell
node -v
npm -v
```

Erwartet wird Node **20 oder neuer**. Falls Node fehlt und du keine Installation
ausführen darfst: Lade von [nodejs.org](https://nodejs.org/en/download) die
**Windows-ZIP-Variante** (nicht den `.msi`-Installer) herunter, entpacke sie in einen
Ordner in deinem Benutzerverzeichnis, z. B. `C:\Users\<du>\tools\node`, und ergänze
den Pfad nur für die aktuelle Sitzung:

```powershell
$env:Path = "C:\Users\$env:USERNAME\tools\node;$env:Path"
```

Damit das dauerhaft gilt, ohne Adminrechte:

```powershell
[Environment]::SetEnvironmentVariable(
  "Path",
  "C:\Users\$env:USERNAME\tools\node;" + [Environment]::GetEnvironmentVariable("Path", "User"),
  "User"
)
```

PowerShell danach neu öffnen.

### 2. Projekt holen und Abhängigkeiten installieren

```powershell
cd C:\Users\<du>\Projekte\WimsicalProdutivityTool\prodtool
npm install
```

### 3. Starten

```powershell
npm run dev
```

Ein einziger Befehl startet beides – Backend und Frontend:

```
[api] Backend läuft auf http://127.0.0.1:5174
[web] ➜  Local:   http://127.0.0.1:5173/
```

Öffne **http://127.0.0.1:5173** im Browser. Beenden mit `Strg` + `C` – beide Prozesse
gehen gemeinsam aus.

### Windows-Besonderheiten, die bereits berücksichtigt sind

- Die npm-Skripte enthalten keine Unix-Idiome; `concurrently` läuft in `cmd` und
  PowerShell gleichermaßen.
- Im Backend werden Pfade ausschließlich mit `path.join` gebaut, nie mit `/`.
- Dateinamen für neue Tickets werden über `slugify()` erzeugt: Umlaute werden
  transliteriert (`ä` → `ae`), die unter Windows verbotenen Zeichen
  `< > : " / \ | ? *` entfernt und reservierte Gerätenamen (`CON`, `PRN`, `NUL`,
  `COM1` …) entschärft.
- `.gitattributes` erzwingt LF, damit die Markdown-Dateien auf beiden Systemen
  identisch aussehen.
- PowerShells Ausführungsrichtlinie kann `npm.ps1` blockieren. Falls
  „running scripts is disabled" erscheint, hilft ohne Adminrechte:
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

---

## Setup unter macOS / Linux

```bash
cd prodtool
npm install
npm run dev
```

Identisch – es gibt keine plattformspezifischen Skripte.

---

## Wo deine Daten liegen

Beim ersten Start entsteht `prodtool/data/` aus der mitgelieferten Vorlage
`prodtool/data.beispiel/`. Ab dann gehört der Ordner dir allein – das Tool
kopiert nie wieder etwas hinein.

`data/` ist **absichtlich nicht im Repository**: Dort stehen deine Aufgaben,
Termine, Lesezeichen und deine Spotify-Client-ID. Wenn du eine Historie deiner
Aufgaben möchtest, leg in `prodtool/data/` einfach ein eigenes Git-Repository
an – das bleibt von diesem hier unabhängig.

Ebenfalls ausgeschlossen: `prodtool/.local/` mit dem Spotify-Token.

| Ordner | Im Repository? | Inhalt |
|---|---|---|
| `prodtool/data.beispiel/` | ja | Vorlage mit je einem Beispiel |
| `prodtool/data/` | nein | deine echten Daten |
| `prodtool/.local/` | nein | Spotify-Zugangsdaten |

---

## Bedienung

### Das Dock

Die Navigation sitzt unten in einer Leiste, die sich wie das macOS-Dock verhält: Das
Symbol unter dem Mauszeiger wächst, die Nachbarn etwas weniger. Vergrößerte Symbole
ragen bewusst **aus der Leiste heraus** statt abgeschnitten zu werden.

- Links die Bereiche: **Tickets**, **Matrix**, **Kalender**, **Links**
- Rechts, hinter einem Trenner: **Musik**, **neues Ticket** und **Töne an/aus**

Die Kuh hat bewusst **kein** Dock-Symbol: Sie sitzt ohnehin immer sichtbar auf
der Leiste, und angezogen wird sie per Klick auf sie selbst.

Auf Geräten ohne echten Mauszeiger entfällt die Vergrößerung, dafür lässt sich die
Leiste waagerecht schieben.

### Die Kuh

Auf dem Dock fährt eine Pixel-Kuh auf Rollschuhen hin und her. Sie

- legt zwischendurch Pausen ein und dreht am Ende der Leiste um,
- freut sich mit Funken über jedes erledigte Ticket,
- schläft nach fünf Minuten ohne Eingabe ein und wacht bei der nächsten auf,
- sagt Muh, wenn man sie anklickt.

**Sie steht nicht auf einer geraden Linie.** Unter dem Mauszeiger wölbt sich
das Dock durch das vergrößerte Symbol nach oben, und die Kuh wird davon
angehoben. Zieht der Zeiger weiter, verliert sie den Boden und **fällt** mit
Schwerkraft zurück – mit einem kleinen Abpraller beim Aufkommen.

**Fährst du mit der Maus über sie**, hüpft sie und zeigt in einer Sprechblase
ein kurzes Briefing: was heute ansteht, was überfällig ist, was im Quadranten
„sofort" liegt und was noch in der Inbox wartet.

**Ein Klick öffnet den Ankleide-Kasten.** Sie kann Hut, Sonnenbrille,
Kopfhörer und einen Kaffeebecher tragen; die Auswahl landet als `kuhSachen` in
`data/settings.md`. Die Kopfhörer setzt sie von selbst auf, sobald wirklich
Musik läuft – und nimmt sie wieder ab, wenn die Wiedergabe endet.

Jedes Kleidungsstück ist eine eigene Sprite-Ebene mit derselben Bewegung wie
die Kuh, keine fertig kombinierte Zeichnung. Ihr Verhalten ist eine
Zustandsmaschine mit vier Zuständen (`idle`, `rollen`, `freuen`, `schlafen`)
und einer Übergangstabelle – nachzulesen in
`src/features/mascot/kuhZustand.ts`.

### Tickets bearbeiten

Links die Liste mit Filtern nach Status und Tags, rechts die Detailansicht:

- Titel, Status, Quadrant, Fälligkeitsdatum und Tags schreiben direkt ins Frontmatter.
- Der Markdown-Text wird in **CodeMirror** bearbeitet, auf Wunsch im **Vim-Modus**
  (der Schalter merkt sich seine Stellung). Der Reiter **Vorschau** rendert ihn.
- Gespeichert wird **ausdrücklich** – per Knopf oder `Strg`+`S` (im Vim-Modus auch
  `:w`). Automatisches Speichern würde sich mit dem Datei-Watcher und einem offenen
  Neovim in die Quere kommen.
- Ändert sich die Datei von außen, während du etwas Ungespeichertes offen hast,
  erscheint ein Warnbalken mit der Wahl zwischen *Neu laden* und *Meine Fassung*.
  Ohne offene Änderungen zieht die Ansicht stillschweigend nach.

### Die Eisenhower-Matrix

Fünf Felder: die **Inbox** für alles noch nicht Einsortierte und die vier
Quadranten **Sofort**, **Planen**, **Delegieren** und **Streichen**. Jedes Feld
nennt seine Einordnung („wichtig · dringend") und was zu tun ist.

Karten werden am **Griff links** gezogen – ein Klick auf die Karte selbst öffnet
das Ticket stattdessen in der Ticketansicht. Diese Trennung ist Absicht: Eine
Unterscheidung allein über die Ziehdistanz trifft man auf einem Touchpad kaum
zuverlässig.

Das Verschieben wirkt **sofort**, noch bevor der Server geantwortet hat. Schlägt
das Schreiben fehl, springt genau diese eine Karte zurück und es erscheint eine
Meldung – die übrigen Karten bleiben, wo sie sind, auch wenn zwischenzeitlich
eine Änderung aus Neovim eingetroffen ist.

Ohne Maus lässt sich der Quadrant in der Detailansicht eines Tickets setzen.

### Der Kalender

Zwei Ansichten, beide von Hand gebaut statt mit einer Kalender-Library – die
Datumslogik sind ein paar Zeilen `date-fns` in
`src/features/calendar/kalenderModell.ts`.

- **Monat**: immer sechs volle Wochen, damit das Gitter beim Blättern nicht in
  der Höhe springt. Tage außerhalb des Monats sind abgedunkelt, heute ist
  umrandet.
- **Woche**: Stundenraster, in dem ein Termin die Fläche seiner Dauer einnimmt.
  Der sichtbare Ausschnitt wächst bei Bedarf – ein Termin um 6 Uhr wird nicht
  abgeschnitten. Ganztägiges steht in einer eigenen Zeile darüber.

Die Woche beginnt montags; das kommt aus der Locale `de` und ist nirgends
gesondert gesetzt.

**Fällige Tickets erscheinen mit**: lila Einträge sind Termine, cyanfarbene sind
Tickets mit einem `faellig`-Datum. Ein Klick auf ein Ticket springt in die
Ticketansicht, ein Klick auf einen Termin öffnet das Formular. Ein Klick auf eine
Tageszahl legt dort einen neuen Termin an.

Verschiebst du einen Termin auf einen anderen Tag, **wandert die Datei mit** –
der Dateiname beginnt mit dem Datum, und nur so bleibt `data/events/` von sich
aus chronologisch sortiert. Der Titel-Teil des Namens bleibt dabei stehen, damit
nicht jedes Speichern eine Datei umbenennt.

### Musik

Das Musik-Symbol im Dock klappt ein Panel auf, das mit deinem **Spotify-Konto**
verbunden ist. Es zeigt, was gerade läuft – Cover, Titel, Interpret und
Fortschritt – und steuert die Wiedergabe auf dem Gerät, das Spotify ohnehin
gerade benutzt: Handy, Rechner, Lautsprecher.

Es ist bewusst **kein eingebetteter Player**, sondern eine Fernbedienung für
deine laufende Spotify-Sitzung. Die Musik kommt weiter aus der Spotify-App;
das Tool sagt ihr nur, was sie tun soll.

#### Einrichten (einmalig)

1. Auf [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
   eine App anlegen. Das ist kostenlos und braucht keinen Antrag – du meldest
   dich mit deinem normalen Spotify-Konto an und klickst *Create app*.
2. Als **Redirect URI** genau das eintragen:
   ```
   http://127.0.0.1:5174/api/spotify/callback
   ```
   Spotify erlaubt `http` nur für die Loopback-Adresse – deshalb `127.0.0.1`
   und ausdrücklich **nicht** `localhost`.
3. Unter *Which API/SDKs are you planning to use?* die **Web API** ankreuzen.
4. Die **Client ID** kopieren und in `data/settings.md` eintragen:
   ```yaml
   spotifyClientId: 0123456789abcdef0123456789abcdef
   ```
5. Im Tool das Musik-Panel öffnen und **„Mit Spotify verbinden"** klicken.

Das Client-**Secret** wird nicht gebraucht und darf auch nirgends eingetragen
werden. Das Tool nutzt **PKCE**: Bei diesem Verfahren ist die Client-ID
öffentlich, und der Code-Tausch wird stattdessen mit einem pro Anmeldung
gewürfelten Geheimnis abgesichert. Genau dafür wurde PKCE erfunden – für
Anwendungen, die auf einem fremden Rechner laufen und ein Secret gar nicht
geheim halten könnten.

#### Was das Tool darf

Angefragt werden nur drei Rechte, und zwar genau die, die das Panel braucht:

| Recht | Wofür |
|---|---|
| `user-read-playback-state` | Welches Gerät ist aktiv? |
| `user-read-currently-playing` | Was läuft gerade? |
| `user-modify-playback-state` | Play, Pause, vor, zurück |

Dein Passwort sieht das Tool nie – die Anmeldung läuft auf Spotifys eigener
Seite. Den Zugriff kannst du jederzeit unter
[Apps in deinem Spotify-Konto](https://www.spotify.com/account/apps/) wieder
entziehen, oder im Panel auf **„Trennen"** klicken.

#### Wo die Zugangsdaten liegen

Der Refresh-Token landet in `prodtool/.local/spotify.json`, nur für dich
lesbar. Dieser Ordner steht in der `.gitignore` – **nicht** unter `data/`, denn
das wird mitversioniert, und ein Token gehört niemals in ein Repository.

#### Ohne Premium

Anzeigen funktioniert mit jedem Konto. **Steuern** – Play, Pause, vor, zurück –
lässt Spotify nur mit Premium zu; die Schaltflächen sind dann ausgegraut und
das Panel sagt warum.

#### Wenn nichts angezeigt wird

Spotify kennt nur Geräte, auf denen die App gerade läuft. Steht dort „Gerade
läuft nichts", öffne Spotify auf dem Handy oder Rechner und spiel kurz etwas
an – danach taucht das Gerät im Panel unter dem Gerätesymbol auf, und du
kannst die Wiedergabe von dort aus übernehmen.

Abgefragt wird nur, solange das Panel offen **und** der Tab sichtbar ist –
alle vier Sekunden während der Wiedergabe, sonst seltener. Im Hintergrund
weiterzufragen wäre verschenkte Last und liefe irgendwann in Spotifys
Anfragegrenze.

### Links

Ein Lesezeichen-Speicher: Adresse, Titel, Tags und optional eine Notiz, mit
Suche und Tag-Filter. Jeder Link ist eine Markdown-Datei in `data/links/`, der
Dateiname entsteht aus dem Titel.

Gespeichert werden nur `http`- und `https`-Adressen. Das ist keine Förmlichkeit:
Stünde `javascript:…` in einer Datei, würde daraus im Browser ein anklickbarer
Link, über den sich Code einschleusen ließe.

### Töne

Ein Symbol im Dock schaltet die kleinen Oberflächen-Töne ab. Sie werden per Web Audio
API im Browser erzeugt – es gibt keine Audiodateien, nichts wird geladen. Wer im
Betriebssystem „Bewegung reduzieren" aktiviert hat, bekommt weder Animationen noch
Töne.

### Im Editor

Öffne einfach eine Datei unter `prodtool/data/` in Neovim, ändere sie und speichere:

```bash
nvim prodtool/data/tickets/T-0001-beispiel-ticket.md
```

Die Oberfläche aktualisiert sich innerhalb eines Augenblicks – ohne Neuladen. Das Tool
beobachtet `data/` mit `chokidar` und schiebt Änderungen per Server-Sent Events an den
Browser.

Umgekehrt gilt: Wenn das Tool schreibt, ändert es **nur das Frontmatter**. Dein
Markdown-Text darunter bleibt Zeichen für Zeichen erhalten – Einrückung, Leerzeilen
und Formatierung inklusive.

---

## Datenformat

### Ticket – `data/tickets/T-0001-login-bug.md`

```markdown
---
id: T-0001
titel: Login schlägt fehl
status: offen          # offen | in-arbeit | erledigt
quadrant: sofort       # sofort | planen | delegieren | streichen | weglassen = Inbox
faellig: 2026-10-02    # optional, erscheint dann im Kalender
tags: [atlas, auth]
erstellt: 2026-09-27
---

## Problem

Nach dem SSO-Redirect bleibt die Session leer.

## Lösungswege

1. Cookie-Flags prüfen
2. Redirect-URI im IdP gegenprüfen
```

Der Dateiname setzt sich aus der ID und einem Slug des Titels zusammen. Die ID ist die
Wahrheit – der Slug dient nur der Lesbarkeit im Dateibrowser und bleibt stabil, auch
wenn du den Titel später änderst.

### Termin – `data/events/2026-10-02-review.md`

```markdown
---
titel: Sprint-Review
datum: 2026-10-02
start: "10:00"     # optional
ende: "11:00"      # optional
ort: Raum 3.14     # optional
---

Notizen zum Termin als freier Markdown-Text.
```

Hier ist der Dateiname ohne `.md` zugleich die ID.

### Link – `data/links/hono-doku.md`

```markdown
---
titel: Hono – Dokumentation
url: https://hono.dev
tags: [doku, backend]
erstellt: 2026-09-27
---

Das Routing-Kapitel ist das Nützlichste.
```

### Einstellungen – `data/settings.md`

```markdown
---
spotifyClientId: 0123456789abcdef0123456789abcdef
spotifyPlaylist: https://open.spotify.com/playlist/…
sounds: true
kuhSachen: [hut, brille]
---
```

`spotifyClientId` ist kein Geheimnis (siehe [Musik](#musik)). Der eigentliche
Zugangs-Token liegt getrennt davon in `prodtool/.local/spotify.json` und wird
nicht mitversioniert.

### Robustheit

Jede Datei wird beim Lesen mit `zod` geprüft. Hat eine Datei kaputtes Frontmatter,
wird **nur diese eine** übersprungen und eine Warnung ins Terminal geschrieben – die
übrige Liste bleibt benutzbar. Ein Tippfehler legt also nie das ganze Tool lahm.

---

## Architektur

```
  Neovim / Editor                            Browser
        │                                       │
        │ speichert                             │ zeigt an
        ▼                                       ▼
  data/**/*.md ──► chokidar ──► SSE ──► useStream ──► React-Komponente
        ▲                                       │
        │ schreibt                              │ fetch /api/…
        └────── Repository ◄── Hono-Route ◄─────┘
```

**Repository-Pattern.** Nur die Dateien unter `server/repositories/` kennen das
Dateisystem. Die Hono-Routen und das gesamte Frontend arbeiten ausschließlich mit den
typisierten Objekten `Ticket`, `CalendarEvent` und `Settings`. Ein späterer Wechsel
auf SQLite würde daher nur die Repositories betreffen, nicht die API und nicht die UI.

**Geteilte Typen.** `shared/types.ts` wird von Backend *und* Frontend importiert. Es
gibt keine zweite Definition, die auseinanderlaufen könnte.

**Validierung an der Grenze.** Alles, was von außen kommt – YAML-Frontmatter,
HTTP-Parameter – geht durch ein `zod`-Schema. Innerhalb der Anwendung sind die Typen
danach verlässlich; `any` kommt nirgends vor.

**Path-Traversal-Schutz, doppelt.** IDs werden zuerst gegen ein striktes Muster geprüft
(`T-0001` bzw. `2026-10-02-slug`). Danach löst `sichererPfad()` den Pfad auf und
verwirft ihn, falls er das Datenverzeichnis verlässt. Eine Anfrage wie
`/api/tickets/..%2F..%2F..%2Fetc%2Fpasswd` endet mit `400`, ohne dass das Dateisystem
überhaupt angefasst wird.

**Ports.** Frontend `5173`, Backend `5174`, beide auf `127.0.0.1`. Vite leitet `/api`
per Proxy ans Backend weiter – im Frontend steht deshalb nirgends eine Host-Adresse.

---

## Projektstruktur

```
WimsicalProdutivityTool/
├─ README.md                  # diese Datei
├─ claude.md                  # Regeln und Phasenplan für die Weiterentwicklung
├─ .gitattributes             # LF-Zeilenenden (Windows-Zielsystem)
├─ Assets/                    # Python + Pillow, wird nur zu Hause ausgeführt
│  ├─ reference/kuh.png       # Vorlage für das Maskottchen (Phase 4)
│  └─ src/assets/
│     ├─ palette.py           # Farbpalette, passend zum Dracula-Theme
│     └─ cow_sprites.py       # Sprite-Generator (Phase 4)
└─ prodtool/                  # Projektwurzel – hier läuft npm
   ├─ data/                   # ← deine Daten (nicht im Repository)
   │  ├─ tickets/
   │  ├─ events/
   │  ├─ links/
   │  └─ settings.md
   ├─ data.beispiel/          # Vorlage, aus der data/ beim ersten Start entsteht
   ├─ .local/                 # Spotify-Token (nicht im Repository)
   ├─ shared/types.ts         # geteilte Typen (Frontend + Backend)
   ├─ server/
   │  ├─ index.ts             # Hono-Routen, bindet an 127.0.0.1:5174
   │  ├─ paths.ts             # Pfadauflösung, Traversal-Schutz, slugify
   │  ├─ watcher.ts           # chokidar → SSE-Verteilung
   │  ├─ repositories/        # als Einzige mit Dateisystem-Zugriff
   │  └─ spotify/             # OAuth mit PKCE, Web-API, Routen
   ├─ src/
   │  ├─ App.tsx              # Shell
   │  ├─ index.css            # Tailwind v4, Dracula-Tokens, Pixel-Bausteine
   │  ├─ shared/              # api.ts, useStream.ts, sound.ts, ansichten.ts
   │  └─ features/
   │     ├─ dock/             # Leiste mit Mac-Vergrößerung
   │     ├─ tickets/          # Liste, Detail, CodeMirror-Editor
   │     ├─ eisenhower/       # Brett, Ablagefelder, ziehbare Karten
   │     ├─ calendar/         # Datumsmodell, Monat, Woche, Terminformular
   │     ├─ links/            # Lesezeichen-Speicher
   │     ├─ mascot/           # Kuh, Physik, Briefing, Ankleide-Kasten
   │     └─ spotify/          # Panel und Abfrage der Wiedergabe
   └─ public/
      ├─ favicon.png          # Pixel-Kuhkopf, generiert
      └─ sprites/             # generierte Pixel-Grafiken (eingecheckt)
         ├─ kuh-*.png, kuh.json  # Sprite-Sheets und ihr Manifest
         └─ icons/            # Dock- und Quadranten-Symbole
```

---

## Befehle

Alle im Ordner `prodtool/`:

| Befehl | Wirkung |
|---|---|
| `npm run dev` | Startet Backend und Frontend gemeinsam |
| `npm run dev:api` | Nur das Backend (Port 5174) |
| `npm run dev:web` | Nur das Frontend (Port 5173) |
| `npm run typecheck` | TypeScript prüfen (strict, ohne `any`) |
| `npm run lint` | oxlint |
| `npm run build` | Produktionsbuild nach `dist/` |

---

## Asset-Generierung zu Hause

Am Arbeitsrechner gibt es kein Python – deshalb werden alle Pixel-Grafiken **einmalig
zu Hause erzeugt und als PNG eingecheckt**. Das Tool selbst braucht nie Python.

```bash
cd Assets
uv sync
uv run assets
```

Die Ergebnisse landen in `prodtool/public/sprites/` und werden committet.
`Assets/reference/kuh.png` ist die Zeichenvorlage für das Maskottchen – weiß mit
schwarzen Flecken, oranger Schnauze, Hörnern und Rollschuh-Rädern statt Hufen.

Details in [`Assets/README.md`](Assets/README.md).

---

## Fahrplan

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Setup, Gerüst, Repository-Schicht, Live-Sync, Theme | ✅ fertig |
| 1 | Pixel-Optik, Dock, Kuh, Tickets mit Vim-Editor und Vorschau | ✅ fertig |
| 2 | Eisenhower-Matrix mit Drag & Drop, Favicon | ✅ fertig |
| 3 | Kalender: Monat + Woche, fällige Tickets | ✅ fertig |
| 5 | Spotify: Konto verbinden, Jetzt-läuft-Anzeige, Fernbedienung | ✅ fertig |

Phase 4 (Pixel-Kuh) wurde in Phase 1 vorgezogen und mit den Quadranten-Icons in
Phase 2 abgeschlossen.

---

## Problemlösung

**Port 5173 oder 5174 ist belegt.**
Die Ports sind fest eingestellt, damit Lesezeichen funktionieren. Wer sie belegt:

```powershell
netstat -ano | findstr :5173      # Windows
lsof -i :5173                     # macOS / Linux
```

Zum Ändern: `server.port` und das Proxy-Ziel in `prodtool/vite.config.ts` sowie `PORT`
in `prodtool/server/index.ts` anpassen – beide müssen zusammenpassen.

**Die Oberfläche aktualisiert sich nicht, wenn ich in Neovim speichere.**
Prüfe im Terminal, ob der `[api]`-Prozess noch läuft. Falls die Datei über ein
Netzlaufwerk liegt, bekommt `chokidar` keine Dateisystem-Ereignisse; dann hilft
`usePolling: true` in `prodtool/server/watcher.ts`.

**„running scripts is disabled on this system" beim `npm`-Aufruf.**
PowerShell-Richtlinie, ohne Adminrechte lösbar:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

**Ein Ticket taucht nicht auf.**
Sehr wahrscheinlich ein Frontmatter-Fehler. Im Terminal steht dann eine Zeile wie
`[tickets] T-0007-foo.md übersprungen: …` mit dem genauen Grund.

**Die ganze Seite lädt neu, wenn ich eine Datei in `data/` speichere.**
Sollte nicht passieren: `server.watch.ignored` in `prodtool/vite.config.ts` nimmt
`data/` vom Vite-Watcher aus, weil der Ordner innerhalb der Projektwurzel liegt. Für
Datenänderungen ist allein der SSE-Live-Sync zuständig.

**Die Pixel-Schrift fehlt.**
Sie kommt als npm-Paket `@fontsource/press-start-2p` und wird mitgebündelt – ein
`npm install` genügt, kein manueller Download.

---

## Lizenz

[MIT](LICENSE) – mach damit, was du willst.

Die Pixel-Grafiken sind eigene Zeichnungen und stehen unter derselben Lizenz.
Die Schrift „Press Start 2P" stammt von CodeMan38 und steht unter der
[SIL Open Font License](https://openfontlicense.org/); sie wird als
npm-Paket `@fontsource/press-start-2p` eingebunden.
