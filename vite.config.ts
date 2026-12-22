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
    // Bundle strategy, decided P5-02 (measured 2026-12-22, Windows/CRLF):
    // the index chunk (845.59 kB / 264.25 kB gzip, up from 843.28 / 263.43
    // before) intentionally carries ALL curriculum content (31 lessons as
    // ?raw imports, labs, projects, review bank) — eager, see the rationale
    // in src/content/lessonIndex.ts. CodeMirror is the one lazy lever: it is
    // dynamically imported by CodeEditor only when an editor first mounts,
    // so its 516.57 kB / 173.84 kB gzip chunk is no longer modulepreload-ed
    // on initial load. Initial JS is therefore 1,015.53 kB / 318.00 kB gzip
    // (was 1,517.41 / 487.62 — down 501.88 kB / 169.62 kB gzip, -33%).
    // Vendor families are split below; this limit just silences the
    // informational warning for the content chunk. 860 sits just above the
    // measured 845.59 kB index chunk (CRLF builds measure ~10 kB larger
    // than the LF checkout CI builds); re-measure and raise it only when
    // the index chunk genuinely grows past it.
    chunkSizeWarningLimit: 860,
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
