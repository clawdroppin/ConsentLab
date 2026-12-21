# AGENTS.md — guide for AI agents working on ConsentLab

You are modifying a **teaching platform**, not a production CMP. The product *is* the correctness
of its content and the honesty of its feedback. Read this whole file before editing anything.

## Commands

```bash
npm run dev        # vite dev server, http://localhost:5173
npm run build      # tsc --noEmit + vite build  (must stay green)
npm run verify     # grade all lesson solutions/starters + Lab 14 engine (must pass)
npm run desktop    # build + launch the Electron shell
npm run dist:win   # NSIS installer + portable exe into release/
```

`npm run verify` is the contract. It re-parses every lesson markdown file, executes every
exercise's reference solution against its tests, asserts every starter FAILS, and checks the
curriculum ↔ disk ↔ quiz-grammar invariants. If your change breaks it, your change is wrong.

## Repository map

```
src/
  content/
    lessons/<track>/*.md   curriculum source (tracks = folders: web law eng adtech audit japan)
    labs.tsx               14 labs: verify/starter/solution/hint per lab, LABS registry
    projects.tsx           5 capstones
    curriculum.ts          STAGES spine (display order); item keys drive progress
    lessonIndex.ts         glob ingestion + TRACK_META + review bridges
    review.tsx             curated flashcard/quiz bank (f1..f68, q1..q60)
  engine.ts                consent decision core (regimes, GPC, scan, snapshots)
  store.tsx                single state machine + localStorage persistence
  components/              Sidebar, CodeEditor, LessonRunner, LessonPane, Sandbox, DevTools, …
electron/main.cjs          Windows shell (portable data folder logic)
scripts/verify-*.mjs       standalone graders (used by npm run verify + CI)
```

## Lesson markdown grammar (parsed by `src/content/lessonFormat.ts`)

Files live in `src/content/lessons/<track>/`, **UTF-8 without BOM**, first line starts with `@@l`.
A BOM breaks the `@@lesson` parse — never introduce one (PowerShell `Set-Content` adds one;
always use file-writing tools, not `Get-Content`/`Set-Content` pipes).

Markers (one per line, at column 0):

| Marker | Meaning |
|---|---|
| `@@lesson <id> <Title>` | id is immutable (progress keys!). Folder = track/stage. |
| `@@concepts a, b, c` | chips shown under the title |
| `@@objectives` | then: `- ` bullet lines, rendered as "Learning objectives" under the title (header block, before the first `@@text`) |
| `@@text` | free markdown until the next marker |
| `@@quiz` | then: question lines, options as `* correct` / `- wrong`, explanation as `? …` |
| `@@drill` | then: prompt lines, answers as `= …`, explanation `? …` |
| `@@flashcards` | then `term :: definition` lines |
| `@@exercise <Title>` | then description lines + sub-blocks `@@starter`, `@@tests`, `@@hint`, `@@solution` |

Hard rules (enforced by `scripts/verify-all-lessons.mjs`):

- **Every lesson needs an `@@objectives` block** (at least two `- ` objectives, placed after
  `@@concepts` and before the first `@@text`), derived from what the lesson teaches and assesses.
  `scripts/verify-all-lessons.mjs` fails on a missing or too-thin block.
- Fast-moving lessons (standards, vendor APIs, enforcement guidance — the `FAST_MOVING` list in
  `scripts/verify-all-lessons.mjs`, e.g. all `japan*`, `adtech*`, `eng3`/`eng5`/`eng6`) must end
  with a `@@text` **"## Sources & check date"** footer naming the sources and the check date
  (`2026-12-21`); verify fails without it.
- **Exactly one `* ` option per quiz.** The UI shuffles options; an all-correct quiz is a bug
  that has shipped before. Wrong options use `- `.
- Every quiz needs a `? ` explanation; every drill needs `= ` answers + `? `.
- Every exercise needs starter/tests/hint/solution. The **starter must throw or fail**
  (ship `throw new Error("TODO …")`); the **solution must pass all tests**.
- Exercises run with `check(actual, expected, label)` available; tests use `===`-style deep
  compare via JSON — keep expectations JSON-serializable.
- A non-sub marker while an exercise is open flushes the exercise (the parser handles it;
  don't fight it).

## Engine invariants (`src/engine.ts`)

- `trackerStatus(t, region, gpc, consent, adMatching, policyVersion = POLICY_VERSION_START)` gate order: essential → always FIRED;
  JP branch (notice-first; GPC inert; Art. 31 matching → consent); GPC+marketing → BLOCKED;
  consent categories; else regime default (EU BLOCKED / US FIRED). Staleness is enforced
  **inside** `trackerStatus` via `activeConsent` — a stale receipt is treated as no consent
  even on a direct call; omitting `policyVersion` enforces the starting-policy floor, never disables the check.
- `activeConsent(consent, policyVersion)` — receipts below the current policy version are
  **invalid**: gating and the scan must both use `activeConsent`, never the raw record.
  Receipts enter the store only via `decide()` (version/audit stamped); there is no `setConsentDirect`.
- `complianceScan` derives its EU check from the actual `snapshotNetwork` output. Do not
  reintroduce tautological `|| true` checks — the audit log is teaching tooling; a lying check
  is a content bug.
- The sandbox banner is learner HTML injected via `dangerouslySetInnerHTML` **on purpose**
  (that's the lesson). Its buttons call `window.ConsentLab.saveConsent/rejectAll/closeBanner`;
  `saveConsent` HONORS per-category payloads. Keep both true.

## UI invariants

- Progress is keyed by item keys (`lesson:<id>`, `lab:<n>`, `project:<n>`); renaming ids or
  keys silently wipes user progress.
- `localStorage` key `consentlab.progress.v1` — do not rename.
- Quiz options are shuffled at render; "Load reference solution" in labs is gated behind the
  lab being `done`.
- The app chunk intentionally carries all curriculum (eager imports) so offline works;
  `chunkSizeWarningLimit: 750` in `vite.config.ts` is tuned to it (CRLF lesson markdown on
  Windows measures ~10kB larger than the LF checkout CI builds) — update the comment if
  you change content volume.
- `base: './'` in vite.config is required: Electron loads `dist/index.html` from `file://`
  and GitHub Pages serves under a subpath. Don't make it absolute.

## Desktop packaging (Windows + Linux)

- `electron/main.cjs` loads `dist/index.html`; portable mode = `PORTABLE_EXECUTABLE_DIR`
  (Windows portable target), `APPIMAGE` (Linux AppImage, when its folder is writable), or an
  existing `ConsentLab-data` folder next to the exe → `userData` is redirected there, so
  localStorage progress lives in the folder.
- Build config lives in `package.json` → `"build"` (Windows: NSIS oneClick=false per-user +
  portable; Linux: AppImage + deb + tar.gz). `npm run dist:win` / `npm run dist:linux`.
- Icon: `build/icon.png` (≥512px). electron-builder converts it to ICO for Windows and uses
  it directly for Linux. Regenerate with `powershell scripts/make-icon.ps1`.
- After `npm i`, if `node_modules/electron/dist/electron.exe` is missing (some npm configs
  block install scripts), run `node node_modules/electron/install.js`.
- **AppImage cannot be built on Windows** (electron-builder needs symlinks; fails with EPERM
  unless Developer Mode is on). Build Linux artifacts via CI (`release.yml` on a `v*` tag) or
  WSL. deb/tar.gz do build on Windows.
- Keep root-level `"desktopName": "consentlab"` + `linux.syncDesktopName: true` in sync —
  they align Electron's WM_CLASS with the installed `.desktop` entry (GNOME/KDE taskbar
  grouping). Removing `desktopName` brings back the builder warning.

## Verification workflow (do this before every commit)

1. `npm run build` — typecheck + bundle.
2. `npm run verify` — content contract.
3. In the app: open a lesson you touched, run its exercise, confirm grading; toggle the
   sandbox region buttons; watch the Audit Log. (Dev server + any browser is fine.)

## Known traps (already paid for, don't repeat)

- All-correct quizzes (17 shipped once) — one `*` per quiz, always.
- PowerShell `Get-Content`/`Set-Content` corrupts UTF-8 (CJK in JP lessons) — use file tools.
- Japanese content: 相互相互-style duplications and wrong article refs slipped through once;
  diff JP text against the PPC guidance lines you cite.
- `lessonFormat` flushes open exercises on non-sub markers — a `@@solution`-followed summary
  renders *after* the exercise by design.
- Lab 14's trap: GA under 外部送信規律 is **notice**, not consent. `decideJP` returning
  consent for plain external sends fails the lab.

## Releasing

- Preferred: `git tag vX.Y.Z && git push origin vX.Y.Z` — `.github/workflows/release.yml`
  builds Windows (Setup + Portable exes) and Linux (AppImage/deb/tar.gz) on GitHub runners
  and attaches everything to the release.
- Manual fallback: `npm run dist:win` and/or `npm run dist:linux`, then
  `gh release create vX.Y.Z release/*.exe release/*.AppImage release/*.deb release/*.tar.gz`.
- GitHub Pages deploys automatically from `main` via `.github/workflows/deploy.yml`
  (runs `npm run verify` + build, publishes `dist/`).
