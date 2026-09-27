import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Vite-Konfiguration.
 *
 * Das Frontend läuft auf 5173, das Hono-Backend auf 5174. Damit der Browser
 * keine CORS-Regeln umgehen muss, leitet Vite alle Anfragen an `/api` per Proxy
 * an das Backend weiter – im Frontend genügt deshalb überall der relative Pfad.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Strikt an die Loopback-Adresse binden: das Tool ist nie im Netz erreichbar.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    watch: {
      // `data/` liegt innerhalb der Projektwurzel, also würde Vite jede
      // gespeicherte Markdown-Datei als Änderung am Projekt werten und die
      // Seite komplett neu laden – mitten im Tippen und bei jedem Speichern
      // aus Neovim. Für Datenänderungen ist ausschließlich der eigene
      // SSE-Live-Sync zuständig.
      //
      // Wichtig: Diese Liste **ersetzt** Vites Vorgaben. `node_modules` und
      // `.git` müssen deshalb mit aufgeführt werden – sonst beobachtet der
      // Watcher zehntausende Dateien mit, was ihn ausbremst und dazu führen
      // kann, dass neue Quelldateien nicht mehr erkannt werden.
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/data/**'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5174',
        changeOrigin: true,
      },
    },
  },
})
