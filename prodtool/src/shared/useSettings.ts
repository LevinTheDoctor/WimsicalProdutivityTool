import { useCallback, useEffect, useState } from 'react'
import type { Settings, SettingsAenderung } from '../../shared/types.ts'
import { api } from './api.ts'
import { useStream } from './useStream.ts'

/** Vorgabe, solange nichts geladen ist oder das Backend nicht antwortet. */
const VORGABE: Settings = { sounds: true, kuhSachen: [] }

/**
 * Lädt `data/settings.md` und hält es über den Live-Sync aktuell.
 *
 * Damit wirkt sich eine in Neovim geänderte Playlist-URL sofort aus – der
 * `settings`-Kanal des Streams lag seit Phase 0 ungenutzt bereit.
 */
export interface SettingsZugriff {
  settings: Settings
  /** Schreibt in `data/settings.md` zurück; der Live-Sync zieht danach nach. */
  speichern: (aenderung: SettingsAenderung) => Promise<void>
}

export function useSettings(): SettingsZugriff {
  const [settings, setSettings] = useState<Settings>(VORGABE)

  const laden = useCallback(async () => {
    try {
      setSettings(await api.settings())
    } catch {
      // Ohne Backend bleibt es bei den Vorgaben; das Tool soll benutzbar bleiben.
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void laden()
  }, [laden])

  useStream('settings', () => void laden())

  const speichern = useCallback(async (aenderung: SettingsAenderung) => {
    // Kein optimistisches Vorwegnehmen: Der Server liefert die fertigen
    // Einstellungen zurück, und die Runde über 127.0.0.1 ist ohnehin kaum
    // messbar. Eine Teiländerung kann `null` zum Löschen enthalten – die
    // ließe sich gar nicht sinnvoll in den Zustand mischen.
    setSettings(await api.settingsAendern(aenderung))
  }, [])

  return { settings, speichern }
}
