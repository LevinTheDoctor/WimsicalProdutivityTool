import { useEffect, useState } from 'react'
import { api } from './shared/api.ts'
import { ANSICHT_TITEL, type Ansicht } from './shared/ansichten.ts'
import { setzeToene } from './shared/sound.ts'
import { useMediaQuery } from './shared/useMediaQuery.ts'
import { CalendarPanel } from './features/calendar/CalendarPanel.tsx'
import { Dock } from './features/dock/Dock.tsx'
import { EisenhowerPanel } from './features/eisenhower/EisenhowerPanel.tsx'
import { MascotPanel } from './features/mascot/MascotPanel.tsx'
import { SpotifyPanel } from './features/spotify/SpotifyPanel.tsx'
import { TicketsPanel } from './features/tickets/TicketsPanel.tsx'
import { useTickets } from './features/tickets/useTickets.ts'

/**
 * App-Shell des Aufgaben-Tools.
 *
 * Die Navigation sitzt im Dock am unteren Rand, darauf läuft die Kuh. Der
 * Inhaltsbereich lässt unten so viel Luft, dass beide nichts verdecken.
 */

export default function App() {
  const [ansicht, setAnsicht] = useState<Ansicht>('tickets')
  // Die Auswahl liegt hier oben, damit ein Klick auf eine Karte in der Matrix
  // das Ticket in der Ticketansicht öffnen kann.
  const [gewaehltesTicket, setGewaehltesTicket] = useState<string | null>(null)
  const [toeneAn, setToeneAn] = useState(true)
  // Wer im Betriebssystem „Bewegung reduzieren" einschaltet, soll das sofort
  // sehen – deshalb wird die Abfrage mitgehört und nicht nur einmal gelesen.
  const bewegungErlaubt = !useMediaQuery('(prefers-reduced-motion: reduce)')

  // Der Ticket-Zustand liegt hier oben, weil das Dock ebenfalls ein Ticket
  // anlegen können soll.
  const daten = useTickets()

  // Die Ton-Einstellung kommt aus data/settings.md – wie alles andere also
  // direkt im Editor änderbar.
  useEffect(() => {
    api
      .settings()
      .then((einstellungen) => {
        setToeneAn(einstellungen.sounds)
        setzeToene(einstellungen.sounds)
      })
      .catch(() => {
        // Ohne Backend bleibt es bei der Vorgabe „an".
      })
  }, [])

  const schalteToene = () => {
    const neu = !toeneAn
    setToeneAn(neu)
    setzeToene(neu)
  }

  const neuesTicket = async () => {
    const angelegt = await daten.anlegen({ titel: 'Neues Ticket', body: '## Problem\n\n' })
    // `null` heißt: Es lief schon ein Anlegen, dieser Aufruf wurde abgewiesen.
    if (angelegt === null) return
    setGewaehltesTicket(angelegt.id)
    setAnsicht('tickets')
  }

  /** Aus der Matrix heraus ein Ticket in der Ticketansicht öffnen. */
  const oeffneTicket = (id: string) => {
    setGewaehltesTicket(id)
    setAnsicht('tickets')
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-4 border-b-4 border-zeile bg-flaeche px-4 py-3 sm:px-6">
        <img
          src="/sprites/icons/kuh-aktiv.png"
          alt=""
          width={28}
          height={28}
          className="pixelig size-7"
        />
        <h1 className="schriftpixel text-[10px] text-text sm:text-xs">Aufgaben-Tool</h1>
        <span className="schriftpixel ml-auto text-[8px] text-gedimmt">
          {ANSICHT_TITEL[ansicht]}
        </span>
      </header>

      {/* Unten Platz lassen: dort liegen Dock und Kuh. */}
      <main className="flex-1 p-4 pb-40 sm:p-6 sm:pb-44">
        {ansicht === 'tickets' && (
          <TicketsPanel
            daten={daten}
            gewaehlt={gewaehltesTicket}
            setzeGewaehlt={setGewaehltesTicket}
          />
        )}
        {ansicht === 'matrix' && (
          <EisenhowerPanel daten={daten} oeffneTicket={oeffneTicket} />
        )}
        {ansicht === 'kalender' && (
          <CalendarPanel tickets={daten.tickets} oeffneTicket={oeffneTicket} />
        )}
        {ansicht === 'musik' && <SpotifyPanel />}
        {ansicht === 'kuh' && <MascotPanel />}
      </main>

      <Dock
        ansicht={ansicht}
        setzeAnsicht={setAnsicht}
        toeneAn={toeneAn}
        schalteToene={schalteToene}
        neuesTicket={() => void neuesTicket()}
        legtTicketAn={daten.laeuftAnlegen}
        bewegungErlaubt={bewegungErlaubt}
      />
    </div>
  )
}
