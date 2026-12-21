# 00 — Vision and Success Criteria

Status: planning baseline. Written 2026-12-21 from audit tasks #1–#5 and `AGENTS.md` /
`README.md`. This document set plans an upgrade; it does not change any source.

## 1. What ConsentLab is (and is not)

ConsentLab is a self-guided teaching platform for **consent engineering** — the part of
privacy engineering that decides, in code, which tracker may fire, on what legal basis, with
what evidence. It is not a production consent management platform (CMP) and it is not legal
advice. The product *is* the correctness of its content and the honesty of its feedback
(`AGENTS.md`, top). Every claim in this plan follows from that sentence.

Current shape (verified by baseline task #1, `npm run verify` green):

| Surface | Count |
|---|---:|
| Lessons | 31 (6 tracks: web, law, eng, adtech, audit, japan) |
| Labs | 14 |
| Capstone projects | 5 |
| Quiz blocks | 100 |
| Drill blocks | 38 |
| Flashcard blocks | 31 (250 cards) |
| Graded exercise blocks | 83 |

Delivery: one eager-bundled web app (`base: './'`), a Windows NSIS installer + portable exe,
and Linux AppImage/deb/tar.gz via Electron. Progress persists in `localStorage` under
`consentlab.progress.v1`. The curriculum is Markdown with `@@` markers, parsed by
`src/content/lessonFormat.ts` and re-parsed by `scripts/verify-all-lessons.mjs`.

## 2. Vision

A learner who finishes ConsentLab can, without prompting:

1. Explain why a tracking request is a consent decision, and trace it through the network.
2. State, for EU / UK / US / Japan scenarios, the legal basis, the required UX, and the
   failure mode — with the right regime, not a flattened heuristic.
3. Build a prior-blocking CMP: consent state and versioning, revocation, Consent Mode v2,
   tag-manager and embed integration.
4. Decode TCF and GPP signals correctly, honor GPC before first paint, and route consent
   server-side without inventing privacy guarantees.
5. Run a cookie audit with DevTools evidence and produce DPA/ROPA/DPIA-grade artifacts.
6. Write a Japan-aware decision function (Art. 31 matching, Art. 28 transfers,
   外部送信規律 notice-first) — a differentiator no comparable platform offers.
7. Prove all of the above by executing code, not by clicking through quizzes.

## 3. Differentiators to protect

- **Real execution, real feedback.** Starters always fail; reference solutions always pass;
  `npm run verify` re-proves this for every lesson and for Lab 14 on every run.
- **The live sandbox.** The learner's own banner runs against a simulated ShopDemo site;
  per-category "save my selections" payloads are honored and dismissal ≠ consent.
- **Three regimes, one engine.** EU prior opt-in · US opt-out + GPC · JP notice-first.
  The JP track (5 lessons + Lab 14) is the most source-faithful part of the course
  (research audit #5) and must not be diluted by later fixes.
- **Spaced repetition** (Leitner 0/1/3/7/16/35 days) over a curated bank plus every
  lesson's own cards. The intervals are a house heuristic, not a validated schedule —
  never present them as evidence-based (see `03`).

## 4. Non-goals

- No production CMP, no hosted consent service, no real tracker traffic.
- No legal advice; lessons teach *patterns* with citations, and must say when a rule is
  guidance, a vendor convention, or a moving target.
- No new regime tracks (e.g. a dedicated UK PECR lesson) unless a queued task explicitly
  adds one — the first upgrade is correctness, not expansion.
- No progress-key, storage-key, or lesson-ID renames. IDs and item keys
  (`lesson:<id>`, `lab:<n>`, `project:<n>`) are progress keys; renaming silently wipes
  learners' progress.
- No push/deploy as part of planning or of most implementation tasks; releases go through
  the tag-driven `release.yml` workflow only.

## 5. Success criteria (measurable)

The upgrade is done when **all** of the following hold, each checked by a named command or
manual procedure in `07-QA-AND-REGRESSION-MATRIX.md`:

1. `npm run build` and `npm run verify` exit 0 from a clean checkout.
2. The curriculum↔disk invariant holds: every `lesson:` key in `curriculum.ts` resolves to
   a lesson on disk and vice versa (fixes the `law5` mis-key).
3. Every lesson, lab, and capstone passes the grammar contract (exactly one `* ` option
   per quiz, `? ` explanations, starters fail, solutions pass) **and** has been
   source-checked against the registry in `03` — "structure passes" alone is not success
   (audit #2 F6).
4. No quiz, drill, flashcard, or verifier teaches a claim marked *unverified / likely
   wrong* in `03` as settled fact. Unverified fast-moving claims are date-stamped or
   qualified.
5. The final capstone (Project 5) assesses the Japan decision branch (Art. 31, Art. 28,
   外部送信規律 notice) alongside EU/UK/US/CN, and its GPC/USP semantics agree with
   Labs 6/9.
6. Engine: `complianceScan` US/JP/GPC checks derive from the actual `snapshotNetwork`
   output (no unconditional PASS, no `|| true`); stale receipts cannot gate through a
   direct `trackerStatus` call; `npm run verify` grades the *shipped* Lab 14 code, not a
   duplicated copy.
7. UX: no dead-end layout at 1024–1279px; overlays support Escape, focus move/trap/
   restore; tab/toggle widgets expose ARIA semantics; minimum target size and contrast
   meet WCAG 2.2 AA for the chrome (24px targets, 4.5:1 text); inputs are ≥16px so iOS
   does not zoom on focus.
8. Performance: typing in one editor does not re-render unrelated consumers (memoized
   store value / split selectors); bundle change is measured and the
   `chunkSizeWarningLimit` comment is updated if content volume moves.
9. Desktop: `dist/index.html` verified to use relative asset paths (file:// / Pages
   subpath); Electron portable-folder order unchanged.
10. Every fix task records which audit finding(s) it closes and the verification output
    that proves it. Unverified items stay listed as open in `03`/`07` rather than being
    silently dropped.

## 6. Invariants preserved throughout (from `AGENTS.md`)

- `trackerStatus` gate order: essential → JP branch (notice-first; GPC inert; Art. 31
  matching → consent) → GPC+marketing → consent categories → regime default
  (EU BLOCKED / US FIRED).
- `activeConsent(consent, policyVersion)` is the only consent record gating or the scan
  may use; receipts below the current policy version are invalid.
- `complianceScan` derives its EU check from the actual `snapshotNetwork` output.
- Sandbox banner injected via `dangerouslySetInnerHTML` **on purpose**;
  `window.ConsentLab.saveConsent` honors per-category payloads.
- Lesson grammar: UTF-8 without BOM, `@@lesson` on line 1, one `* ` option per quiz,
  starter throws/fails, solution passes.
- `localStorage` key `consentlab.progress.v1`; item keys; `base: './'`;
  `chunkSizeWarningLimit: 750` (update its comment if content volume changes);
  Electron portable-folder order; `desktopName: "consentlab"` +
  `linux.syncDesktopName: true`.
- Verification workflow before every commit: `npm run build`, `npm run verify`, then
  manual app checks (lesson exercise, sandbox region toggles, Audit Log).

## 7. How this plan is organized

| Doc | Purpose |
|---|---|
| `00` | This vision and the success criteria above. |
| `01` | Current-state audit: baseline evidence, architecture, invariant verdicts, risks. |
| `02` | Curriculum audit: every lesson/lab/capstone individually, coverage, sequencing. |
| `03` | Research and sources: what was verified, what is not, re-verification registry. |
| `04` | Target architecture and design for each upgrade area. |
| `05` | Master roadmap: phases, entry/exit criteria, dependencies. |
| `06` | Ordered, actionable task queue with IDs, acceptance criteria, verification commands. |
| `07` | QA and regression matrix: how every change is proven. |

## 8. Evidence standard

No number, score, or legal claim in this set is invented. Scores in `02` are audit task
#2's qualitative 1–5 pedagogical judgments (not legal opinions). Legal verdicts in `03`
are research task #5's, dated 2026-12-21, with web search unavailable — only three
fetches returned usable text (California AG CCPA page, PPC homepage, Privacy Sandbox
GitHub org). Anything else is labelled *knowledge-based / unverified* and queued for
re-verification. Where an audit did not inspect something, the docs say so explicitly.
