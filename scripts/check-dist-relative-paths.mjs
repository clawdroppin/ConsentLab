// P6-03: built dist/index.html must reference every asset with a
// `./`-relative path, never an absolute `/...` or `https://...` URL.
// `base: './'` in vite.config.ts is what makes that happen; an absolute
// path breaks file:// (Electron desktop app) and any subpath deployment
// (GitHub Pages under /ConsentLab/). This check turns that assumption
// into a gate: it runs inside `npm run build` and as its own CI step in
// both workflows, so a base regression fails the build, not a user.
//
// Usage: node scripts/check-dist-relative-paths.mjs [path/to/index.html]
// Default: dist/index.html (relative to the repo root). Passing an
// explicit path lets a scratch/negative test point the check at a
// deliberately broken copy without touching the real build output.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const htmlPath = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : join(root, 'dist', 'index.html')
const failures = []
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failures.push(label) }

check(existsSync(htmlPath), `built index exists (${relative(root, htmlPath)})`)
if (!failures.length) {
  const html = readFileSync(htmlPath, 'utf8')
  const distDir = dirname(htmlPath)

  // Every src/href/srcset in the built entry point. srcset entries are
  // comma-separated "<url> <descriptor>" pairs; keep the URL of each.
  const refs = []
  for (const m of html.matchAll(/\b(src|href|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const [, attr, dq, sq] = m
    const raw = dq ?? sq ?? ''
    if (attr.toLowerCase() === 'srcset') {
      for (const entry of raw.split(',')) refs.push({ attr, value: entry.trim().split(/\s+/)[0] })
    } else if (raw) {
      refs.push({ attr, value: raw })
    }
  }

  check(refs.length > 0, `index references at least one asset (found ${refs.length})`)

  const localRefs = []
  for (const { attr, value } of refs) {
    // Fragments and data: URIs are not asset paths; everything else must
    // be `./`-relative. A leading `/` (incl. protocol-relative `//`), a
    // URL scheme, or a bare/`../` path all break file:// or subpaths.
    if (value.startsWith('#') || /^data:/i.test(value)) continue
    localRefs.push({ attr, value })
    if (value.startsWith('/')) {
      check(false, `${attr}="${value}" is root-absolute; use a ./-relative path`)
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
      check(false, `${attr}="${value}" is an absolute URL; use a ./-relative path`)
    } else if (!value.startsWith('./')) {
      check(false, `${attr}="${value}" is not ./-relative; use a ./-relative path`)
    }
  }

  for (const { attr, value } of localRefs.filter((r) => r.value.startsWith('./'))) {
    const file = resolve(distDir, value.split(/[?#]/)[0])
    const inside = !relative(distDir, file).startsWith(`..${sep}`) && relative(distDir, file) !== '..'
    check(inside && existsSync(file) && statSync(file).isFile(),
      `${attr}="${value}" resolves to an existing file under ${relative(root, distDir)}`)
  }
}

// Root-cause guard: the check above proves the output; this proves the
// config that produces it, so `npm run check:dist` fails loudly if
// someone flips base back to '/' even before a stale dist is rebuilt.
const configPath = join(root, 'vite.config.ts')
check(existsSync(configPath) && /base:\s*['"]\.\/['"]/.test(readFileSync(configPath, 'utf8')),
  "vite.config.ts sets base: './'")

if (failures.length) { console.error(`\n${failures.length} relative-path check(s) failed`); process.exit(1) }
console.log('\ndist/index.html asset paths are all ./-relative (file:// and subpath safe).')
