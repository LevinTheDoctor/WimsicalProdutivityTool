import { useEffect, useState } from 'react'
import { ANSICHT_TITEL, type Ansicht } from './shared/ansichten.ts'
import { setzeToene } from './shared/sound.ts'
import { useMediaQuery } from './shared/useMediaQuery.ts'
import { useSettings } from './shared/useSettings.ts'
import { CalendarPanel } from './features/calendar/CalendarPanel.tsx'
import { useEvents } from './features/calendar/useEvents.ts'
import { Dock } from './features/dock/Dock.tsx'
import { EisenhowerPanel } from './features/eisenhower/EisenhowerPanel.tsx'
import { LinksPanel } from './features/links/LinksPanel.tsx'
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
  const [musikOffen, setMusikOffen] = useState(false)
  const [toeneAn, setToeneAn] = useState(true)
  // Wer im Betriebssystem „Bewegung reduzieren" einschaltet, soll das sofort
  // sehen – deshalb wird die Abfrage mitgehört und nicht nur einmal gelesen.
  const bewegungErlaubt = !useMediaQuery('(prefers-reduced-motion: reduce)')

  // Der Ticket-Zustand liegt hier oben, weil das Dock ebenfalls ein Ticket
  // anlegen können soll.
  const daten = useTickets()
  // Termine liegen ebenfalls hier oben: Der Kalender braucht sie, und die Kuh
  // erzählt in ihrer Sprechblase, was heute ansteht.
  const termine = useEvents()

  // Die Einstellungen kommen aus data/settings.md und werden mitverfolgt –
  // eine dort geänderte Playlist wirkt sich sofort aus.
  const { settings, speichern: speichereSettings } = useSettings()

  // Die Datei gibt die Vorgabe, der Schalter im Dock darf sie übersteuern.
  // Deshalb wird nur nachgezogen, wenn sich der **Dateiwert** ändert – sonst
  // würde jedes Neuladen der Einstellungen den Schalter zurückstellen.
  const [letzterDateiwert, setLetzterDateiwert] = useState(settings.sounds)
  if (letzterDateiwert !== settings.sounds) {
    setLetzterDateiwert(settings.sounds)
    setToeneAn(settings.sounds)
  }

  useEffect(() => {
    setzeToene(toeneAn)
  }, [toeneAn])

  const schalteToene = () => setToeneAn((vorher) => !vorher)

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
          <CalendarPanel
            termine={termine}
            tickets={daten.tickets}
            oeffneTicket={oeffneTicket}
          />
        )}
        {ansicht === 'links' && <LinksPanel />}
      </main>

      <Dock
        ansicht={ansicht}
        setzeAnsicht={setAnsicht}
        toeneAn={toeneAn}
        schalteToene={schalteToene}
        neuesTicket={() => void neuesTicket()}
        legtTicketAn={daten.laeuftAnlegen}
        musikOffen={musikOffen}
        schalteMusik={() => setMusikOffen((vorher) => !vorher)}
        playlist={settings.spotifyPlaylist}
        kuhSachen={settings.kuhSachen}
        speichereKuhSachen={(sachen) => void speichereSettings({ kuhSachen: sachen })}
        tickets={daten.tickets}
        events={termine.events}
        bewegungErlaubt={bewegungErlaubt}
      />
    </div>
  )
}
