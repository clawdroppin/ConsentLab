import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative base so the built SPA works from file:// (Electron desktop app)
  // AND from a GitHub Pages subpath (https://<user>.github.io/ConsentLab/).
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: false,
    // Don't let the dev watcher crash (EBUSY) on locked exes inside
    // release/ after `npm run dist:win` (patterns merge with Vite defaults).
    watch: { ignored: ['**/release/**', '**/dist/**'] },
  },
  build: {
    // The app chunk (~759kB, measured 2026-12-21 Windows/CRLF build)
    // intentionally carries ALL curriculum content
    // (31 lessons as ?raw imports, labs, projects, review bank) — eager so
    // progress denominators resolve at load and the app works offline.
    // Vendor families are split below; this limit just silences the
    // informational warning for the content chunk (760: the bundle
    // measures ~10kB larger with CRLF line endings in the raw-imported
    // lesson markdown — e.g. local Windows builds vs the LF checkout in CI).
    chunkSizeWarningLimit: 760,
    rollupOptions: {
      output: {
        // Split the heavy vendor families out of the app chunk so the initial
        // load is parallel, cacheable, and free of the 500kB-per-chunk warning.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('@codemirror') || id.includes('@lezer') || id.includes('codemirror')) return 'codemirror'
          if (id.includes('lucide')) return 'icons'
          if (id.includes('scheduler') || /node_modules[\\/](react|react-dom)[\\/]/.test(id)) return 'react-vendor'
          return 'vendor'
        },
      },
    },
  },
})
