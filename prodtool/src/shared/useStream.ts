import { useEffect, useRef } from 'react'
import type { StreamBereich, StreamEvent } from '../../shared/types.ts'

/**
 * Live-Sync im Frontend: lauscht auf `/api/stream` und ruft `beiAenderung` auf,
 * sobald sich der gewünschte Datenbereich geändert hat.
 *
 * `EventSource` verbindet sich nach einem Abbruch von selbst neu – deshalb
 * braucht es hier keine eigene Reconnect-Logik, nur sauberes Aufräumen.
 */
export function useStream(bereich: StreamBereich, beiAenderung: () => void): void {
  // Die Callback-Referenz in einem Ref halten: so muss der Effekt unten nicht
  // bei jedem Render neu verbinden, nur weil der Elternteil eine neue Funktion
  // erzeugt hat. Das Nachziehen passiert im Effekt, nicht während des Renders –
  // Refs dürfen beim Rendern nicht beschrieben werden.
  const callbackRef = useRef(beiAenderung)
  useEffect(() => {
    callbackRef.current = beiAenderung
  })

  useEffect(() => {
    const quelle = new EventSource('/api/stream')

    const behandeln = (nachricht: MessageEvent<string>) => {
      try {
        const event = JSON.parse(nachricht.data) as StreamEvent
        if (event.bereich === bereich) callbackRef.current()
      } catch {
        // Unlesbare Nachricht stillschweigend verwerfen – kein Grund zum Absturz.
      }
    }

    quelle.addEventListener('aenderung', behandeln)
    // Cleanup schließt die Verbindung; ohne das bliebe sie bei HMR offen liegen.
    return () => {
      quelle.removeEventListener('aenderung', behandeln)
      quelle.close()
    }
  }, [bereich])
}
