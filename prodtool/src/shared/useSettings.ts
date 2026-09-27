import { useCallback, useEffect, useState } from 'react'
import type { Settings } from '../../shared/types.ts'
import { api } from './api.ts'
import { useStream } from './useStream.ts'

/** Vorgabe, solange nichts geladen ist oder das Backend nicht antwortet. */
const VORGABE: Settings = { sounds: true }

/**
 * Lädt `data/settings.md` und hält es über den Live-Sync aktuell.
 *
 * Damit wirkt sich eine in Neovim geänderte Playlist-URL sofort aus – der
 * `settings`-Kanal des Streams lag seit Phase 0 ungenutzt bereit.
 */
export function useSettings(): Settings {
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

  return settings
}
