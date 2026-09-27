import { useState } from 'react'
import { LuEye, LuPencil, LuSave, LuTerminal, LuTrash2, LuTriangleAlert } from 'react-icons/lu'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  QUADRANTEN,
  TICKET_STATUS,
  type Ticket,
  type TicketAenderung,
} from '../../../shared/types.ts'
import { spiele } from '../../shared/sound.ts'
import { MarkdownEditor } from './MarkdownEditor.tsx'

interface TicketDetailProps {
  ticket: Ticket
  aendern: (id: string, aenderung: TicketAenderung) => Promise<Ticket>
  loeschen: (id: string) => Promise<void>
}

/** Merkt sich die Vim-Vorliebe über Sitzungen hinweg. */
const VIM_SCHLUESSEL = 'aufgaben-tool:vim'

function vimVorgabe(): boolean {
  try {
    return localStorage.getItem(VIM_SCHLUESSEL) === 'an'
  } catch {
    // Privater Modus oder gesperrte Speicherung – dann eben ohne Vim.
    return false
  }
}

/**
 * Detailansicht eines Tickets: Kopfdaten, Markdown-Editor und Vorschau.
 *
 * Gespeichert wird **ausdrücklich** per Knopf oder Strg+S. Automatisches
 * Speichern würde sich mit dem Datei-Watcher und einem offenen Neovim in die
 * Quere kommen.
 */
export function TicketDetail({ ticket, aendern, loeschen }: TicketDetailProps) {
  const [entwurf, setEntwurf] = useState(ticket.body)
  const [titel, setTitel] = useState(ticket.titel)
  // Die Fassung, von der aus bearbeitet wird – Grundlage der Konflikterkennung.
  const [basis, setBasis] = useState(ticket)
  const [reiter, setReiter] = useState<'bearbeiten' | 'vorschau'>('bearbeiten')
  const [vimModus, setVimModus] = useState(vimVorgabe)
  const [speichert, setSpeichert] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)

  /** Ob der Entwurf von der Fassung abweicht, auf der er aufsetzt. */
  const geaendert = entwurf !== basis.body || titel !== basis.titel
  /** Ob die Datei sich seit dem Bearbeitungsbeginn von außen verändert hat. */
  const extern = ticket.body !== basis.body || ticket.titel !== basis.titel

  const uebernehmen = (frisch: Ticket) => {
    setBasis(frisch)
    setEntwurf(frisch.body)
    setTitel(frisch.titel)
  }

  // Zustand an geänderte Eingaben anpassen – bewusst **während des Renders**
  // statt in einem Effekt: React verwirft den angefangenen Durchlauf sofort
  // und rendert mit den neuen Werten weiter, ohne dass kurz die alten Inhalte
  // aufblitzen. Beide Zweige laufen zusammen, weil die jeweilige Bedingung
  // danach nicht mehr zutrifft.
  const [letzteId, setLetzteId] = useState(ticket.id)
  if (letzteId !== ticket.id) {
    // Anderes Ticket gewählt: alles zurücksetzen.
    setLetzteId(ticket.id)
    uebernehmen(ticket)
  } else if (extern && !geaendert) {
    // Die Datei wurde von außen geändert – etwa aus Neovim – und hier ist
    // nichts Offenes. Dann einfach nachziehen; genau dafür ist der Live-Sync da.
    uebernehmen(ticket)
  }

  // Konflikt nur, wenn beides zusammentrifft: offene Änderungen **und** eine
  // externe Änderung. Nur dann muss der Nutzer entscheiden.
  const konflikt = geaendert && extern

  const speichern = async () => {
    setSpeichert(true)
    setFehler(null)
    try {
      uebernehmen(await aendern(ticket.id, { body: entwurf, titel }))
      spiele('speichern')
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Speichern fehlgeschlagen')
      spiele('fehler')
    } finally {
      setSpeichert(false)
    }
  }

  const schalteVim = () => {
    const neu = !vimModus
    setVimModus(neu)
    try {
      localStorage.setItem(VIM_SCHLUESSEL, neu ? 'an' : 'aus')
    } catch {
      // Nicht schlimm – dann gilt die Einstellung nur für diese Sitzung.
    }
  }

  return (
    <section className="pixelrahmen m-1 bg-flaeche p-5">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <span className="schriftpixel text-[10px] text-lila">{ticket.id}</span>
        <input
          value={titel}
          onChange={(event) => setTitel(event.target.value)}
          aria-label="Titel"
          className="min-w-40 flex-1 bg-hintergrund px-2 py-1 text-sm text-text outline-none"
        />
        <button
          type="button"
          onClick={() => void loeschen(ticket.id)}
          title="Ticket löschen"
          className="p-2 text-gedimmt hover:text-rot"
        >
          <LuTrash2 aria-hidden className="size-4" />
          <span className="sr-only">Ticket löschen</span>
        </button>
      </header>

      {/* Kopfdaten: alles schreibt direkt ins Frontmatter der Datei. */}
      <div className="mb-4 flex flex-wrap gap-3 text-xs">
        <label className="flex items-center gap-2">
          <span className="text-gedimmt">Status</span>
          <select
            value={ticket.status}
            onChange={(event) =>
              void aendern(ticket.id, {
                status: event.target.value as Ticket['status'],
              })
            }
            className="bg-hintergrund px-2 py-1 text-text"
          >
            {TICKET_STATUS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-gedimmt">Quadrant</span>
          <select
            value={ticket.quadrant ?? ''}
            onChange={(event) =>
              // Leere Auswahl heißt Inbox: `null` löscht das Feld in der Datei,
              // `undefined` würde beim Serialisieren wegfallen und nichts ändern.
              void aendern(ticket.id, {
                quadrant: (event.target.value || null) as TicketAenderung['quadrant'],
              })
            }
            className="bg-hintergrund px-2 py-1 text-text"
          >
            <option value="">Inbox</option>
            {QUADRANTEN.map((quadrant) => (
              <option key={quadrant} value={quadrant}>
                {quadrant}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-gedimmt">Fällig</span>
          <input
            type="date"
            value={ticket.faellig ?? ''}
            onChange={(event) =>
              void aendern(ticket.id, { faellig: event.target.value || null })
            }
            className="bg-hintergrund px-2 py-1 text-text"
          />
        </label>

        {ticket.tags.length > 0 && (
          <span className="flex items-center gap-1">
            {ticket.tags.map((tag) => (
              <span key={tag} className="bg-zeile px-2 py-1 text-cyan">
                {tag}
              </span>
            ))}
          </span>
        )}
      </div>

      {konflikt && (
        <p className="mb-3 flex flex-wrap items-center gap-3 bg-orange/15 p-3 text-xs text-orange">
          <LuTriangleAlert aria-hidden className="size-4 shrink-0" />
          Die Datei wurde von außen geändert, während hier noch etwas offen ist.
          <button
            type="button"
            onClick={() => uebernehmen(ticket)}
            className="schriftpixel bg-orange px-2 py-1 text-[8px] text-hintergrund"
          >
            Neu laden
          </button>
          <button
            type="button"
            onClick={() => void speichern()}
            className="schriftpixel bg-zeile px-2 py-1 text-[8px] text-text"
          >
            Meine Fassung
          </button>
        </p>
      )}

      {/* Reiter und Werkzeuge */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {(['bearbeiten', 'vorschau'] as const).map((ziel) => (
          <button
            key={ziel}
            type="button"
            onClick={() => setReiter(ziel)}
            className={`schriftpixel flex items-center gap-2 px-3 py-2 text-[8px] ${
              reiter === ziel ? 'bg-lila text-hintergrund' : 'bg-zeile text-gedimmt'
            }`}
          >
            {ziel === 'bearbeiten' ? (
              <LuPencil aria-hidden className="size-3" />
            ) : (
              <LuEye aria-hidden className="size-3" />
            )}
            {ziel === 'bearbeiten' ? 'Bearbeiten' : 'Vorschau'}
          </button>
        ))}

        <button
          type="button"
          onClick={schalteVim}
          aria-pressed={vimModus}
          title="Vim-Modus umschalten"
          className={`schriftpixel flex items-center gap-2 px-3 py-2 text-[8px] ${
            vimModus ? 'bg-gruen text-hintergrund' : 'bg-zeile text-gedimmt'
          }`}
        >
          <LuTerminal aria-hidden className="size-3" />
          Vim
        </button>

        <button
          type="button"
          onClick={() => void speichern()}
          disabled={!geaendert || speichert}
          className="schriftpixel ml-auto flex items-center gap-2 bg-gruen px-3 py-2 text-[8px] text-hintergrund disabled:bg-zeile disabled:text-gedimmt"
        >
          <LuSave aria-hidden className="size-3" />
          {speichert ? 'Speichert' : geaendert ? 'Speichern' : 'Gespeichert'}
        </button>
      </div>

      {fehler !== null && <p className="mb-2 text-xs text-rot">{fehler}</p>}

      {reiter === 'bearbeiten' ? (
        <MarkdownEditor
          wert={entwurf}
          beiAenderung={setEntwurf}
          vimModus={vimModus}
          beiSpeichern={() => void speichern()}
        />
      ) : (
        <div className="markdown min-h-64 bg-hintergrund p-4 text-sm">
          <Markdown remarkPlugins={[remarkGfm]}>{entwurf}</Markdown>
        </div>
      )}
    </section>
  )
}
