# 01 — Current-State Audit

Evidence base: baseline task #1 (executed), curriculum audit #2, engine/store audit #3,
UX audit #4, research audit #5 — all read-only except #1. No source was changed by any
audit. Dates: 2026-12-21. Line references are to the audited tree.

## 1. Baseline — what was actually executed

Task #1 ran the project commands; every step exited 0 in ~5.1 s. Key outputs:

- `npm run verify`: **31 lessons | 100 quizzes | 38 drills | 250 flashcards | 83 exercises
  — ALL CHECKS PASSED.**
- Lab 14: solution **8/8 passing** (ALL PASS, as expected); starter **0/8** with the
  expected failures (notice/consent/allow modes returned `block`; domestic Art. 31
  matching must be consent).

Implication: the structural contract in `AGENTS.md` is green today. The defects below are
*content, semantics, and robustness* defects that the current contract does not catch —
not build breakage. Do not break this baseline while fixing them.

Honest limits: tasks #3 and #4 could not run any command (machine had no sandbox to seal
commands in) and #5's web search was unavailable (provider back-off, 5 attempts, not
retried). Their verdicts are static source reading (+ targeted greps) and, for #5,
three usable fetches. Everything runtime-dependent is therefore flagged *hypothesis* in
`07` until a task executes it.

## 2. Architecture (as audited)

```
src/content/lessons/<track>/*.md   31 lessons, @@-marker grammar (web, law, eng, adtech, audit, japan)
src/content/lessonFormat.ts        lesson parser (CRLF-normalized; no BOM stripping — see §4)
src/content/lessonIndex.ts         eager ?raw glob of all lessons; TRACK_META
src/content/curriculum.ts          STAGES spine; item keys drive progress and prev/next
src/content/labs.tsx               14 labs: starter / verify / hint / solution
src/content/projects.tsx           5 capstones
src/content/review.tsx             curated bank f1–f68, q1–q60
src/engine.ts                      trackerStatus, activeConsent, snapshotNetwork, complianceScan
src/store.tsx                      single state machine; Persisted = progress/drafts/stats only
src/components/                    App, Sidebar, LessonRunner, LessonPane, Sandbox, DevTools, … (11 files)
electron/main.cjs                  desktop shell; portable userData redirect
scripts/verify-all-lessons.mjs     re-parses lessons, grades solutions/starters, checks invariants
scripts/verify-lab14.mjs           grades Lab 14 — via a duplicated copy (see §4, #3 F2)
vite.config.ts                     base './', chunkSizeWarningLimit 750, manualChunks (vendor only)
package.json                       version 1.0.0; desktopName "consentlab"
```

Curriculum spine: 7 stages, 50 items (README). Stage 2's outcome names "EU, US, UK,
China" and Stage 7's outcome promises "four legal regimes" — Japan (Stage 6) is taught
but not assessed in the capstones (see `02` §4).

## 3. Invariant verdicts

### 3.1 Engine / store (#3)

| Invariant | Verdict | Evidence |
|---|---|---|
| `trackerStatus` gate order | **HOLDS** | `src/engine.ts:76–94` |
| `activeConsent` used by all in-repo gating paths | **HOLDS in practice** | `snapshotNetwork` 120/125, `cookieJar` 166/168, scan GPC 254 — but `trackerStatus` itself takes raw consent (see #3 F3) |
| EU `complianceScan` derives from `snapshotNetwork` | **HOLDS** | `engine.ts:201–213`; no `|| true` |
| US/JP/GPC scan checks snapshot-derived | **BROKEN / overstated** | US returns `ok:true` unconditionally (214–218); JP reads `ctx.noticePublished` (224–231); GPC re-calls `trackerStatus` (253–255) — #3 F1 |
| LS key `consentlab.progress.v1` | **HOLDS** | single const `store.tsx:9` |
| `base: './'`, `chunkSizeWarningLimit: 750` | **HOLDS as configured** | `vite.config.ts:8,25`; HTML rewriting unverified without a build — #3 F7 |
| Electron portable-folder order | **HOLDS** | `electron/main.cjs:29–36` |
| Sandbox injection + `saveConsent` payload honoring | **HOLDS** | `Sandbox.tsx:251`; `store.tsx:222–227, 249–255` |
| Lab 14 gate order/scenarios match between `labs.tsx` and `.mjs` copy | **HOLDS today** | `labs.tsx:596–626, 1019–1046` ≡ `verify-lab14.mjs:15, 40` — but verify grades the copy, not the shipped code (#3 F2) |

### 3.2 UX / performance (#4)

| Area | Verdict |
|---|---|
| Breakpoints | Only `sm`/`lg`/`xl`; no `md`, no custom `@media`; viewport meta correct (no zoom block) |
| Empty states | Handled in DevTools, ReviewView, Certificate, runners |
| Overlays (Escape, focus trap/restore, aria-modal, aria-live) | **Absent everywhere** — zero `Escape` handlers in `src/` (the only mention is an audit-log string, `store.tsx:243`) |
| Headings/tabs/toggles semantics | **Broken** — MiniMarkdown headings are `<div>`s; duplicate `<h1>`s; tabs are plain buttons |
| Touch targets / contrast / input size | **Fail at scale** — 20px icon buttons, 25–29px text buttons, 10–11px slate-500/600 text (≈2.6–4.1:1 on `#0b0e14`), white on cyan-600 ≈3.7:1, inputs 11–13px (<16px → iOS zoom) |
| Layout 1024–1279px | **Dead-end** when the right pane is closed (reopen controls are `lg:hidden` / `xl:flex`) |
| Layout <xl, short viewports | **Crushed** — `h-[46vh]` aside + DevTools `min-h-[180px]` leaves ~81px for the sandbox at 568px height |
| Store performance | **Structural cost** — unmemoized context value; every draft keystroke re-renders all `useStore` consumers; no `React.memo` anywhere |
| Bundle | All 31 lessons eager-imported (~680kB app chunk per the `vite.config.ts` comment); no `React.lazy`, no service worker |

## 4. Consolidated defect register

Severity reflects learner impact. Cross-references point at the originating audit finding;
full detail lives there, not duplicated here.

### Content / curriculum (#2, #5)

- **C1 — Curriculum key broken.** Stage 2 uses `lesson:law5`; the file's immutable ID is
  `law5_transfers_schrems2` (`curriculum.ts:64` — note: #2 cited line 59, current tree is
  64; the key is still wrong). Runtime falls back to the raw ref; the verifier's
  both-directions check should catch it — confirm in `07` gate G0. **Fix: curriculum
  reference only; never rename the lesson ID.**
- **C2 — TCF purpose/feature teaching wrong.** Review f27 assigns legitimate interest to
  Purpose 1 and calls Purpose 10 precise geolocation (a special feature); Lab 8 fires
  Purpose 1 with no vendor consent; adtech1 uses alias labels, no 13-month TC-string cap.
- **C3 — USP/GPP confusion.** Lab 9 parses a 4-character legacy USP string as if it were
  GPP and maps fields to sale/share opt-outs; Project 5 treats `1YNN` as an opt-out,
  contradicting Lab 9's expected allow. GPP sections/versions unversioned.
- **C4 — US law blockers.** Sensitive PI taught as general opt-in (f20/q17); targeted-
  advertising opt-out presented as a CCPA core right; "sale = monetary only" and
  sell/share "merged" (f19, law3:55). Verified against the CA AG page (#5 F1–F2).
- **C5 — Retention conflation.** "~2 years" evidence retention (law2:56) vs 12-month
  consent expiry (f14/q18) vs the US 12-month opt-out *re-ask* rule vs TCF's 13-month
  TC-string cap (taught nowhere). No source supports ~2 years.
- **C6 — Japan 2026 amendment asserted as in-force law.** Only a triennial-review
  reform policy *decision* (9 Jan 2026) was verified at PPC; enactment/entry into force
  was not. Downgrade until a Diet-enacted text is checked.
- **C7 — Server-side / hash overclaims.** adtech3 says first-party server-side cookies
  survive ITP and a weak non-cryptographic email hash is "safe to log". Neither follows.
- **C8 — Click / vendor-name = consent.** eng6 treats click-to-load as consent; Lab 13
  allows `google-fonts` by provider name with no URL/host check.
- **C9 — Final capstone excludes Japan.** Project 5 models EU/UK/US/CN only; Stage 7
  outcome likewise says "four legal regimes".
- **C10 — Global-map oversimplification.** LGPD "opt-in for most processing", PIPL
  blanket consent, Canada 72h without the real-risk condition, Australia "online
  privacy code", Korea in the prior-opt-in class; strictest-wins presented as a rule,
  not a heuristic.
- **C11 — Smaller factual slips.** web1 session-cookie expiry = tab closure; law1
  one-stop-shop conflated with ePrivacy regime selection; law5 DPF rationale garbled
  ("Lata v EP / GDPR Modernization"), adequacy list omits Ukraine; eng1 `text/plain`
  `src` fetch claim; eng3 marketing→all-three-ad-signals as a rule; review f2 category
  count vs eng1's fifth; f30/f31/f33/f43/f45.
- **C12 — No measurable objectives.** No lesson has a learning-objectives block; stage
  outcomes are the only (implicit) substitutes. The verifier checks structure, not
  accuracy or objective alignment (#2 F6).

### Engine / store (#3)

- **E1 — `complianceScan` mostly not snapshot-derived** (US unconditional PASS; JP
  context flag; GPC re-computation). A fail-closed `trackerStatus` regression is
  invisible to the EU check too (it only catches FIRED-without-consent).
- **E2 — `verify-lab14.mjs` grades a duplicated copy** of the Lab 14 solution/verifier;
  editing `labs.tsx` without mirroring leaves `npm run verify` green while the app is
  broken.
- **E3 — `trackerStatus` trusts raw consent**; staleness is caller-enforced only.
  `SimOpts.policyVersion ?? 0` disables staleness by default; `setConsentDirect`
  (`store.tsx:396`) injects records with no version/audit stamp (currently unused).
- **E4 — Session-only levers.** Consent, `policyVersion`, region, GPC, `noticePublished`,
  `adMatching` are not persisted; reload resets the stale-receipt demo.
- **E5 — Parser drift / BOM.** `lessonFormat` does not strip U+FEFF (BOM file silently
  falls back to `id=track`); the verify script's parser lacks the flush-on-non-sub-
  marker rule, so ordering bugs can pass verify but render wrong.
- **E6 — Misleading labels.** DevTools calls the consent panel
  `localStorage["consentlab.consent"]` (consent is React state only); the `consentId`
  scan check labels even failures "PASS:".
- **E7 — Minor.** `index.html` absolute asset paths unverified in `dist/`; `genConsentId`
  is `Date.now`+`Math.random` (not unique/tamper-evident as labelled).

### UX / accessibility / performance (#4)

- **U1 — 1024–1279px right-pane dead-end** (`App.tsx:47, 88–94`).
- **U2 — <xl short-viewport crush** (`App.tsx:66, 76`).
- **U3 — No overlay keyboard/focus/ARIA support** anywhere.
- **U4 — Targets, contrast, input sizes, no `focus-visible`.**
- **U5 — Headings/tabs/toggles lack semantics; duplicate `<h1>`s.**
- **U6 — ReviewView mode tabs clip at 320px.**
- **U7 — Sandbox banner `fixed` below `lg`** covers the whole phone viewport; renders
  unconditionally (by design for the Lab 2 exercise — the *viewport* behavior is the
  defect, not the injection).
- **U8 — Unmemoized store re-renders everything on every keystroke.**
- **U9 — Eager curriculum bundle; no lazy/SW.**
- **U10 — Guards missing** (`LABS[activeLab-1]` unguarded in `App.tsx:28–38`;
  `LessonPane.runVerify` no try/catch; `ExamRunner` assumes `qs[idx]` exists) and
  overflow risks (DevTools table, FAB overlap) — reachability partly hypothesis.

## 5. What the audits did not establish

- No browser, axe, or runtime measurement was possible in #3/#4: contrast figures are
  computed from Tailwind hex, target heights estimated from padding + line-height,
  bundle/LCP/INP unmeasured.
- #5 did not legally research the `web/` or `audit/` tracks, or `labs.tsx`/`projects.tsx`
  (those were audited pedagogically by #2 only). Learning-science and comparable-platform
  claims are knowledge-based.
- `dist/` was never inspected; `index.html` base rewriting is assumed from Vite behavior.
- Legal status of Privacy Sandbox APIs, GVL purpose/feature names, GPP 1.1 sections,
  EU–UK adequacy duration, and the APPI 2026 amendment are **unverified** — see `03`.

## 6. Risk posture

The baseline is green and the engine's core gate order is sound; the highest risks are
**silent wrong teaching** (C2–C8: a learner passes while learning a false rule) and
**false-green verification** (E2, E5: verify passes while the shipped artifact is
wrong). Both are addressed before any feature work in the roadmap (`05`).
