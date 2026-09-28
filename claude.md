# Aufgaben-Tool – Regeln für Claude

## Guidelines

- Ich möchte das du eine Readme schreibst in der du das Projekt Dokumntirest aber auch das setup erkälrst.
- Du entwicklest zwar unter mac aber das ziel system ist unter windows designe es so das es unter windows lauft.
- Die anwedung sollte kreativ wirken aber auch nicht ablengkend es sollte responsive sien also auch kleine sounds
- es soll immer noch ein produktivtäs tool sein
- nutze react icons um auch alle möglich symbole hinzu zu fügen

## Kontext & harte Einschränkungen

- Arbeitsrechner ohne Admin-Rechte, keine `.exe`-Installationen, keine kompilierten Sprachen.
- Verfügbar: Node.js + npm. Python nur zu Hause (für die Asset-Generierung).
- Das Tool läuft komplett lokal, gestartet mit **einem** Befehl: `npm run dev`.
- Backend bindet ausschließlich an `127.0.0.1`.
- Keine Datenbank: Alle Daten liegen als Markdown-Dateien in `prodtool/data/`.

## Tech-Stack

| Schicht   | Technik                                                  |
|-----------|----------------------------------------------------------|
| Frontend  | React + TypeScript + Vite, Tailwind v4                   |
| Backend   | Node + Hono (TypeScript), ausgeführt mit `tsx`           |
| Start     | `concurrently` startet Frontend + Backend zusammen       |
| Parsing   | `gray-matter` für YAML-Frontmatter                       |
| Validierung | `zod` an allen Systemgrenzen                           |
| Live-Sync | `chokidar` beobachtet `data/`, Push per SSE ans Frontend |
| Icons     | Pillow-Pixel-PNGs im Dock, `react-icons` in den Panels   |
| Schrift   | `@fontsource/press-start-2p` für UI-Chrome, Segoe UI für Text |
| Töne      | Web Audio API, synthetisiert – keine Audiodateien        |
| Drag&Drop | `@dnd-kit/core` (ab Phase 2)                             |
| Editor    | CodeMirror 6 + `@replit/codemirror-vim`                  |
| Vorschau  | `react-markdown` + `remark-gfm`                          |
| Datum     | `date-fns` (Locale `de`)                                 |
| Spotify   | Web-API, OAuth mit PKCE – ohne Client-Secret, ohne Bibliothek |
| Assets    | Python + Pillow (einmaliger Generator, PNGs werden committet) |

## Ordnerstruktur

```
WimsicalProdutivityTool/
├─ Assets/                    # Python + Pillow, nur zu Hause ausgeführt
│  ├─ reference/kuh.png       # Vorlage für das Maskottchen
│  └─ src/assets/
│     ├─ palette.py
│     └─ cow_sprites.py       # ab Phase 4
└─ prodtool/                  # Projektwurzel für npm
   ├─ public/sprites/         # generierte Sprite-Sheets (committet)
   ├─ server/
   │  ├─ index.ts             # Hono-Routen
   │  ├─ paths.ts             # Pfadauflösung + Path-Traversal-Schutz
   │  ├─ watcher.ts           # chokidar → SSE
   │  ├─ repositories/
   │  │  ├─ markdown.ts
   │  │  ├─ TicketRepository.ts
   │  │  ├─ EventRepository.ts
   │  │  ├─ LinkRepository.ts
   │  │  └─ SettingsRepository.ts
   │  └─ spotify/
   │     ├─ auth.ts             # OAuth mit PKCE
   │     ├─ tokenSpeicher.ts    # Token nach .local/, nie nach data/
   │     ├─ api.ts              # Web-API, auf eigene Typen übersetzt
   │     └─ routen.ts
   ├─ shared/types.ts         # geteilte Typen für Frontend und Backend
   ├─ src/
   │  ├─ shared/              # api.ts, useStream.ts, sound.ts, ansichten.ts
   │  └─ features/
   │     ├─ dock/             # Mac-Dock mit Hover-Vergrößerung
   │     ├─ mascot/           # Kuh: Zustandsmaschine + Sprite-Animation
   │     ├─ tickets/          # Liste, Detail, Markdown-Editor
   │     ├─ eisenhower/       # Brett, Ablagefelder, ziehbare Karten
   │     ├─ calendar/         # Modell, Monats- und Wochenansicht, Formular
   │     ├─ links/            # Lesezeichen-Speicher
   │     └─ spotify/          # Panel, Hook, Statusanzeige
   ├─ .local/                 # Spotify-Token (gitignoriert)
   └─ data/
      ├─ tickets/             # T-0001-kurztitel.md
      ├─ events/              # 2026-10-02-kurztitel.md
      ├─ links/               # kurztitel.md
      └─ settings.md
```

Architekturregeln:

- **Feature-Ordner**: alles zu einem Feature liegt zusammen.
- **Repository-Pattern**: Nur Repositories kennen das Dateisystem. Routen und Frontend
  arbeiten mit typisierten Objekten, damit der Speicher später austauschbar ist.
- Geteilte Typen (`Ticket`, `CalendarEvent`, `Quadrant` …) in `shared/types.ts`,
  importiert von Frontend **und** Backend.

## Datenformat

Ticket (`data/tickets/T-0001-login-bug.md`):

```markdown
---
id: T-0001
titel: Login schlägt fehl
status: offen          # offen | in-arbeit | erledigt
quadrant: sofort       # sofort | planen | delegieren | streichen | leer = Inbox
faellig: 2026-10-02    # optional, erscheint im Kalender
tags: [atlas, auth]
erstellt: 2026-09-27
---

## Problem
...
```

Termin (`data/events/2026-10-02-review.md`): Frontmatter mit `titel`, `datum`,
optional `start`, `ende`, `ort`; Body = Notizen. Der Dateiname ohne `.md` ist die ID.

Wenn Dateien direkt in Neovim bearbeitet werden, muss sich das Tool per Live-Sync
aktualisieren. Beim Schreiben das Frontmatter sauber erhalten und den Markdown-Body
nicht verändern.

## API

- `GET/POST /api/tickets`, `GET/PATCH/DELETE /api/tickets/:id`
- `GET/POST /api/events`, `GET/PATCH/DELETE /api/events/:id`
- `GET/POST /api/links`, `PATCH/DELETE /api/links/:id`
- `GET/PATCH /api/settings`
- `GET /api/spotify/status`, `/login`, `/callback`, `/aktuell`, `/geraete`;
  `POST /api/spotify/steuerung`, `/geraet`, `/logout`
- `GET /api/stream` (Server-Sent Events für Dateiänderungen)
- Eingaben serverseitig mit `zod` validieren. IDs nie direkt als Pfad verwenden:
  erst Format prüfen, dann `sichererPfad()` aus `server/paths.ts`.

## Windows-Regeln

- Keine Unix-Idiome in npm-Skripten (kein `VAR=x cmd`, keine Single-Quotes).
- Im Node-Code immer `path.join`/`path.resolve` und `fileURLToPath(import.meta.url)`.
- Dateinamen-Slugs müssen Windows-sicher sein: verbotene Zeichen `< > : " / \ | ? *`,
  Steuerzeichen und reservierte Gerätenamen (`CON`, `PRN`, `NUL`, `COM1` …) filtern,
  Umlaute transliterieren. Dafür gibt es `slugify()` in `server/paths.ts`.
- `.gitattributes` erzwingt LF.

## Features & Phasen

- **Phase 0 – Setup** ✔ Projektgerüst, `npm run dev`, Repository-Schicht, Live-Sync,
  Dracula-Theme, README.
- **Phase 1 – Pixel-Umbau und Tickets** ✔ Pixel-Sprites aus Pillow, Pixel-Schrift,
  Dock am unteren Rand mit Mac-Vergrößerung, die Kuh läuft darauf hin und her und
  springt über vergrößerte Symbole, Ticketliste mit Filtern, Markdown-Editor mit
  Vim-Modus und Vorschau, schreibende API-Routen.
- **Phase 2 – Eisenhower-Matrix** ✔ Inbox plus vier Quadranten, Karten per
  Drag & Drop (`@dnd-kit/core`). Das `PATCH` läuft optimistisch: Die Karte liegt
  sofort am Ziel, bei einem Fehler wird genau dieses Ticket zurückgesetzt und
  eine Meldung gezeigt. Pixel-Icons für die Felder, Favicon als Kuhkopf.
- **Phase 3 – Kalender** ✔ Eigene Monats- und Wochenansicht (keine große
  Kalender-Library), Woche beginnt montags über die Locale `de`. Termine
  anlegen, bearbeiten, löschen; fällige Tickets erscheinen mit. Verschiebt sich
  das Datum, wandert die Datei mit, damit `data/events/` chronologisch sortiert
  bleibt.
- **Phase 4 – Pixel-Kuh** ✔ vorgezogen nach Phase 1. `cow_sprites.py` erzeugt die
  Kuh aus einem Zeichenraster (ein Zeichen = eine Palettenfarbe), `reference/kuh.png`
  ist die Vorlage. Sprite-Sheets für `idle`, `rollen`, `freuen`, `schlafen`,
  hochskaliert mit `Image.NEAREST`. Die Quadranten-Icons und das Favicon kamen
  mit Phase 2 dazu.
- **Phase 5 – Spotify** ✔ **Echte Kontoanbindung** statt Embed: OAuth mit PKCE
  über das Backend, Jetzt-läuft-Anzeige und Fernbedienung (Play, Pause, vor,
  zurück, Gerätewahl) über die Web-API. Client-ID in `data/settings.md`, der
  Refresh-Token getrennt davon in `prodtool/.local/` (gitignoriert). Musik ist
  **kein Bereich**, sondern ein Schalter im Dock.

## Fallstricke, die schon einmal weh getan haben

- **`zod`: `.partial()` entfernt keine `.default()`-Werte.** Ein PATCH-Schema aus
  `anlegeSchema.partial()` setzt fehlende Felder auf ihre Vorgabe und leert damit
  stillschweigend Tags und Text. Für Teiländerungen ein eigenes Schema **ohne**
  Vorgaben schreiben.
- **`undefined` überlebt `JSON.stringify` nicht.** Um ein optionales Feld zu löschen,
  schickt das Frontend `null`; ein fehlendes Feld heißt „nicht anfassen".
- **Vite beobachtet die ganze Projektwurzel.** Ohne
  `server.watch.ignored: ['**/data/**']` löst jede gespeicherte Markdown-Datei einen
  vollständigen Seiten-Neuladen aus – mitten im Tippen. Für Datenänderungen ist
  ausschließlich der eigene SSE-Live-Sync zuständig.
- **Das Dock darf nicht `overflow: auto` haben**, solange vergrößert wird: Ein
  wachsendes Symbol ragt heraus und würde sonst abgeschnitten.
- **Ziehen und Klicken nicht über eine Mindestdistanz raten.** Die Karten haben
  einen eigenen Griff; nur der startet das Ziehen. Auf Touch ist die Unterscheidung
  sonst kaum zuverlässig zu treffen.
- **Rollback nur für das betroffene Ticket**, nicht für die ganze Liste: Sonst
  verwirft man eine Live-Sync-Aktualisierung, die zwischenzeitlich eingetroffen ist.
- **Anlege-Aktionen brauchen eine Sperre.** Hält man Enter auf einer fokussierten
  Schaltfläche gedrückt, wiederholt der Browser den Klick – einmal sind daraus in
  gut einer Minute über hundert Dateien auf der Platte geworden.
- **Uhrzeiten im YAML müssen in Anführungszeichen bleiben**, sonst liest YAML
  `09:30` als Zahl. Nur reine ISO-Daten werden beim Schreiben entquotet.
- **`hostname.endsWith('spotify.com')` ist keine Domainprüfung** – darauf passt
  auch `boesespotify.com`. Es muss die Domain selbst oder eine echte Subdomain sein.
- **Das Spotify-Embed war eine Sackgasse.** Ohne Premium spielt es
  grundsätzlich nur 30-Sekunden-Ausschnitte, und selbst mit Premium hängt es an
  Drittanbieter-Cookies, die Chrome und Brave einschränken. Ersetzt durch eine
  echte Kontoanbindung über die Web-API.
- **Zugangsdaten gehören nicht nach `data/`.** Der Ordner wird mitversioniert.
  Der Spotify-Refresh-Token liegt in `prodtool/.local/`, das die `.gitignore`
  ausschließt; die Datei bekommt zusätzlich `0600`.
- **Spotify erlaubt `http` nur für die Loopback-Adresse** – als Redirect-URI
  also `127.0.0.1` und ausdrücklich nicht `localhost`.
- **Ein `iframe` lädt nie, wenn es seine Adresse bekommt, bevor es gezeichnet
  wurde.** Chrome hält es dann für unsichtbar und holt die Anfrage auch später
  nicht nach. Dasselbe gilt für `loading="lazy"` in einem zugeklappten Kasten.
  Lösung: Adresse erst nach zwei `requestAnimationFrame` setzen.
- **`server.watch.ignored` in Vite ersetzt die Vorgaben**, statt sie zu ergänzen.
  `node_modules` und `.git` müssen deshalb mit aufgeführt werden.

## Nachträge nach Phase 5

- Die Kuh hat **kein** Dock-Symbol; angezogen wird sie per Klick auf sie selbst.
  Ihre Anziehsachen sind eigene Sprite-Ebenen mit gleicher Bewegung, keine
  fertig kombinierten Zeichnungen.
- Sie folgt der Wölbung des vergrößerten Docks und fällt mit Schwerkraft
  zurück; beim Überfahren hüpft sie und zeigt ein Briefing.
- Links werden wie Tickets und Termine als eine Markdown-Datei je Eintrag
  abgelegt. Nur `http` und `https` sind erlaubt – sonst landete `javascript:`
  aus einer Datei als anklickbarer Link in der Seite.

## Code-Stil

- Clean Code, DRY, sprechende Variablennamen, kleine Funktionen.
- TypeScript im `strict`-Modus, kein `any`. Enums sind durch `erasableSyntaxOnly`
  verboten – stattdessen Union-Types aus `as const`-Arrays.
- **Kommentare auf Deutsch**, direkt am Code: Erkläre verwendete Operatoren, Patterns
  und den Aufbau kurz, aber präzise. Nach jeder Phase eine kurze Zusammenfassung in
  Textform, was gebaut wurde und warum.
- UI-Texte auf Deutsch mit korrekten Umlauten (ä, ö, ü, ß).
- Dark Theme im Dracula-Farbschema als Standard.
- Kleine, sinnvolle Git-Commits pro Teilschritt.

## Arbeitsweise

1. Diese Datei komplett lesen und offene Fragen stellen, bevor es losgeht.
2. Für jede Phase zuerst einen kurzen Plan zeigen (Dateien, Schritte).
3. Umsetzen, selbst testen (`npm run typecheck`, `npm run lint`, `npm run dev`),
   und am Ende der Phase stoppen.
