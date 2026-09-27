import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { EditorState, type Extension } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, placeholder } from '@codemirror/view'
import { vim } from '@replit/codemirror-vim'
import { useEffect, useRef } from 'react'

interface MarkdownEditorProps {
  wert: string
  beiAenderung: (wert: string) => void
  vimModus: boolean
  /** Wird bei Strg+S bzw. Cmd+S aufgerufen. */
  beiSpeichern: () => void
}

/**
 * Markdown-Editor auf CodeMirror 6, optional im Vim-Modus.
 *
 * CodeMirror wird bewusst nicht bei jedem Tastendruck neu gebaut: Die Instanz
 * entsteht einmal pro Vim-Einstellung, spätere Änderungen von außen werden als
 * Transaktion eingespielt.
 */
export function MarkdownEditor({
  wert,
  beiAenderung,
  vimModus,
  beiSpeichern,
}: MarkdownEditorProps) {
  const huelle = useRef<HTMLDivElement | null>(null)
  const view = useRef<EditorView | null>(null)
  // Callbacks über Refs, damit der Editor nicht bei jedem Render neu entsteht.
  const aenderungRef = useRef(beiAenderung)
  const speichernRef = useRef(beiSpeichern)
  useEffect(() => {
    aenderungRef.current = beiAenderung
    speichernRef.current = beiSpeichern
  })

  useEffect(() => {
    const element = huelle.current
    if (element === null) return

    const dracula = EditorView.theme(
      {
        '&': { backgroundColor: 'transparent', color: '#f8f8f2', fontSize: '14px' },
        '.cm-content': { fontFamily: 'Cascadia Code, Consolas, ui-monospace, monospace' },
        '.cm-gutters': {
          backgroundColor: 'transparent',
          color: '#6272a4',
          border: 'none',
        },
        '.cm-activeLine': { backgroundColor: '#44475a44' },
        '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#bd93f9' },
        '.cm-cursor': { borderLeftColor: '#ff79c6', borderLeftWidth: '2px' },
        '.cm-selectionBackground, ::selection': { backgroundColor: '#44475a' },
        '.cm-fat-cursor': { backgroundColor: '#ff79c6aa' },
      },
      { dark: true },
    )

    const erweiterungen: Extension[] = [
      // Vim muss vor den übrigen Tastenkürzeln stehen, sonst gewinnen deren
      // Bindungen gegen die Vim-Befehle.
      ...(vimModus ? [vim()] : []),
      lineNumbers(),
      history(),
      markdown(),
      dracula,
      EditorView.lineWrapping,
      placeholder('Beschreibung als Markdown …'),
      keymap.of([
        {
          key: 'Mod-s',
          run: () => {
            speichernRef.current()
            // `true` = Ereignis verbraucht, damit der Browser nichts speichert.
            return true
          },
        },
        ...defaultKeymap,
        ...historyKeymap,
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) aenderungRef.current(update.state.doc.toString())
      }),
    ]

    const instanz = new EditorView({
      state: EditorState.create({ doc: wert, extensions: erweiterungen }),
      parent: element,
    })
    view.current = instanz

    return () => {
      instanz.destroy()
      view.current = null
    }
    // `wert` bewusst nicht in den Abhängigkeiten: der Anfangswert zählt, spätere
    // Änderungen kommen über den Effekt darunter.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [vimModus])

  // Wechselt das Ticket oder wird die Datei extern neu geladen, den Inhalt
  // ersetzen – aber nur, wenn er sich tatsächlich unterscheidet.
  useEffect(() => {
    const instanz = view.current
    if (instanz === null) return
    const aktuell = instanz.state.doc.toString()
    if (aktuell === wert) return
    instanz.dispatch({
      changes: { from: 0, to: aktuell.length, insert: wert },
    })
  }, [wert])

  return <div ref={huelle} className="min-h-64 overflow-auto bg-hintergrund p-2" />
}
