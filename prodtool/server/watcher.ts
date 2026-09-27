import path from 'node:path'
import chokidar, { type FSWatcher } from 'chokidar'
import type { StreamBereich, StreamEvent } from '../shared/types.ts'
import { DATA_DIR, EVENTS_DIR, LINKS_DIR, TICKETS_DIR } from './paths.ts'

/**
 * Live-Sync: beobachtet `data/` und meldet Änderungen an alle offenen
 * SSE-Verbindungen. Damit sieht das Tool sofort, was in Neovim gespeichert wird.
 */

/** Funktion, die eine Nachricht an genau einen verbundenen Client schickt. */
type Empfaenger = (event: StreamEvent) => void

// Set statt Array: An- und Abmelden ist O(1), und jeder Empfänger ist eindeutig.
const empfaenger = new Set<Empfaenger>()

/** Meldet einen SSE-Client an; die Rückgabe meldet ihn wieder ab. */
export function anmelden(senden: Empfaenger): () => void {
  empfaenger.add(senden)
  return () => empfaenger.delete(senden)
}

/** Ordnet einen geänderten Pfad dem betroffenen Datenbereich zu. */
function bereichFuer(pfad: string): StreamBereich | null {
  const verzeichnis = path.dirname(path.resolve(pfad))
  if (verzeichnis === TICKETS_DIR) return 'tickets'
  if (verzeichnis === EVENTS_DIR) return 'events'
  if (verzeichnis === LINKS_DIR) return 'links'
  if (verzeichnis === DATA_DIR && path.basename(pfad) === 'settings.md') return 'settings'
  return null
}

/** Schickt ein Ereignis an alle angemeldeten Clients. */
function verteilen(bereich: StreamBereich): void {
  const event: StreamEvent = { bereich, zeit: Date.now() }
  for (const senden of empfaenger) {
    try {
      senden(event)
    } catch (fehler) {
      // Ein abgebrochener Client darf die übrigen nicht mitreißen.
      console.warn('[watcher] Senden fehlgeschlagen:', fehler)
    }
  }
}

/** Startet die Beobachtung von `data/`. Gibt den Watcher zum Aufräumen zurück. */
export function starteWatcher(): FSWatcher {
  const watcher = chokidar.watch(DATA_DIR, {
    // Beim Start nicht für jede vorhandene Datei feuern.
    ignoreInitial: true,
    // Editoren schreiben beim Speichern oft mehrfach; erst warten, bis die
    // Datei stabil ist. Ohne das käme pro Speichervorgang ein Schwall Events.
    awaitWriteFinish: { stabilityThreshold: 120, pollInterval: 40 },
    // Nur die Datenebene, keine versteckten Dateien wie `.swp` aus Vim.
    ignored: (pfad) => path.basename(pfad).startsWith('.'),
  })

  for (const ereignis of ['add', 'change', 'unlink'] as const) {
    watcher.on(ereignis, (pfad: string) => {
      const bereich = bereichFuer(pfad)
      if (bereich !== null) verteilen(bereich)
    })
  }

  watcher.on('error', (fehler) => console.error('[watcher]', fehler))
  return watcher
}
