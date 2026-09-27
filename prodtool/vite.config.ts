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
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5174',
        changeOrigin: true,
      },
    },
  },
})
