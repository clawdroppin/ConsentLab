# 05 — Master Implementation Roadmap

Phases in dependency order. The queue in `06` is the actionable form of this
roadmap; this document states entry/exit criteria so a phase is not declared done
on enthusiasm. Estimates are ordering only — the audits measured no effort.

## Phase 0 — Audit and baseline (DONE)

Baseline `npm run build` / `npm run verify` green (31 lessons, 100 quizzes,
38 drills, 250 flashcards, 83 exercises; Lab 14 solution 8/8, starter 0/8).
Audits #2–#5 read-only. This `docs/upgrade/` set is Phase 0's deliverable.

- **Exit (met):** every defect in `01` §4 has an ID and a file:line; no source
  changed; success criteria in `00` §5 written.

## Phase 1 — Research re-verification (gate G1)

Re-check every *Unverified / likely wrong* row in `03` §3 and every "re-check"
URL in `03` §2 with working web access, plus the unresearched `web/` and
`audit/` tracks. Record dated verdicts in a follow-up note (do not silently
overwrite `03`).

- **Entry:** Phase 0 docs merged.
- **Exit:** GVL purpose/feature names, GPP 1.1 sections, APPI 2026 amendment
  status, Privacy Sandbox API status, EDPB/CNIL reject-parity, CPPA GPC wording,
  and PPC paragraph citations each have a dated verdict. Remaining unverified
  items are listed, not dropped.
- **Blocks:** only the law-asserting P2 tasks that depend on the specific row
  (see `06` dependency column). Internal-contradiction fixes (law5 key, USP/GPP
  consistency, retention conflation structure) do not wait.

## Phase 2 — Curriculum correctness (first implementation phase)

Fix the content a learner is graded on: blockers first (US sale/share/sensitive
PI, TCF Purpose 1, USP/GPP, server-side/hash, click=consent), then Japan
downgrades, retention model, global-map qualifications, Japan-in-capstone, and
objectives/source footers.

- **Entry:** Phase 0 done; G1 running in parallel.
- **Exit:** `npm run build` + `npm run verify` green; every P2 acceptance
  criterion in `06` met; no quiz/flashcard/verifier teaches a claim marked
  Unverified as fact; `curriculum.ts` resolves both directions; Project 5
  assesses Japan; AGENTS.md grammar table updated for `@@objectives`.
- **Key risk:** verify is green while content is wrong — P2 tasks must include
  the manual/source evidence named in their acceptance criteria, not just
  `npm run verify` (see `07`).

## Phase 3 — Engine, store, and verifier trust

Make the feedback machinery itself honest: snapshot-derived `complianceScan`,
version-aware gating, single Lab 14 source, parser/BOM hardening, persistence
of sandbox levers, label corrections.

- **Entry:** Phase 2 exit (scan semantics depend on the corrected GPC/JP model).
- **Exit:** `npm run verify` grades shipped Lab 14 code; US/JP/GPC scan checks
  demonstrably fail when the snapshot violates them (negative tests in `07`);
  stale receipts cannot gate via direct `trackerStatus` call; BOM lesson parses
  correctly; reload restores sandbox levers; DevTools consent label truthful.
- **Invariant guardrail:** `trackerStatus` gate order and `activeConsent` usage
  unchanged in effect; `dangerouslySetInnerHTML` + payload-honoring `saveConsent`
  untouched.

## Phase 4 — UX, accessibility, and mobile

Dead-end layout, short-viewport crush, overlay keyboard/focus/ARIA, semantics,
targets/contrast/inputs, banner viewport, guards.

- **Entry:** Phase 3 exit (so manual QA toggles sandbox regions against a
  trustworthy scan). Phases 3 and 4 may overlap in staffing but not in shared
  files (`App.tsx`, `Sandbox.tsx`).
- **Exit:** 1024–1279px reopen path exists; sandbox usable at 568px height;
  Escape/focus-trap/restore + `aria-live` verified by keyboard-only pass;
  heading/tab/toggle semantics present; AA contrast/targets met; all four
  ReviewView tabs reachable at 320px; `07` manual matrix green at 320 / 1024 /
  1280px.

## Phase 5 — Performance and bundle

Memoized store, split high-frequency state, measured bundle decision (lazy vs
eager), CodeMirror arrival cost, `chunkSizeWarningLimit` comment updated with
measured figures.

- **Entry:** Phase 4 exit (layout changes affect render paths).
- **Exit:** typing in one editor does not re-render unrelated consumers
  (demonstrated, e.g. by a render-count check or profiler evidence recorded in
  the task); bundle size measured before/after and recorded; `file://` offline
  navigation verified if lazy loading was adopted; `npm run build` green.

## Phase 6 — QA tooling and regression hardening

Strengthen the contract so Phase 2–5 defects cannot silently return:
TODO-specific starter failure, objectives enforcement, single parser (or parser
agreement fixture), scan negative tests, and the `07` matrix wired into CI where
feasible.

- **Entry:** Phases 2–5 exit (tooling encodes the new invariants).
- **Exit:** `npm run verify` catches: a syntax-error starter, a lesson without
  objectives, a BOM lesson, a Lab 14 drift between app and verifier, and a
  fail-closed `trackerStatus` regression. CI Pages deploy still runs verify +
  build.

## Phase 7 — Release

Tag-driven release only: `git tag vX.Y.Z && git push origin vX.Y.Z`;
`release.yml` builds Windows (Setup + Portable) and Linux (AppImage/deb/tar.gz).
Manual fallback (`npm run dist:win` / `npm run dist:linux` + `gh release create`)
only if CI is unavailable, per `AGENTS.md`.

- **Entry:** Phases 1–6 exit; `dist/index.html` relative-path check passed;
  README/AGENTS.md updated for any grammar or invariant change.
- **Exit:** release artifacts attached; Pages deploy green; no `docs/upgrade/`
  claim left untested.

## Dependency summary

```
Phase 0 (done) ──► Phase 1 (G1, parallel) ──► Phase 2 (curriculum)
                        │                            │
                        └─ blocks law-asserting P2 ──┴─► Phase 3 (engine/store)
                                                              │
                                                              ▼
                                                       Phase 4 (UX/a11y)
                                                              │
                                                              ▼
                                                       Phase 5 (perf/bundle)
                                                              │
                                                              ▼
                                                       Phase 6 (QA tooling)
                                                              │
                                                              ▼
                                                       Phase 7 (release)
```

## Sequencing rules

1. No feature/content expansion until Phase 2 exit.
2. No engine change that alters the gate order; version-awareness is added
   *inside* the boundary, not by reordering gates.
3. Every phase's tasks run `npm run build` and `npm run verify` before commit
   (`AGENTS.md` workflow), plus the phase-specific manual checks in `07`.
4. Decisions that change an invariant require an `AGENTS.md` edit in the same
   commit — if the invariant is wrong, fix the doc and the code together, never
   one alone.
