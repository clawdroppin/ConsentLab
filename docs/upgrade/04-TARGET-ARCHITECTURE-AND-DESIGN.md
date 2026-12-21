# 04 — Target Architecture and Design

Design targets for the upgrade. Each section states the target, the invariants it must
not break, and how it maps to queue tasks in `06`. No design here introduces a new
runtime dependency or a breaking change to progress keys.

## 1. Principles

1. **Feedback honesty.** Every PASS must be derivable from evidence the learner can
   inspect (snapshot, string, or document). A check that cannot fail is a bug.
2. **One source of truth per fact.** One parser for lesson Markdown, one copy of the
   Lab 14 solution/verifier, one retention model, one category vocabulary.
3. **Legal claims carry provenance.** Binding law, guidance, vendor convention, and
   heuristic are labelled as such, with a date/version footer on fast-moving topics.
4. **Teach the gate, not the slogan.** Where a real protocol is involved (TCF, GPP,
   Consent Mode), practice uses real string shapes and versioned sections.
5. **Preserve the differentiator.** The JP notice-first branch and the sandbox
   injection model are load-bearing pedagogy, not accidents to refactor away.

## 2. Curriculum design

### 2.1 Learning-objectives blocks

Add an objectives block to every lesson in the `@@` grammar (e.g. `@@objectives`
followed by `- ` lines), rendered under the title, and enforce presence in
`verify-all-lessons.mjs`. Objectives are the contract P2 content fixes must satisfy:
a lesson whose quiz contradicts its objective fails review even if verify is green.
Do not invent objectives that the lesson does not teach; derive them from the
opening promise and the exercises. This extends `AGENTS.md`'s grammar table — update
that file in the same task that adds the marker.

### 2.2 Source and date footers

Every lesson that asserts a fast-moving fact (US state patchwork, TCF/GVL, GPP,
Privacy Sandbox, APPI/PPC guidance, ITP) ends with a `Sources / checked` footer:
authoritative URL, version or effective date, and the date checked. The footer is
content, not a quiz answer. Review bank cards that assert law get the same treatment
where the bank format allows it; otherwise the card cites the lesson.

### 2.3 Retention model (single, sourced)

Teach exactly three distinct durations, labelled:

| Concept | Duration | Scope |
|---|---|---|
| Opt-out re-ask window | 12 months (CA, verified) | US opt-out re-asking only; not consent expiry |
| TCF TC-string max validity | 13 months | TCF 2.2 only |
| Consent-record evidence retention | purpose-specific | No universal rule; keep evidence as long as the decision may be challenged, per policy/DPA — never a blanket "~2 years" or "12 months" |

law2, review f14/q18, and any lesson repeating either conflation is rewritten to
this model.

### 2.4 TCF and GPP redesign

- **adtech1 / Lab 8:** decode a real-shaped TC string (or a decoded object whose
  fields carry GVL names), with purpose/feature names taken from the live GVL at
  task time, Purpose 1 gated on vendor consent, and the 13-month expiry as a
  first-class check. Drop alias labels and the "~1,700 vendors" figure unless
  re-verified.
- **adtech1 / Lab 9 / Project 5:** separate the three layers explicitly: legacy USP
  string (4 chars, sale/share opt-outs), GPP header (versioned, USNat/USState
  sections), and GPC signal. Lab 9's parser targets a GPP-shaped payload; the
  `1YNN` case gets one consistent expected result across Lab 9 and Project 5.
  GPC is taught as an applicable-state opt-out right, not a global override of a
  fully-consented EU marketing event.
- **review f27** rewritten to the same GVL names.

### 2.5 US law corrections

- Sale = monetary **or valuable** consideration; sale (monetary/valuable) and
  sharing (cross-context behavioural advertising) are distinct definitions and
  distinct rights (f19, law3).
- Sensitive PI: **Right to Limit**, not general opt-in; teach Limit separately from
  opt-in regimes (f20, q17). Minor opt-in ages by state (CA sale <16, parental <13
  verified; DE/CA included in the law3 exercise, not just CT/UT).
- Targeted-advertising opt-out is a Colorado-type right, not a CCPA core right.
- Every state claim carries an effective date; UOOM recognition is phased
  (e.g. UT 2024, TX later; Virginia differs) — no flat "2026 snapshot".

### 2.6 Server-side, hashes, embeds

- adtech3/Lab 10: first-party server endpoints do **not** bypass browser tracking
  protections; server-side is a routing/trust decision, not a lawful basis and not
  an ITP exemption. Hashed identifiers (incl. non-cryptographic email hashes) are
  pseudonymous/personal data unless anonymization is proven — purpose, access,
  retention, and security controls required. "Safe to log" language is removed.
- eng6/Lab 13: click-to-load is not, by itself, informed specific consent — teach
  what the facade must capture (purpose, scope, revocation). Lab 13's verifier
  checks the embed URL/host (first-party), not just provider name/category.
- Category vocabulary unified: essential / marketing / analytics / preferences
  (pick one set, use it in eng1/eng2/eng3/eng5/review f2). Any Consent Mode mapping
  is labelled a teaching convention, scenario-specific, with `ad_user_data` as a
  distinct switch.

### 2.7 Japan

- Downgrade the 2026 amendment to "triennial review under way (policy decided
  9 Jan 2026); Art. 28 core stable since the 2020 rewrite" until an enacted text
  is verified at PPC.
- japan3/japan5: qualify categorical processor / Art. 28 / "allow" branches —
  purpose, transfer, and notice obligations survive first-party/server-side
  handling; equivalent-protection confirmation is still required for pure
  foreign 委託.
- Verify paragraph-level citations (Art. 27(5)(i), Art. 29, Art. 41(9)) against
  the PPC consolidated text; record the check date in the footer.
- **Project 5 gains Japan cases:** Art. 31 matching (domestic trap preserved from
  Lab 14), Art. 28 cross-border disclosure, and 外部送信規律 notice-vs-consent.
  Stage 2/7 outcomes in `curriculum.ts` name Japan explicitly.

### 2.8 Smaller fixes (batch, no redesign)

web1 session-cookie expiry; law1 one-stop-shop vs ePrivacy selection; law5 DPF
rationale + Ukraine adequacy; eng1 `text/plain` claim qualified; eng4 Escape
reconciled with dismissal ≠ consent; adtech4 GPC confirmation cite + interest-cohort
as history; web5 ITP re-verified against current WebKit docs and de-categorized;
audit2/audit5 examples get legal-review guardrails; audit3 rationale expanded;
audit4 rubric stops rewarding keyword stuffing.

## 3. Engine and store design

### 3.1 Snapshot-derived scan

`complianceScan` derives **every** region check from the `snapshotNetwork` output
passed in (or computed from the same inputs), never from `ctx` flags or fresh
`trackerStatus` calls:

- US: inspect the snapshot for marketing trackers firing in a GPC-active context
  (and any other US rule the engine models); remove the unconditional `ok: true`.
- JP: derive notice-first violations from snapshot + notice state *as evidenced by
  the snapshot* (e.g. external-send tracker firing without notice), not by trusting
  `ctx.noticePublished` alone.
- GPC: read FIRED/BLOCKED outcomes from `snap`.
- EU: keep the existing derivation and extend it with the inverse check — a
  consented, non-essential tracker that is BLOCKED is also a failure (fail-closed
  regressions become visible).
- Labels must match `ok`: no "PASS:" prefix on a failing check. Prefer
  neutral `label` + `ok` + `detail`; let DevTools colour by `ok`.

### 3.2 Version-aware gating at the boundary

Keep `trackerStatus`'s signature and gate order, but make staleness impossible to
skip: either (a) `trackerStatus` takes an already-`activeConsent`-filtered record
and callers are linted/reviewed to pass only that, or (b) it accepts
`(consent, policyVersion)` and applies `activeConsent` internally. Option (b) is
preferred — it removes a whole class of future-caller bugs. `SimOpts.policyVersion`
defaults must not silently disable staleness (`?? 0` → require an explicit version
or document the default as "unversioned simulation" in the type).
`setConsentDirect` is either removed or routed through the same version/audit
stamping as `decide` — it must never inject an unstamped record.

### 3.3 Persistence decision

Persist the sandbox levers that make demos reproducible — `region`, `gpc`,
`policyVersion`, `noticePublished`, `adMatching`, and the current consent receipt —
under the **same** `consentlab.progress.v1` key, as a separate versioned sub-field
(e.g. `sandboxState`), so no new storage key is introduced. Reload restores the
stale-receipt demo; `resetProgress` explicitly resets sandbox state too (it
currently leaves region/GPC/policyVersion untouched). Consent is still *simulated*
evidence, not a real receipt — DevTools labelling must say so (fix the
`localStorage["consentlab.consent"]` label).

### 3.4 Single Lab 14 source

`verify-lab14.mjs` must grade the shipped `labs.tsx` Lab 14 solution/verifier
rather than a duplicated copy. Preferred: extract the Lab 14 pure functions
(`decideJP`, scenario table, verifier) into a shared module importable by both the
app and the Node verifier (the app already builds with Vite; the verifier can
import the same source via `tsx`-free means — e.g. keep the functions in a `.ts`
module with no React imports and load it with Node's type-stripping or a build
step already present). If extraction is too invasive, the fallback is a CI check
that diffs the two copies and fails on drift — but extraction is the target, and
the header-comment-only guard is not acceptable. The Lab 14 trap (GA under
外部送信規律 = notice, not consent) is preserved verbatim.

### 3.5 Parser hardening

- `lessonFormat.parseLesson` strips a leading U+FEFF (and normalizes CRLF as it
  does today); a BOM file then parses normally instead of silently falling back
  to `id=track`.
- One parser: `verify-all-lessons.mjs` imports/reuses `lessonFormat` semantics
  (including flush-on-non-sub-marker) instead of its own duplicate, or a shared
  fixture test asserts both parsers agree on the full corpus.
- Starter criterion strengthened (P6): a starter counts as correctly failing only
  if it throws the expected `TODO`-style error or fails an assertion — a syntax
  error does not pass the check.

## 4. UX, accessibility, mobile design

### 4.1 Layout

- Add an `lg`-visible reopen control for the right pane (the floating button must
  not be `xl:flex`-only); closing at 1024–1279px leaves a visible way back.
  Persist `rightOpen` only if it does not confuse first-load defaults — default
  stays open.
- Below `xl`, replace fixed `46vh` + `min-h-[180px]` with a scrollable flex layout
  whose minimum heights are content-aware (sandbox keeps a usable minimum; DevTools
  collapses rather than crushing). At 568px viewport height the sandbox must retain
  a usable scroll area (target: ≥160px, verified by screenshot in `07`).
- Sandbox banner below `lg`: position relative to the pane (`absolute` within the
  aside) instead of `fixed inset-x-0`, so it cannot cover the whole phone
  viewport. The unconditional render (Lab 2 exercise) stays; the viewport bug
  goes. Resolve the Coach FAB / "Open sandbox" overlap (offset one of them).

### 4.2 Keyboard, focus, semantics

- Shared overlay primitive (or three small, identical implementations): Escape to
  close, focus moved into the overlay on open, focus restored on close, Tab trapped
  while open, background scroll locked, `role="dialog"` / `aria-modal` where
  modal. Applies to Sidebar overlay, Coach panel, Sandbox prefs modal.
- `aria-live` region for verification results, audit-log additions, and exam
  timers (polite; timers announced on change, not every tick).
- Real headings: MiniMarkdown emits `<h2>`/`<h3>` (not `<div>`s); one `<h1>` per
  view (ShopDemo demoted to `<h2>`).
- Tabs become `role=tablist`/`tab`/`tabpanel` with `aria-selected` and arrow-key
  navigation (DevTools, ReviewView). Stage toggles get `aria-expanded`; region/GPC/
  hint toggles get `aria-pressed`; quiz options become a radio group; every input
  gets an associated `<label>` (not placeholder-only).
- ReviewView mode tabs wrap (flex-wrap) so all four are reachable at 320px.

### 4.3 Targets, contrast, focus

- Minimum interactive target 24px (WCAG 2.2 AA) everywhere, 44px for primary
  actions; icon-only buttons get padding to reach the same box.
- Body/small text ≥4.5:1: replace 10–11px slate-500/600 on `#0b0e14` with
  slate-400+ or larger type; white on cyan-600 (3.7:1) replaced by a darker cyan
  or non-white text for active states. Audit all active-tab/primary-button states.
- Inputs ≥16px font to prevent iOS focus-zoom; global `:focus-visible` ring;
  remove `outline-none` without a replacement. Add `prefers-reduced-motion`
  handling in `index.css`.

### 4.4 Robustness

Guard `LABS[activeLab-1]` / `PROJECTS[activeProject-1]` like the lesson fallback;
`LessonPane.runVerify` gets try/catch (matching `liveChecks`); `ExamRunner`
checks the pool is non-empty. DevTools network table gets `overflow-x-auto`;
`LessonPane` Next button gets truncation/max-width.

## 5. Performance and bundle

- Memoize the `StoreProvider` value (`useMemo`) and split high-frequency state:
  `setDraft` updates must not re-render Sidebar/Home/Sandbox/DevTools. Prefer
  selector-based subscriptions or, minimally, memoized sub-values; add `React.memo`
  to leaf components that take stable props. `LessonRunner` should not re-parse
  MiniMarkdown on every render (memoize block rendering keyed on lesson content).
- Bundle: measure `npm run build` output first (no size was measured in the
  audits — the ~680kB figure is a config comment). Then decide: lazy-load
  `labs`/`projects`/`review` chunks vs keep the single eager chunk for offline
  reliability. **Constraint:** Electron `file://` + Pages subpath must keep
  working; `base: './'` is non-negotiable. If lazy loading is adopted, verify
  offline file:// navigation in `07` before merging; if it regresses, keep eager
  and instead reduce CodeMirror's arrival cost (lazy-load the editor only where
  an exercise/lab is open). Update the `chunkSizeWarningLimit` comment with the
  measured figure either way.

## 6. Packaging (unchanged, verified)

No design change: Electron portable-folder order
(`PORTABLE_EXECUTABLE_DIR` → writable `APPIMAGE` → existing `ConsentLab-data` →
default), `desktopName: "consentlab"` + `linux.syncDesktopName`, NSIS
oneClick=false per-user + portable, Linux AppImage/deb/tar.gz via CI on `v*` tags.
P3/P5 tasks must re-verify `dist/index.html` contains relative asset paths
before any release task relies on it.

## 7. Decisions recorded (assumptions the plan makes)

- Curriculum fixes (Phase 2) precede engine/UX work, because a learner passing
  on a false rule is worse than a slow re-render — and because engine scan fixes
  depend on the corrected legal model (e.g. what a GPC violation *is*).
- Research re-verification (gate G1) runs in parallel with P2 but blocks only
  law-asserting merges; internal-contradiction and knowledge-verified fixes may
  land first.
- Consent/sandbox levers are persisted under the existing key, not a new one.
- `trackerStatus` applies staleness internally (option (b)) rather than by
  caller convention.
- No new content tracks; correctness of the existing 31+14+5 comes first.
- Estimates in `05`/`06` are ordering only — no hours were measured or promised.
