import { useMemo, useState } from 'react'
import { LuExternalLink, LuPencil, LuPlus, LuSearch, LuTrash2, LuX } from 'react-icons/lu'
import type { Link } from '../../../shared/types.ts'
import { spiele } from '../../shared/sound.ts'
import { useLinks } from './useLinks.ts'

/** Zeigt die Domain – bei langen Adressen lesbarer als die volle URL. */
function domain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * Gespeicherte Links, abgelegt als eine Markdown-Datei je Eintrag.
 *
 * Bewusst schlicht: Adresse, Titel, Tags und optional eine Notiz. Alles
 * andere kann man in der Datei selbst ergänzen.
 */
export function LinksPanel() {
  const { links, laedt, fehler, anlegen, aendern, loeschen } = useLinks()
  const [suche, setSuche] = useState('')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [formular, setFormular] = useState<{ id: string | null } | null>(null)

  const tags = useMemo(
    () => [...new Set(links.flatMap((link) => link.tags))].sort(),
    [links],
  )

  const gefiltert = useMemo(() => {
    const begriff = suche.trim().toLowerCase()
    return links.filter(
      (link) =>
        (tagFilter === null || link.tags.includes(tagFilter)) &&
        (begriff === '' ||
          link.titel.toLowerCase().includes(begriff) ||
          link.url.toLowerCase().includes(begriff)),
    )
  }, [links, suche, tagFilter])

  const bearbeitet =
    formular?.id === undefined || formular.id === null
      ? null
      : (links.find((link) => link.id === formular.id) ?? null)

  if (fehler !== null) {
    return (
      <p className="pixelrahmen m-1 bg-flaeche p-5 text-sm text-rot">
        Backend nicht erreichbar: {fehler}
      </p>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <section className="pixelrahmen m-1 bg-flaeche p-4">
        <header className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="schriftpixel text-[10px]">Links</h2>
          <span className="text-xs text-gedimmt">
            {gefiltert.length}/{links.length}
          </span>
          <label className="ml-auto flex items-center gap-2 bg-hintergrund px-2 py-1">
            <LuSearch aria-hidden className="size-4 text-gedimmt" />
            <input
              value={suche}
              onChange={(event) => setSuche(event.target.value)}
              placeholder="Suchen …"
              aria-label="Links durchsuchen"
              className="w-32 bg-transparent text-sm text-text outline-none sm:w-44"
            />
          </label>
          <button
            type="button"
            onClick={() => setFormular({ id: null })}
            title="Neuer Link"
            className="bg-gruen p-1 text-hintergrund"
          >
            <LuPlus aria-hidden className="size-4" />
            <span className="sr-only">Neuer Link</span>
          </button>
        </header>

        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                className={`px-2 py-0.5 text-xs ${
                  tagFilter === tag ? 'bg-cyan text-hintergrund' : 'bg-zeile text-cyan'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {laedt ? (
          <p className="text-xs text-gedimmt">lädt …</p>
        ) : gefiltert.length === 0 ? (
          <p className="text-xs text-gedimmt">
            Noch nichts gespeichert. Leg einen Link an – oder schreib eine Datei
            in <code className="font-mono">data/links/</code>.
          </p>
        ) : (
          <ul className="space-y-1">
            {gefiltert.map((link) => (
              <li key={link.id} className="flex items-start gap-2 bg-hintergrund p-2">
                <a
                  href={link.url}
                  target="_blank"
                  // `noreferrer` gehört dazu: Ohne das könnte die geöffnete
                  // Seite über `window.opener` auf dieses Fenster zugreifen.
                  rel="noreferrer"
                  className="min-w-0 flex-1"
                  onClick={() => spiele('klick')}
                >
                  <span className="flex items-center gap-2">
                    <LuExternalLink aria-hidden className="size-3 shrink-0 text-lila" />
                    <span className="truncate text-sm text-text">{link.titel}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-gedimmt">
                    {domain(link.url)}
                  </span>
                  {link.tags.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {link.tags.map((tag) => (
                        <span key={tag} className="bg-zeile px-1 text-[10px] text-cyan">
                          #{tag}
                        </span>
                      ))}
                    </span>
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => setFormular({ id: link.id })}
                  title="Bearbeiten"
                  className="p-1 text-gedimmt hover:text-lila"
                >
                  <LuPencil aria-hidden className="size-4" />
                  <span className="sr-only">Bearbeiten</span>
                </button>
                <button
                  type="button"
                  onClick={() => void loeschen(link.id)}
                  title="Löschen"
                  className="p-1 text-gedimmt hover:text-rot"
                >
                  <LuTrash2 aria-hidden className="size-4" />
                  <span className="sr-only">Löschen</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {formular !== null && (
        <LinkFormular
          link={bearbeitet}
          anlegen={anlegen}
          aendern={aendern}
          schliessen={() => setFormular(null)}
        />
      )}
    </div>
  )
}

interface LinkFormularProps {
  link: Link | null
  anlegen: (neu: { titel: string; url: string; tags: string[]; body: string }) => Promise<Link | null>
  aendern: (id: string, aenderung: { titel: string; url: string; tags: string[]; body: string }) => Promise<Link>
  schliessen: () => void
}

/** Formular zum Anlegen und Bearbeiten eines Links. */
function LinkFormular({ link, anlegen, aendern, schliessen }: LinkFormularProps) {
  const [titel, setTitel] = useState(link?.titel ?? '')
  const [url, setUrl] = useState(link?.url ?? '')
  const [tags, setTags] = useState((link?.tags ?? []).join(', '))
  const [notiz, setNotiz] = useState(link?.body ?? '')
  const [fehler, setFehler] = useState<string | null>(null)
  const [laeuft, setLaeuft] = useState(false)

  // Wechselt die Auswahl, das Formular neu befüllen – während des Renders.
  const kennung = link?.id ?? 'neu'
  const [letzteKennung, setLetzteKennung] = useState(kennung)
  if (letzteKennung !== kennung) {
    setLetzteKennung(kennung)
    setTitel(link?.titel ?? '')
    setUrl(link?.url ?? '')
    setTags((link?.tags ?? []).join(', '))
    setNotiz(link?.body ?? '')
    setFehler(null)
  }

  const speichern = async () => {
    setLaeuft(true)
    setFehler(null)
    try {
      const werte = {
        titel: titel.trim(),
        url: url.trim(),
        // Kommagetrennt eingeben ist schneller als ein Tag-Widget.
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        body: notiz,
      }
      if (link === null) await anlegen(werte)
      else await aendern(link.id, werte)
      spiele('speichern')
      schliessen()
    } catch (ursache) {
      setFehler(ursache instanceof Error ? ursache.message : 'Speichern fehlgeschlagen')
      spiele('fehler')
    } finally {
      setLaeuft(false)
    }
  }

  const feld = 'bg-hintergrund px-2 py-1 text-sm text-text'

  return (
    <section className="pixelrahmen m-1 h-fit bg-flaeche p-4">
      <header className="mb-4 flex items-center gap-3">
        <h3 className="schriftpixel text-[10px] text-lila">
          {link === null ? 'Neuer Link' : 'Link'}
        </h3>
        <button
          type="button"
          onClick={schliessen}
          title="Schließen"
          className="ml-auto p-1 text-gedimmt hover:text-text"
        >
          <LuX aria-hidden className="size-4" />
          <span className="sr-only">Schließen</span>
        </button>
      </header>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Adresse</span>
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://…"
            className={feld}
            autoFocus
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Titel</span>
          <input
            value={titel}
            onChange={(event) => setTitel(event.target.value)}
            className={feld}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Tags, mit Komma getrennt</span>
          <input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="doku, backend"
            className={feld}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gedimmt">Notiz</span>
          <textarea
            value={notiz}
            onChange={(event) => setNotiz(event.target.value)}
            rows={4}
            className={`${feld} font-mono`}
          />
        </label>
      </div>

      {fehler !== null && <p className="mt-2 text-xs text-rot">{fehler}</p>}

      <button
        type="button"
        onClick={() => void speichern()}
        disabled={laeuft || url.trim().length === 0 || titel.trim().length === 0}
        className="schriftpixel mt-4 bg-gruen px-3 py-2 text-[8px] text-hintergrund disabled:bg-zeile disabled:text-gedimmt"
      >
        {laeuft ? 'Speichert' : 'Speichern'}
      </button>
    </section>
  )
}
