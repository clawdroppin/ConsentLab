# 07 — QA and Regression Matrix

How every change in `06` is proven. The rule from `AGENTS.md` stands: if
`npm run build` or `npm run verify` breaks, the change is wrong. Green verify
is necessary, never sufficient — content and behavior checks below are part of
the gate, not optional extras. Baseline (task #1, 2026-12-21): `npm run verify`
green — 31 lessons, 100 quizzes, 38 drills, 250 flashcards, 83 exercises;
Lab 14 solution 8/8, starter 0/8 with the expected failure modes.

## 1. Gates (run before every commit)

| Gate | Command / procedure | Proves |
|---|---|---|
| G0 Build | `npm run build` (`tsc --noEmit` + `vite build` + `scripts/check-dist-relative-paths.mjs`) | Typecheck + bundle; chunk warning state; `dist/index.html` asset paths all `./`-relative (P6-03, also `npm run check:dist` in both CI workflows) |
| G1 Contract | `npm run verify` (`verify-all-lessons.mjs` + `verify-lab14.mjs`) | Grammar, one `* ` option per quiz, explanations, starters fail, solutions pass, curriculum↔disk both directions |
| G2 Manual app pass | `npm run dev` → open a touched lesson, run its exercise; toggle sandbox region buttons; watch Audit Log | Grading, region behaviour, scan honesty |
| G3 Desktop smoke | `npm run desktop` (or `npm run dist:win` before release) | Electron loads `dist/`; portable `ConsentLab-data` persistence |

Phase-specific gates: Phase 2 adds G4 (source-evidence check per `03` row);
Phase 3 adds G5 (negative scan tests, §3); Phase 4 adds G6 (viewport/keyboard
matrix, §4); Phase 5 adds G7 (bundle measurement + `file://` test, §5);
Phase 6 adds G8 (deliberate-break fixtures, §6); Phase 7 adds the tag/CI gate.

## 2. Content regression matrix (Phases 1–2)

| Area | Automated | Manual / evidence |
|---|---|---|
| Lesson grammar | G1 (one `* `, `? `, starter/solution) | P2-12: objectives render per track; BOM fixture (P3-05) |
| Law accuracy | G1 only (structure) | G4: every changed claim cites a `03` §2 row with a dated verdict; grep sweep for removed phrasings (sale=monetary, "safe to log", "survive ITP", 2026 amendment as law) = zero hits |
| Retention model | G1 | Grep "2 years"/"12 months" — only in the three labelled senses of `04` §2.3 |
| TCF / GPP | G1 + Lab 8/9 verifiers | Run Lab 8 (Purpose 1 without vendor consent now blocked) and Lab 9 (GPP-shaped payload); `1YNN` result identical in Lab 9 and Project 5 |
| Japan | G1 + Lab 14 | Run Lab 14 (GA = notice trap intact); Project 5 Japan cases pass; sandbox JP region shows notice-first, GPC inert |
| Category vocabulary | G1 | Grep eng lessons + review f2 — one vocabulary only |
| Review bank | G1 | Changed cards (f2, f14, f19, f20, f27, f30, f31, f33, f34, f43, f45; q17, q18) re-read against `03` verdicts |
| Sequencing | G1 both-directions check | P2-01: break the key in a scratch checkout — verify must fail (proves the check fires) |

## 3. Engine / store negative tests (Phase 3)

These are the tests that make "honest feedback" falsifiable. Each must fail
when the named regression is introduced and pass on the fixed code.

| # | Input / mutation | Expected | Task |
|---|---|---|---|
| N1 | EU, marketing tracker, no consent | Snapshot BLOCKED; scan `ok: true` | P3-01 |
| N2 | EU, marketing tracker, active consent | Snapshot FIRED; scan `ok: true` (inverse check must not false-fail) | P3-01 |
| N3 | EU, marketing tracker, active consent, but gate forced to BLOCK | Snapshot BLOCKED; scan **fails** (fail-closed regression visible) | P3-01 |
| N4 | US, GPC on, marketing tracker | Snapshot BLOCKED; scan `ok: true` | P3-01 |
| N5 | US, GPC on, marketing tracker forced to FIRE | Snapshot FIRED; scan **fails** (US check is snapshot-derived, not unconditional) | P3-01 |
| N6 | JP, external-send tracker, no notice published | Scan **fails** from snapshot evidence | P3-01 |
| N7 | JP, Art. 31 matching tracker, no consent | BLOCKED; with consent, FIRED (trap preserved) | P3-01, P3-03 |
| N8 | Direct `trackerStatus` call with a stale receipt (policyVersion advanced) | BLOCKED in EU — staleness enforced at the boundary | P3-02 |
| N9 | Lab 14 shipped solution deliberately broken in a scratch checkout | `npm run verify` **fails** (no duplicated-copy escape) | P3-03 |
| N10 | BOM-prefixed lesson fixture | Parses to real ID/title; parser-agreement over all 31 lessons | P3-05 |
| N11 | Reload after bumping policyVersion | Stale receipt still invalid; sandbox levers restored | P3-04 |
| N12 | `resetProgress` | Consent, policyVersion, region, GPC, JP levers all reset | P3-04 |

Invariants that must never change (spot-check in every Phase 3 commit):
`trackerStatus` gate order (essential → JP → GPC+marketing → consent → EU
BLOCKED/US FIRED); `activeConsent` for gating and scan; `dangerouslySetInnerHTML`
injection; `saveConsent` payload honoring; LS key `consentlab.progress.v1`;
`base: './'`.

## 4. UX / accessibility / mobile matrix (Phase 4)

Viewports: **320px** (small phone), **375×568px** (short phone), **1024px**
(`lg`, dead-end range start), **1280px** (`xl`), **1440px** (desktop).

| Check | Viewport | Pass condition | Task |
|---|---|---|---|
| Right-pane reopen after close | 1024, 1280, 1440 | Visible reopen control at every width; no reload needed | P4-01 |
| Sandbox usable height | 375×568 | Sandbox scroll area ≥160px; DevTools does not crush it | P4-01 |
| Banner stays in pane | 375×568, 1024 | Below `lg`, banner does not cover the whole viewport | P4-05 |
| ReviewView tabs | 320 | All four mode tabs reachable (wrap) | P4-03 |
| Keyboard-only: open/close Sidebar, Coach, prefs modal | any | Escape closes; focus enters on open, returns on close; Tab trapped | P4-02 |
| Keyboard-only: tabs | any | Arrow keys move between tabs; `aria-selected` follows | P4-03 |
| Screen-reader outline | any | One `<h1>` per view; lesson headings in outline; tabs/toggles labelled | P4-03 |
| `aria-live` announcements | any | Exercise result, audit entry, exam timer change announced | P4-02 |
| Focus visibility | any | Visible `:focus-visible` ring on Tab through chrome | P4-04 |
| Contrast / targets | any | Text ≥4.5:1 (recomputed from hex); targets ≥24px, primary 44px; inputs ≥16px, no iOS zoom | P4-04 |
| FAB overlap | 1280, pane closed | Coach FAB and "Open sandbox" do not overlap | P4-05 |
| DevTools table | 320 | Horizontal scroll instead of squeeze/overflow | P4-05 |
| Reduced motion | any (OS setting) | No non-essential animation under `prefers-reduced-motion` | P4-04 |

Unverified-in-browser hypotheses from audit #4 to confirm during this phase
(not assumed): DevTools table overflow, LessonPane Next-button overflow,
whether banner persistence after consent is intended (decide and document —
unconditional render stays for the Lab 2 exercise), ExamRunner empty-pool
reachability.

## 5. Performance / bundle matrix (Phase 5)

| Check | Pass condition |
|---|---|
| Keystroke render cost | Typing in one editor does not re-render Sidebar/Home/Sandbox/DevTools — render evidence recorded (P5-01) |
| Bundle measured | `npm run build` chunk sizes recorded before and after; `chunkSizeWarningLimit` comment matches measurement (P5-02) |
| Offline `file://` | `dist/index.html` opened from `file://` navigates lessons/labs with no 404s — required if lazy loading adopted (P5-02) |
| Pages subpath | Preview served under a subpath; assets load relative to `base: './'` — enforced for the built HTML by P6-03 (`npm run check:dist`) |
| Desktop | `npm run desktop` smoke passes; portable data folder persists progress |

## 6. Tooling regression fixtures (Phase 6)

Deliberate-break tests, run in a scratch checkout (never the shared install):

| Fixture | Expected |
|---|---|
| Starter with a syntax error (instead of `throw new Error("TODO …")`) | `npm run verify` fails (P6-01) |
| Lesson missing `@@objectives` | `npm run verify` fails (P2-12) |
| Fail-closed `trackerStatus` regression | Scan negative test N3 fails (P3-01/P6-02) |
| Lab 14 drift between app and verifier (if diff-guard fallback) | CI check fails (P6-02) |
| Built `dist/index.html` with absolute `/assets/` (or `/src/`) paths, absolute URLs, or a missing referenced file | `npm run check:dist` fails (also fails `npm run build`, which runs the check) |

## 7. Release gate (Phase 7)

`npm run build` + `npm run verify` + G8 fixtures green → `git tag vX.Y.Z &&
git push origin vX.Y.Z` → `release.yml` green (Windows Setup + Portable;
Linux AppImage/deb/tar.gz) → Pages deploy green → manual install of the
portable exe with `ConsentLab-data` persistence confirmed. AppImage is not
built on Windows (symlink/EPERM) — CI or WSL only, per `AGENTS.md`.
Do not push or deploy anything outside this gate.

## 8. Open / unverified (tracked, not hidden)

- Privacy Sandbox API status (Topics / Protected Audience / Attribution
  Reporting) for Dec 2026 — unverified, G1.
- APPI 2026 amendment enactment/entry into force — unverified, G1.
- EU–UK adequacy extension duration; EDPB/CNIL reject-parity detail; CPPA
  GPC wording; live GVL names; GPP 1.1 sections — unverified, G1.
- `web/` and `audit/` track legal accuracy — not researched by #5.
- `dist/index.html` asset rewriting — confirmed and enforced by P6-03: `scripts/check-dist-relative-paths.mjs` asserts every `src`/`href`/`srcset` in the built entry point is `./`-relative and resolves to a file under `dist/`, and that `vite.config.ts` keeps `base: './'`. It runs inside `npm run build` and as an explicit step in `deploy.yml` and `release.yml`.
- Runtime timings (LCP/INP), axe results, contrast measurements — none existed
  at audit time; Phases 4–5 produce them.
- Whether the sandbox banner persisting after a consent decision is intended
  re-prompt behaviour — decide in P4-05 and document the decision.
