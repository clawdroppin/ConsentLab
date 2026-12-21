# 06 — Task Queue

Ordered, actionable. **The queue starts with Phase 2 (curriculum fixes)** — no
source changes were made by the planning task; every task below is future work.
Phase 1 re-verification is a *gate* (G1) that runs in parallel and blocks only
the law-asserting tasks that depend on its rows; P2-01 has no research
dependency and can start immediately.

How to read a task: **Files** are the expected touch points (verify against the
current tree before editing — line numbers in audits are as-audited). **Acceptance
criteria** must all hold; "verify passes" alone never suffices for content
tasks. **Verification** lists the exact commands/procedures; run
`npm run build` and `npm run verify` before every commit, per `AGENTS.md`, plus
the task-specific checks. Close the audit finding(s) named in **Closes**.

Gate G1 (do in parallel; record dated verdicts, do not overwrite `03`):
re-check GVL purpose/feature names, GPP 1.1 sections/USNat, APPI 2026 amendment
status, Privacy Sandbox API status, EDPB/CNIL reject-parity, CPPA GPC wording,
PPC Art. 27(5)/29/41(9) paragraph numbers, WebKit ITP behavior, EU–UK adequacy
duration, and the unresearched `web/` and `audit/` tracks.

---

## Phase 2 — Curriculum correctness

### P2-01 — Fix the `law5` curriculum key
- **Files:** `src/content/curriculum.ts` (Stage 2 item).
- **Depends on:** none. **Closes:** #2 F1.
- **Acceptance:** the item reads `lesson:law5_transfers_schrems2`; the lesson
  file's `@@lesson` ID is unchanged; every `lesson:` key resolves and every
  on-disk lesson is referenced (both directions).
- **Verification:** `npm run build`; `npm run verify` (curriculum↔disk check);
  confirm the check fires by temporarily re-breaking the key in a scratch
  checkout — it must fail — then restore.

### P2-02 — US law blockers: sale/share, sensitive PI, minor ages
- **Files:** `src/content/lessons/law/law3_us_state_laws.md`,
  `src/content/review.tsx` (f19, f20, q17 and any dependent cards), drills/exercises
  in law3.
- **Depends on:** G1 (CA AG re-check only — verified rows may start now).
  **Closes:** #5 F1, F2; #2 F2 (US part).
- **Acceptance:** sale defined as monetary *or valuable* consideration; sale and
  sharing distinct; sensitive PI taught as Right to Limit, not opt-in;
  targeted-advertising opt-out labelled Colorado-type, not CCPA core; minor
  opt-in ages include CA (<16 sale, <13 parental) and DE, not only CT/UT;
  drills/exercises rewritten so their expected answers match.
- **Verification:** `npm run build`; `npm run verify`; grep `review.tsx` +
  `law3` for "monetary", "merged", "opt-in" sensitive-PI phrasing — zero
  unqualified hits; manual: run law3 exercises in the app.

### P2-03 — One retention model (12-month / 13-month / purpose-specific)
- **Files:** `src/content/lessons/law/law2_gdpr_principles.md`,
  `src/content/review.tsx` (f14, q18), any lesson repeating either figure
  (grep "2 years", "12 months", "expir").
- **Depends on:** G1 (TCF 13-month cap). **Closes:** #5 F3.
- **Acceptance:** the three durations in `04` §2.3 are taught distinctly; "~2
  years" blanket claim removed or tied to a named DPA; US 12-month rule labelled
  opt-out re-ask only; TCF 13-month cap present in adtech1 (P2-07) and here.
- **Verification:** `npm run build`; `npm run verify`; grep shows no unqualified
  "~2 years" / "12-month consent expiry" anywhere in lessons or review.

### P2-04 — Project 5: add Japan, align GPC/USP
- **Files:** `src/content/projects.tsx` (Project 5), `src/content/curriculum.ts`
  (Stage 7 outcome), `src/content/labs.tsx` only if Lab 9's expected result
  must change for consistency (prefer P2-08 to own Lab 9).
- **Depends on:** P2-08 (so `1YNN` semantics settle first). **Closes:** #2 F5, F2
  (Project 5 part).
- **Acceptance:** Project 5's `decide()` covers Art. 31 matching (incl. domestic
  trap), Art. 28 cross-border disclosure, and 外部送信規律 notice-vs-consent;
  GPC does not override a fully-consented EU marketing event; `1YNN` expected
  result identical to Lab 9; Stage 7 outcome names Japan.
- **Verification:** `npm run build`; `npm run verify`; manual: run Project 5
  verifier in the app, then toggle sandbox region JP and confirm the Audit Log.

### P2-05 — Japan: downgrade the 2026 amendment, qualify Art. 28/allow branches
- **Files:** `japan1_appi_basics.md`, `japan3_cross_border.md`,
  `japan5_japan_aware_cmp.md`, `japan4_anonymized_info.md`, `japan2_cookies_tracking.md`
  (citations/version controls).
- **Depends on:** G1 (PPC paragraph numbers; amendment status). **Closes:** #5 F4.
- **Acceptance:** "amended again in 2026" presented as in-force law is gone;
  replaced with the triennial-review formulation from `04` §2.7 until an enacted
  text is verified; japan3/japan5 categorical processor/allow branches qualified
  (purpose/transfer/notice survive); japan4 "only" absolutes scoped; each lesson
  gains a sources footer with check date.
- **Verification:** `npm run build`; `npm run verify`; manual: Lab 14 still
  passes its trap (GA = notice) after any japan5 text changes.

### P2-06 — Server-side and hashed-data corrections
- **Files:** `adtech3_server_side.md`, `src/content/review.tsx` (f30, f31),
  Lab 10 expectations in `labs.tsx` if they encode the old claims.
- **Depends on:** none (knowledge-verified error). **Closes:** #2 F3.
- **Acceptance:** no claim that first-party server-side cookies survive ITP or
  that a non-cryptographic hash is "safe to log"; pseudonymous/personal-data
  status, purpose/access/retention/security controls stated; server-side
  explicitly not a lawful basis and not a browser-tracking exemption.
- **Verification:** `npm run build`; `npm run verify`; grep lessons/review for
  "survive ITP", "safe to log" — zero hits.

### P2-07 — TCF redesign: GVL names, Purpose 1 gate, 13-month expiry
- **Files:** `adtech1_tcf_gpp.md`, Lab 8 in `labs.tsx`, `review.tsx` f27.
- **Depends on:** G1 (live GVL names). **Closes:** #2 F2 (TCF part), #5 F5.
- **Acceptance:** purpose/feature names match the live GVL; Purpose 1 requires
  vendor consent; 13-month TC-string max validity taught and tested; fake/alias
  data replaced with real-shaped strings; vendor-count figure removed or
  re-verified.
- **Verification:** `npm run build`; `npm run verify`; manual: run Lab 8, then
  confirm the previously-firing Purpose-1-no-vendor case now fails as expected.

### P2-08 — GPP/USP redesign: one consistent semantics
- **Files:** `adtech1_tcf_gpp.md`, Lab 9 in `labs.tsx`, `law3`/`law4` GPP
  mentions, Project 5 (handed to P2-04 after this task).
- **Depends on:** G1 (GPP 1.1 sections/USNat). **Closes:** #2 F2 (USP/GPP part).
- **Acceptance:** legacy USP (4-char), GPP (versioned USNat/USState sections),
  and GPC taught as separate layers; Lab 9 parses a GPP-shaped payload, not a
  4-char string mislabelled as GPP; `1YNN` has exactly one expected result,
  used by Lab 9 and Project 5; GPC taught as applicable-state opt-out, not a
  global override.
- **Verification:** `npm run build`; `npm run verify`; grep for "USP" in
  `labs.tsx`/`projects.tsx` — every expected result agrees on `1YNN`.

### P2-09 — Embeds and facades: click ≠ consent, URL-based Lab 13
- **Files:** `eng6_embedded_content.md`, Lab 13 in `labs.tsx`.
- **Depends on:** none. **Closes:** #2 F4.
- **Acceptance:** click-to-load no longer presented as consent by itself;
  facade obligations (purpose, scope, revocation) stated; Lab 13 verifies the
  embed URL/host is first-party, not provider name/category alone.
- **Verification:** `npm run build`; `npm run verify`; manual: run Lab 13 with a
  third-party URL named `google-fonts` — must fail; with a first-party URL —
  must pass.

### P2-10 — Consent Mode / blocking conventions and category vocabulary
- **Files:** `eng1_blocking_architecture.md`, `eng3_consent_mode_v2.md`,
  `eng5_gtm_integration.md`, `eng2_consent_state.md`, `review.tsx` f2,
  Lab 7 if it encodes the old mapping.
- **Depends on:** G1 (Consent Mode docs re-check). **Closes:** #5 F11, #2 eng rows.
- **Acceptance:** one category vocabulary everywhere; two-category→four-signal
  mapping flagged as a teaching convention, scenario-specific, `ad_user_data`
  distinct; "mandatory-in-spirit" and marketing→all-three-ad-signals as a rule
  removed; `text/plain` `src` claim qualified; eng2 hash-chain examples bounded
  by an explicit server-trust note.
- **Verification:** `npm run build`; `npm run verify`; grep category names
  across eng lessons + f2 — one vocabulary only.

### P2-11 — Global map and smaller factual fixes (batch)
- **Files:** `law4_global_map.md`, `law1_consent_legality.md`, `law5_transfers_schrems2.md`,
  `web1_cookie_anatomy.md`, `web5_fingerprinting_itp.md`, `adtech4_browser_signals.md`,
  `adtech5_privacy_sandbox_identity.md`, `review.tsx` (f33, f34, f43, f45).
- **Depends on:** G1 (Privacy Sandbox status; web5 ITP; EU–UK adequacy).
  **Closes:** #5 F6–F10, F12; #2 web1/web5/law4 rows.
- **Acceptance:** LGPD (10 legal bases), PIPL (other bases + transfer
  thresholds/exemptions), Canada 72h (real-risk condition), Australia, Korea
  qualified; strictest-wins labelled heuristic (GDPR Art. 3); one-stop-shop
  separated from ePrivacy selection; law5 DPF rationale rewritten, Ukraine
  adequacy added with a snapshot date; web1 session-cookie rule corrected;
  web5 ITP de-categorized; adtech4/5 date-stamped with live-status verdicts;
  adtech4 interest-cohort as history.
- **Verification:** `npm run build`; `npm run verify`; manual: run law4 and
  law5 exercises; spot-check adtech5 footer date against G1 verdict.

### P2-12 — Objectives and source footers for all 31 lessons
- **Files:** all `src/content/lessons/**/*.md`; `src/content/lessonFormat.ts`
  (new `@@objectives` marker); `scripts/verify-all-lessons.mjs` (require it);
  `AGENTS.md` grammar table.
- **Depends on:** P2-01…P2-11 (objectives must describe corrected content).
  **Closes:** #2 F6 (objectives part).
- **Acceptance:** every lesson has an objectives block derived from what it
  teaches and assesses; verify fails on a lesson missing it; fast-moving
  lessons carry sources/date footers; `AGENTS.md` documents the marker.
- **Verification:** `npm run build`; `npm run verify`; manual: open one lesson
  per track, confirm objectives render under the title.

### P2-13 — Audit-track legal review and remaining content polish
- **Files:** `audit2_documents.md`, `audit3_incidents.md`, `audit4_career.md`,
  `audit5_vendor_due_diligence.md`, `adtech2_rtb_identity.md`.
- **Depends on:** G1 (audit-track research). **Closes:** #2 audit rows.
- **Acceptance:** DPA/ROPA/DPIA and vendor examples carry legal-review
  guardrails (not boolean-reducible); audit3 rationale expanded; audit4 scoring
  no longer rewards keyword stuffing; adtech2's single generic consent gate
  nuanced.
- **Verification:** `npm run build`; `npm run verify`; manual: run audit4 and
  audit5 exercises.

---

## Phase 3 — Engine, store, and verifier trust

### P3-01 — Snapshot-derived `complianceScan` (US/JP/GPC + EU inverse)
- **Files:** `src/engine.ts` (`complianceScan`), `src/components/DevTools.tsx`
  (rendering only), tests in `07` negative cases.
- **Depends on:** Phase 2 (GPC/JP semantics settled). **Closes:** #3 F1, F6
  (consentId label part).
- **Acceptance:** US/JP/GPC checks read the snapshot, not `ctx` flags or fresh
  `trackerStatus` calls; EU check also fails when a consented non-essential
  tracker is BLOCKED; no check labels a failure "PASS:"; gate order untouched.
- **Verification:** `npm run build`; `npm run verify`; manual negative tests
  from `07` (GPC-on US marketing fires → scan fails; consented EU tracker
  blocked → scan fails; notice absent in JP external send → scan fails).

### P3-02 — Version-aware gating at the `trackerStatus` boundary
- **Files:** `src/engine.ts` (`trackerStatus`, `SimOpts`), `src/store.tsx`
  (`setConsentDirect`), all `trackerStatus` callers.
- **Depends on:** P3-01. **Closes:** #3 F3.
- **Acceptance:** a direct `trackerStatus` call with a stale receipt cannot
  gate a tracker (staleness applied inside the function, or callers provably
  filtered); `policyVersion` default no longer silently disables staleness;
  `setConsentDirect` removed or routed through version/audit stamping.
- **Verification:** `npm run build`; `npm run verify`; add/run a direct-call
  stale-receipt test (stale → BLOCKED in EU, not FIRED).

### P3-03 — Single Lab 14 source for app and verifier
- **Files:** `src/content/labs.tsx` (Lab 14), `scripts/verify-lab14.mjs`,
  shared module as designed in `04` §3.4.
- **Depends on:** P3-02 (gate semantics). **Closes:** #3 F2.
- **Acceptance:** `npm run verify` grades the shipped Lab 14 code; editing the
  shipped solution without a verifier change is impossible to miss (no second
  copy to forget); the GA=notice trap and seven scenarios unchanged in meaning.
- **Verification:** `npm run build`; `npm run verify`; deliberately break the
  shipped solution in a scratch checkout — verify must fail — then restore.

### P3-04 — Persist sandbox levers; fix misleading labels
- **Files:** `src/store.tsx` (`Persisted`, `resetProgress`), `src/components/DevTools.tsx`.
- **Depends on:** P3-02. **Closes:** #3 F4, F6.
- **Acceptance:** region/GPC/policyVersion/noticePublished/adMatching/consent
  receipt persist under the same `consentlab.progress.v1` key; reload restores
  the stale-receipt demo; `resetProgress` also resets sandbox state; DevTools
  consent panel no longer claims a `localStorage["consentlab.consent"]` key.
- **Verification:** `npm run build`; `npm run verify`; manual: bump policy
  version, reload, confirm stale receipt still invalidates; reset progress and
  confirm levers reset too.

### P3-05 — Parser hardening: BOM strip + single parser semantics
- **Files:** `src/content/lessonFormat.ts`, `scripts/verify-all-lessons.mjs`.
- **Depends on:** P3-03 (parser is shared with Lab 14 work). **Closes:** #3 F5.
- **Acceptance:** a BOM-prefixed lesson parses to its real ID/title; the verify
  parser flushes open exercises on non-sub markers exactly as the app parser
  does (import/shared code or agreement fixture over the full corpus).
- **Verification:** `npm run build`; `npm run verify`; BOM fixture test passes;
  parser-agreement check over all 31 lessons passes.

---

## Phase 4 — UX, accessibility, and mobile

### P4-01 — Right-pane reopen at 1024–1279px + short-viewport layout
- **Files:** `src/App.tsx` (and pane layout classes).
- **Depends on:** P3 exit. **Closes:** #4 F1, F2.
- **Acceptance:** a visible reopen control exists at every width where the pane
  can be closed; below `xl` the layout is scrollable/flex so the sandbox keeps
  a usable minimum (≥160px at 568px height) and DevTools does not crush it.
- **Verification:** `npm run build`; manual screenshots at 1024, 1280, and
  375×568px per `07` (close pane → reopen without reload).

### P4-02 — Overlay keyboard/focus/ARIA + `aria-live`
- **Files:** `src/components/Sidebar.tsx`, `Coach.tsx`, `Sandbox.tsx` (prefs
  modal), result-announcement sites.
- **Depends on:** P4-01. **Closes:** #4 F3.
- **Acceptance:** Escape closes each overlay; focus moves in on open and is
  restored on close; Tab is trapped; background scroll locked; `aria-modal`/
  `role="dialog"` present; verification results, audit-log entries, and exam
  timers announced via `aria-live`.
- **Verification:** `npm run build`; keyboard-only pass per `07` (Tab through,
  Escape out, confirm focus return).

### P4-03 — Semantics: headings, tabs, toggles, labels
- **Files:** `LessonRunner.tsx` (MiniMarkdown), `Sandbox.tsx` (ShopDemo `<h1>`),
  `DevTools.tsx`, `ReviewView.tsx`, `Sidebar.tsx`, `Coach.tsx`.
- **Depends on:** P4-02. **Closes:** #4 F5, F6.
- **Acceptance:** MiniMarkdown emits real headings; one `<h1>` per view; tabs
  use `tablist`/`tab`/`tabpanel` + `aria-selected` + arrow keys; stage toggles
  `aria-expanded`; region/GPC/hint toggles `aria-pressed`; quiz options are a
  radio group; all inputs have associated `<label>`s; ReviewView tabs wrap so
  all four are reachable at 320px.
- **Verification:** `npm run build`; manual screen-reader-outline check +
  320px screenshot of ReviewView.

### P4-04 — Targets, contrast, inputs, focus-visible, reduced motion
- **Files:** `src/index.css`, button/input classes across `src/components/`.
- **Depends on:** P4-03. **Closes:** #4 F4, F12 (motion/focus part).
- **Acceptance:** interactive targets ≥24px (primary 44px); body text ≥4.5:1
  (no 10–11px slate-500/600 on `#0b0e14`; cyan-600 white-text active states
  fixed); inputs ≥16px; global `:focus-visible` ring; `prefers-reduced-motion`
  respected.
- **Verification:** `npm run build`; contrast re-computed from hex values
  (record in task evidence); manual keyboard Tab pass shows visible focus;
  375px input focus does not zoom (manual).

### P4-05 — Banner viewport, guards, overflow fixes
- **Files:** `src/components/Sandbox.tsx`, `src/App.tsx`, `LessonPane.tsx`,
  `ReviewView.tsx` (ExamRunner), `DevTools.tsx`.
- **Depends on:** P4-01. **Closes:** #4 F7, F10, F11.
- **Acceptance:** below `lg` the banner is pane-relative, not viewport-fixed;
  Coach FAB and "Open sandbox" no longer overlap; LABS/PROJECTS index access
  guarded; `runVerify` has try/catch; ExamRunner handles an empty pool;
  DevTools table scrolls horizontally; Next button truncates.
- **Verification:** `npm run build`; manual 320px and 1280px checks per `07`;
  `npm run verify` (Lab 2 starter behavior unchanged — the exercise, not the
  injection, is the teaching point).

---

## Phase 5 — Performance and bundle

### P5-01 — Memoize the store; stop keystroke re-renders
- **Files:** `src/store.tsx`, `src/components/*` (memoization where stable).
- **Depends on:** P4 exit. **Closes:** #4 F8.
- **Acceptance:** `StoreProvider` value memoized; typing in one editor does not
  re-render unrelated consumers (demonstrated with render evidence recorded in
  the task); `LessonRunner` does not re-parse MiniMarkdown on every render.
- **Verification:** `npm run build`; `npm run verify`; profiler/render-count
  evidence attached to the task.

### P5-02 — Measure and decide the bundle strategy
- **Files:** `vite.config.ts` (comment + any chunking), `src/content/lessonIndex.ts`,
  `src/components/CodeEditor.tsx` (lazy arrival if chosen).
- **Depends on:** P5-01. **Closes:** #4 F9.
- **Acceptance:** `npm run build` output measured before/after and recorded;
  either lazy loading is adopted *and* `file://` offline navigation is verified,
  or eager bundling is kept with the rationale recorded; CodeMirror arrival
  cost addressed; `chunkSizeWarningLimit` comment updated with measured figures;
  `base: './'` untouched.
- **Verification:** `npm run build`; `npm run verify`; manual `file://`
  `dist/index.html` navigation if lazy; Electron `npm run desktop` smoke test.

---

## Phase 6 — QA tooling and regression hardening

### P6-01 — Strengthen the starter criterion
- **Files:** `scripts/verify-all-lessons.mjs`.
- **Depends on:** P2 exit. **Closes:** #2 F6 (starter part).
- **Acceptance:** a starter passes the "correctly failing" check only by
  throwing the expected `TODO`-style error or failing an assertion — a syntax
  error fails verify.
- **Verification:** `npm run verify` green on the corpus; syntax-error starter
  fixture fails verify in a scratch checkout.

### P6-02 — Scan negative tests + Lab 14 drift guard (if P3-03 fell back)
- **Files:** `scripts/` (new negative-test script or extension), CI workflow.
- **Depends on:** P3-01, P3-03. **Closes:** #3 F1/F2 regression guard.
- **Acceptance:** verify (or a documented `npm run verify`-adjacent command)
  includes the `07` negative scan cases; if P3-03 used extraction, this is a
  drift-proof assertion; if it used a diff guard, the guard runs in CI.
- **Verification:** `npm run build`; `npm run verify`; break each negative case
  deliberately in a scratch checkout — each must fail.

### P6-03 — `dist/index.html` relative-path check
- **Files:** CI workflow or a `scripts/` check; `07` gate.
- **Depends on:** P5-02. **Closes:** #3 F7.
- **Acceptance:** built `dist/index.html` contains relative asset paths;
  the check runs on every build in CI.
- **Verification:** `npm run build`; run the check; manual: open
  `dist/index.html` via `file://` and via a subpath server.

---

## Phase 7 — Release

### P7-01 — Release v-next via tag workflow
- **Files:** none expected (CI only); `README.md`/`AGENTS.md` if any Phase
  2–6 change altered grammar or invariants.
- **Depends on:** Phases 1–6 exit. **Closes:** — (release gate).
- **Acceptance:** `npm run build` + `npm run verify` green; P6-03 check green;
  tag pushed; `release.yml` attaches Windows Setup + Portable and Linux
  AppImage/deb/tar.gz; Pages deploy green.
- **Verification:** `git tag vX.Y.Z && git push origin vX.Y.Z`; release page
  and live Pages URL checked; manual: install portable exe, confirm
  `ConsentLab-data` persistence.
