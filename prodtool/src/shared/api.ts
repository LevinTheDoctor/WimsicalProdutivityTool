import type {
  CalendarEvent,
  CalendarEventAenderung,
  Link,
  LinkAenderung,
  Settings,
  SettingsAenderung,
  SpotifyGeraet,
  SpotifyStatus,
  SpotifyWiedergabe,
  Ticket,
  TicketAenderung,
} from '../../shared/types.ts'

/**
 * Dünner Zugriff auf das Backend.
 *
 * Alle Pfade sind relativ zu `/api`; im Entwicklungsbetrieb leitet der
 * Vite-Proxy sie an 127.0.0.1:5174 weiter. Dadurch steht nirgends im Frontend
 * eine Host-Adresse, und ein späterer Port-Wechsel betrifft nur die Vite-Config.
 */

/** Fehler einer API-Anfrage inklusive HTTP-Status. */
export class ApiFehler extends Error {
  /** HTTP-Status der fehlgeschlagenen Antwort. */
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiFehler'
    // Keine Parameter-Property: die erzeugt Laufzeit-Code und ist durch
    // `erasableSyntaxOnly` verboten.
    this.status = status
  }
}

/**
 * Generischer Aufruf. Der Typparameter `T` beschreibt die erwartete Antwort –
 * geprüft wird sie hier nicht, denn die Gegenstelle ist der eigene Server, der
 * seine Daten bereits mit zod validiert hat.
 */
async function anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
  const antwort = await fetch(`/api${pfad}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })

  if (!antwort.ok) {
    // Fehlermeldung des Servers durchreichen, falls sie als JSON kommt.
    const text = await antwort.text()
    throw new ApiFehler(text.length > 0 ? text : antwort.statusText, antwort.status)
  }

  // 204 hat keinen Rumpf; `json()` würde hier werfen.
  if (antwort.status === 204) return null as T
  return (await antwort.json()) as T
}

/** Felder, die beim Anlegen eines Tickets mitgegeben werden dürfen. */
export type NeuesTicket = Partial<Omit<Ticket, 'id' | 'erstellt'>> & { titel: string }

/** Beim Anlegen eines Links sind Titel und Adresse Pflicht. */
export type NeuerLink = Partial<Omit<Link, 'id' | 'erstellt'>> & {
  titel: string
  url: string
}

/** Beim Anlegen eines Termins sind Titel und Datum Pflicht. */
export type NeuerTermin = Partial<Omit<CalendarEvent, 'id'>> & {
  titel: string
  datum: string
}

export const api = {
  health: () => anfrage<{ ok: boolean }>('/health'),
  tickets: () => anfrage<Ticket[]>('/tickets'),
  ticket: (id: string) => anfrage<Ticket>(`/tickets/${encodeURIComponent(id)}`),
  ticketAnlegen: (ticket: NeuesTicket) =>
    anfrage<Ticket>('/tickets', { method: 'POST', body: JSON.stringify(ticket) }),
  ticketAendern: (id: string, aenderung: TicketAenderung) =>
    anfrage<Ticket>(`/tickets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(aenderung),
    }),
  ticketLoeschen: (id: string) =>
    anfrage<null>(`/tickets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  events: () => anfrage<CalendarEvent[]>('/events'),
  terminAnlegen: (termin: NeuerTermin) =>
    anfrage<CalendarEvent>('/events', { method: 'POST', body: JSON.stringify(termin) }),
  terminAendern: (id: string, aenderung: CalendarEventAenderung) =>
    anfrage<CalendarEvent>(`/events/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(aenderung),
    }),
  terminLoeschen: (id: string) =>
    anfrage<null>(`/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  links: () => anfrage<Link[]>('/links'),
  linkAnlegen: (link: NeuerLink) =>
    anfrage<Link>('/links', { method: 'POST', body: JSON.stringify(link) }),
  linkAendern: (id: string, aenderung: LinkAenderung) =>
    anfrage<Link>(`/links/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(aenderung),
    }),
  linkLoeschen: (id: string) =>
    anfrage<null>(`/links/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  settings: () => anfrage<Settings>('/settings'),
  settingsAendern: (aenderung: SettingsAenderung) =>
    anfrage<Settings>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(aenderung),
    }),

  spotifyStatus: () => anfrage<SpotifyStatus>('/spotify/status'),
  spotifyAktuell: () =>
    anfrage<{ wiedergabe: SpotifyWiedergabe | null }>('/spotify/aktuell'),
  spotifyGeraete: () => anfrage<{ geraete: SpotifyGeraet[] }>('/spotify/geraete'),
  spotifySteuerung: (befehl: string, geraetId?: string) =>
    anfrage<null>('/spotify/steuerung', {
      method: 'POST',
      body: JSON.stringify({ befehl, ...(geraetId === undefined ? {} : { geraetId }) }),
    }),
  spotifyGeraetWaehlen: (geraetId: string) =>
    anfrage<null>('/spotify/geraet', {
      method: 'POST',
      body: JSON.stringify({ geraetId, spielen: true }),
    }),
  spotifyAbmelden: () => anfrage<null>('/spotify/logout', { method: 'POST' }),
}
