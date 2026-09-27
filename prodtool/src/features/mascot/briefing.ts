import type { CalendarEvent, Ticket } from '../../../shared/types.ts'

/**
 * Was die Kuh in ihrer Sprechblase erzählt.
 *
 * Bewusst eine reine Funktion ohne React: leicht zu lesen, leicht zu ändern
 * und sie lässt sich für jeden beliebigen Tag berechnen.
 */
export function briefingZeilen(
  tickets: Ticket[],
  events: CalendarEvent[],
  heute: string,
): string[] {
  const zeilen: string[] = []

  const heutigeTermine = events
    .filter((event) => event.datum === heute)
    // Ganztägiges zuerst, danach nach Uhrzeit.
    .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''))

  if (heutigeTermine.length === 0) {
    zeilen.push('Heute kein Termin.')
  } else {
    const [naechster] = heutigeTermine
    const zeit = naechster?.start === undefined ? 'ganztägig' : `um ${naechster.start}`
    zeilen.push(
      heutigeTermine.length === 1
        ? `1 Termin heute: ${naechster?.titel ?? ''} ${zeit}.`
        : `${heutigeTermine.length} Termine heute, als Nächstes ${naechster?.titel ?? ''} ${zeit}.`,
    )
  }

  const offen = tickets.filter((ticket) => ticket.status !== 'erledigt')

  const ueberfaellig = offen.filter(
    (ticket) => ticket.faellig !== undefined && ticket.faellig < heute,
  )
  if (ueberfaellig.length > 0) {
    zeilen.push(
      ueberfaellig.length === 1
        ? `1 Ticket ist überfällig: ${ueberfaellig[0]?.titel ?? ''}.`
        : `${ueberfaellig.length} Tickets sind überfällig.`,
    )
  }

  const heuteFaellig = offen.filter((ticket) => ticket.faellig === heute)
  if (heuteFaellig.length > 0) {
    zeilen.push(`${heuteFaellig.length} Ticket(s) heute fällig.`)
  }

  const sofort = offen.filter((ticket) => ticket.quadrant === 'sofort')
  if (sofort.length > 0) {
    zeilen.push(`${sofort.length} im Quadranten „sofort".`)
  }

  const inbox = offen.filter((ticket) => ticket.quadrant === undefined)
  if (inbox.length > 0) {
    zeilen.push(`${inbox.length} noch nicht einsortiert.`)
  }

  if (zeilen.length === 1 && offen.length === 0) zeilen.push('Und nichts offen. Muh.')

  // Mehr als vier Zeilen liest niemand in einer Sprechblase.
  return zeilen.slice(0, 4)
}
