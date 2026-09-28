/**
 * Geteilte Typen für Frontend und Backend.
 *
 * Diese Datei ist die einzige Quelle der Wahrheit für die Datenformen. Sie wird
 * sowohl von `server/` (über tsx) als auch von `src/` (über Vite) importiert.
 * Bewusst nur Typen und Konstanten – keine Node- oder Browser-APIs, damit die
 * Datei auf beiden Seiten lauffähig bleibt.
 *
 * Statt `enum` werden Union-Types aus `as const`-Arrays abgeleitet: Enums
 * erzeugen Laufzeit-Code und sind daher durch `erasableSyntaxOnly` verboten.
 */

/** Alle gültigen Ticket-Zustände in der Reihenfolge des Arbeitsablaufs. */
export const TICKET_STATUS = ['offen', 'in-arbeit', 'erledigt'] as const
// `typeof X[number]` bildet die Union aus den Array-Elementen: 'offen' | 'in-arbeit' | 'erledigt'
export type TicketStatus = (typeof TICKET_STATUS)[number]

/** Die vier Felder der Eisenhower-Matrix. Ohne Quadrant liegt ein Ticket in der Inbox. */
export const QUADRANTEN = ['sofort', 'planen', 'delegieren', 'streichen'] as const
export type Quadrant = (typeof QUADRANTEN)[number]

/**
 * Ein Ticket entspricht genau einer Datei `data/tickets/T-0001-kurztitel.md`.
 * Die Frontmatter-Felder werden 1:1 abgebildet, `body` ist der Markdown-Text
 * unterhalb des Frontmatters.
 */
export interface Ticket {
  /** Fachliche ID im Format `T-0001`, zugleich Teil des Dateinamens. */
  id: string
  titel: string
  status: TicketStatus
  /** `undefined` = Inbox, noch nicht einsortiert. */
  quadrant?: Quadrant
  /** ISO-Datum `YYYY-MM-DD`; taucht im Kalender auf. */
  faellig?: string
  tags: string[]
  /** ISO-Datum `YYYY-MM-DD` des Anlegens. */
  erstellt: string
  /** Markdown-Text unterhalb des Frontmatters, unverändert aus der Datei. */
  body: string
}

/**
 * Ein Termin entspricht `data/events/2026-10-02-kurztitel.md`.
 * Die ID ist der Dateiname ohne Endung, damit sie stabil und URL-tauglich ist.
 */
export interface CalendarEvent {
  id: string
  titel: string
  /** ISO-Datum `YYYY-MM-DD`. */
  datum: string
  /** Uhrzeit `HH:MM`, optional – ganztägige Termine haben keine. */
  start?: string
  ende?: string
  ort?: string
  body: string
}

/**
 * Teiländerung an einem Ticket.
 *
 * Ein **fehlendes** Feld bleibt unangetastet, `null` löscht ein optionales
 * Feld. Diese Unterscheidung ist nötig, weil `JSON.stringify` Schlüssel mit
 * `undefined` wegwirft – ohne `null` ließe sich ein Quadrant nie wieder leeren.
 */
export interface TicketAenderung {
  titel?: string
  status?: TicketStatus
  quadrant?: Quadrant | null
  faellig?: string | null
  tags?: string[]
  body?: string
}

/**
 * Ein gespeicherter Link entspricht `data/links/hono-doku.md`.
 * Der Dateiname ohne `.md` ist die ID.
 */
export interface Link {
  id: string
  titel: string
  url: string
  tags: string[]
  /** ISO-Datum `YYYY-MM-DD` des Anlegens. */
  erstellt: string
  /** Freie Notizen als Markdown. */
  body: string
}

/** Teiländerung an einem Link; `null` löscht ein optionales Feld. */
export interface LinkAenderung {
  titel?: string
  url?: string
  tags?: string[]
  body?: string
}

/** Was die Kuh gerade trägt. Die Namen kommen aus `sprites/kuh.json`. */
export type Anziehsache = string

/** Einstellungen aus `data/settings.md` (Frontmatter). */
export interface Settings {
  /** Vollständige Spotify-Playlist-URL – womit „Abspielen" startet. */
  spotifyPlaylist?: string
  /**
   * Client-ID der eigenen Spotify-App.
   *
   * Kein Geheimnis: Bei PKCE ist die Client-ID öffentlich, abgesichert wird
   * der Ablauf über ein pro Anmeldung gewürfeltes Geheimnis. Sie darf deshalb
   * in `settings.md` stehen.
   */
  spotifyClientId?: string
  /** Globaler Schalter für die Oberflächen-Töne. */
  sounds: boolean
  /** Welche Anziehsachen die Kuh trägt. */
  kuhSachen: Anziehsache[]
}

/** Teiländerung an den Einstellungen. */
export interface SettingsAenderung {
  spotifyPlaylist?: string | null
  spotifyClientId?: string | null
  sounds?: boolean
  kuhSachen?: Anziehsache[]
}

/**
 * Teiländerung an einem Termin – dieselbe Regel wie bei `TicketAenderung`:
 * fehlendes Feld heißt „nicht anfassen", `null` löscht ein optionales Feld.
 */
export interface CalendarEventAenderung {
  titel?: string
  datum?: string
  start?: string | null
  ende?: string | null
  ort?: string | null
  body?: string
}

/** Wie es um die Spotify-Anmeldung steht. */
export interface SpotifyStatus {
  /** Ist eine Client-ID hinterlegt? */
  eingerichtet: boolean
  /** Liegt eine gültige Anmeldung vor? */
  verbunden: boolean
  /** Anzeigename des angemeldeten Kontos. */
  konto?: string
  /** Steuerung (Play, Pause, Weiter) setzt Premium voraus. */
  premium?: boolean
  /** Adresse, auf die zur Anmeldung weitergeleitet wird. */
  anmeldeAdresse?: string
}

/** Was gerade läuft. `null` im Feld `titel` heißt: nichts aktiv. */
export interface SpotifyWiedergabe {
  laeuft: boolean
  titel: string
  interpret: string
  album: string
  coverUrl?: string
  dauerMs: number
  positionMs: number
  /** Link auf den Titel bei Spotify. */
  url?: string
  /** Name des Geräts, auf dem gerade abgespielt wird. */
  geraet?: string
}

/** Ein Gerät, auf das die Wiedergabe umgelegt werden kann. */
export interface SpotifyGeraet {
  id: string
  name: string
  typ: string
  aktiv: boolean
}

/** Welche Datenquelle sich geändert hat – Nutzlast der SSE-Nachrichten. */
export const STREAM_BEREICHE = ['tickets', 'events', 'links', 'settings'] as const
export type StreamBereich = (typeof STREAM_BEREICHE)[number]

/**
 * Eine Live-Sync-Nachricht. Absichtlich ohne die geänderten Daten selbst:
 * Der Client lädt den betroffenen Bereich neu und bleibt dadurch immer
 * konsistent, auch wenn mehrere Dateien gleichzeitig geschrieben werden.
 */
export interface StreamEvent {
  bereich: StreamBereich
  /** Zeitstempel in Millisekunden, hilfreich zum Entprellen im Client. */
  zeit: number
}
