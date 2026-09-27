import type { CalendarEvent, Settings, Ticket } from '../../shared/types.ts'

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

  return (await antwort.json()) as T
}

export const api = {
  health: () => anfrage<{ ok: boolean }>('/health'),
  tickets: () => anfrage<Ticket[]>('/tickets'),
  ticket: (id: string) => anfrage<Ticket>(`/tickets/${encodeURIComponent(id)}`),
  events: () => anfrage<CalendarEvent[]>('/events'),
  settings: () => anfrage<Settings>('/settings'),
}
