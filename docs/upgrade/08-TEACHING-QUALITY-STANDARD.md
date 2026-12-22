# 08 — Teaching Quality Standard (binding)

Status: **binding contract for every Q-rewrite task.** Synthesised from the
pedagogy audits in tasks #39 (web), #40 (law), #41 (eng), #42 (adtech),
#43 (audit + japan), #44 (labs, projects, review bank) and #45
(sandbox/store/review-loop integration), scored against the on-disk files
at the 2026-12-21 snapshot. Where this standard conflicts with
`docs/upgrade/02-CURRICULUM-AUDIT.md`, this standard wins: several `02`
rows are stale (objectives now exist everywhere; web1's session-cookie
error, web5's categorical ITP claims, law3 sale/share errors and
audit2/audit5's capstones have since been fixed — see §9). `02` scores
must not be quoted as current evidence.

This is a teaching platform, not a production CMP (see `AGENTS.md`). The
product is the correctness of the content and the honesty of its
feedback. A rewrite that is factually neat but teaches by keyword recall,
leaks its own solution in a hint, or grades a rule the prose contradicts
is a defect, not a style choice.

Nothing in this standard authorises breaking the `AGENTS.md` invariants:
lesson grammar (`@@lesson` first line, no BOM, exactly one `* ` option
per quiz, `? ` on every quiz, `= ` + `? ` on every drill, starter throws
`TODO`, solution passes its tests), immutable lesson/lab/project ids,
the `consentlab.progress.v1` localStorage key, `trackerStatus` gate
order, `activeConsent` staleness enforcement, the snapshot-derived
`complianceScan`, the sandbox's `dangerouslySetInnerHTML` injection and
`window.ConsentLab.saveConsent/rejectAll/closeBanner` contract, or a
green `npm run build` + `npm run verify`. Legal accuracy was taken as
fixed by the Phase-2 pass in these audits: a rewrite that finds a new
internal contradiction (prose vs. exercise vs. lab) must flag it, not
silently "fix" the law. Fast-moving lessons keep their
`## Sources & check date` footer (`FAST_MOVING` in
`scripts/verify-all-lessons.mjs`).

---

## 1. The 9-criterion rubric and the pass bar

Score every lesson 1–5 on each criterion, from the on-disk file only —
never from stage order alone, never from `docs/upgrade/02`, and never
from "the lab after it covers it". Feedback is judged on the `? ` lines
plus the `@@hint` blocks as written. Sandbox/lab linkage counts only
when the lesson itself names it explicitly. The same nine criteria, in
this order, were used by #39–#43, so scores are comparable across
tracks.

| # | Criterion | 1 — failing | 2 — weak | 3 — adequate | 4 — strong | 5 — exemplary |
|---|---|---|---|---|---|---|
| 1 | **Objectives match assessment** | Objectives unobservable ("explain", "understand") or unassessed; no quiz/drill/exercise tests them | Some objectives assessed only by recall, or a whole regime/signal named in objectives is never tested | Every objective has at least one assessment, but some are thin, single-item, or test a simplification | Every objective tested by a discriminating item, incl. edge cases; exercise tests the full rule the prose states | Objectives are observable verbs, each mapped to ≥1 reasoning-level assessment; the hardest objective gets the hardest item |
| 2 | **Prerequisites before use** | A concept is used before any pointer to where it is taught (e.g. GPP before adtech1, Art. 31 before japan) | Prerequisite is implicit via curriculum order only, or name-dropped in passing | Prerequisite named, but the learner is not told whether it is required or optional | Explicit prerequisite list before first use; required vs. optional marked; dead-ends named | Prerequisites are linked, sequenced, and soft-prompted (§6.2); the lesson still works standalone via a primer |
| 3 | **Why, not just what** | Rules stated as arbitrary facts to memorise | Rationale in one sentence, disconnected from the rule | Why given for the main rules; some rules unexplained | Every major rule carries its consequence ("if you get this wrong, X fires/leaks/expires") | Why is tied to a concrete failure the learner can see in DevTools/audit log, and the "what" follows from it |
| 4 | **Worked example before first exercise** | First code is the exercise itself, or an HTML-only snippet; skills appear first in hints/solutions | Runnable blocks precede exercises but are bare definitions, placeholders (`return true`, `needsDPIA = highRisk`) or toy abstractions | A runnable example precedes each exercise family, but it is a spec-given template the exercise copies | Worked example shows inputs → reasoning trace → decision on realistic, novel-shaped data | Worked example is a complete case (facts → rule → decision → consequence), then the exercise changes one load-bearing fact |
| 5 | **Misconceptions named and corrected** | Misconceptions only implicit in distractors | One misconception named; rest left to guessing | Main misconceptions named and corrected in prose, but not tested | Named misconceptions are probed by quiz/exercise, including the "plausible but wrong" variant | Each named misconception has a correction *and* a discriminating test that catches the specific error (see §3) |
| 6 | **Feedback explains why wrong options fail** | `? ` restates the correct answer only, or is missing/vacuous ("any reasonable mapping") | `? ` gives the right principle, no per-distractor refutation; hints leak the algorithm | `? ` refutes most distractors; hints give approach, not exact code | Every `? ` refutes each tempting wrong option by name (§3.1); hints escalate in 3 tiers (§3.2); failure feedback names the misconception | Feedback diagnoses the learner's specific error, points to the re-read target, and distinguishes near-miss from fundamental miss |
| 7 | **Transfer, not recall** | Exercises copy the worked example, warm-ups are one-comparison predicates, drills reproduce a table/order verbatim | Capstone composes warm-ups on spec-given inputs; no novel facts, no broken code, no state/race | At least one exercise requires combining ≥2 rules on novel inputs | ≥1 exercise is a novel decision, debugging, race/state, or partial-grant case with flags the learner must derive, not receive pre-digested | Every exercise family includes a held-out-style variant (unseen string, payload, state, or regime) that cannot be passed by pattern-matching the example |
| 8 | **Realism of examples** | Invented protocol formats, alias ids, toy placeholders presented as real (`vendor1:…`, `deadbeef`, `abc`); invented numbers (entropy bits, "80% of the world") | Real syntax, but inputs are single booleans where the domain is per-category/per-vendor | Real-shaped inputs; occasional simplification labelled as such | Real-shaped strings/payloads (numeric vendor ids, `~`-joined GPP, OpenRTB fields); simplifications labelled; house conventions labelled as conventions | Examples are indistinguishable in shape from real traffic, with dated, sourced, qualified claims where the domain moves fast |
| 9 | **Sandbox / lab / review integration** | No lab, sandbox, DevTools or forward link in the lesson; blank "Lab " references | Only a stage-adjacent lab exists; lesson never says so, or the lab tests a different skill | Lesson names the following lab and one DevTools/sandbox observation | Lesson drives the sandbox (preset or explicit lever + expected outcome) and the following lab exercises the same skill in the same shape | Sandbox task, lab, and review items all exercise the same decision, and a miss in one surfaces in the others (§6) |

### Pass bar (hard gate)

- **Criterion 1 (objectives-match), 6 (feedback) and 7 (transfer) must
  each score ≥ 4.** No lesson ships below 4 on any of these three.
  This is the definition of "ships" for a Q-rewrite: a lesson that
  passes `npm run verify` but scores 3 on feedback or transfer does
  not ship.
- Every other criterion must score ≥ 3, and no hard rule in §2–§6 may
  be violated, even if the numeric gate passes. A hard-rule violation
  (leaked hint, regex-gameable verify, fake protocol data, unassessed
  objective) fails the rewrite regardless of score.
- Report the full 9-vector with file:line evidence in the rewrite's
  handoff, the way #39–#43 did. A rewrite without a scorecard is not
  reviewable.

### Baseline (why this bar matters)

None of the 31 lessons passes the bar as of the 2026-12-21 snapshot.
Feedback and transfer are the binding constraints — most lessons score
2–3 on both. Vectors (1–9 order above):

| Track | Lesson vectors |
|---|---|
| web (#39) | web1 `4,2,4,4,3,2,3,3,1`; web2 `3,2,4,4,4,2,2,3,1`; web3 `3,2,4,4,4,2,2,3,1`; web4 `4,2,4,4,3,3,3,4,3`; web5 `3,2,4,4,5,3,2,4,1` |
| law (#40) | law1 `3,2,4,3,4,4,3,3,1`; law2 `3,2,4,2,4,4,3,3,2`; law3 `4,2,3,3,4,4,4,4,2`; law4 `2,1,3,2,3,3,2,2,1`; law5 `4,2,4,4,4,4,4,4,1` |
| eng (#41) | eng1 `4,2,4,4,4,2,3,4,4`; eng2 `3,2,4,4,4,2,3,3,2`; eng3 `4,2,4,4,4,2,3,3,4`; eng4 `3,2,4,3,4,2,2,3,2`; eng5 `3,3,4,3,4,2,2,3,2`; eng6 `4,3,5,2,5,2,4,4,4` |
| adtech (#42) | adtech1 `3,2,4,4,4,4,2,3,2`; adtech2 `3,1,4,3,4,3,2,2,1`; adtech3 `3,2,4,3,4,4,2,2,1`; adtech4 `2,2,3,3,4,3,2,3,1`; adtech5 `2,1,3,2,3,3,2,2,1` |
| audit (#43) | audit1 `3,2,3,3,4,3,2,2,2`; audit2 `4,2,4,3,4,3,3,3,3`; audit3 `2,2,4,2,4,3,1,2,2`; audit4 `3,2,3,2,4,2,3,2,4`; audit5 `3,2,4,3,4,3,3,2,3` |
| japan (#43) | japan1 `3,2,4,1,4,3,2,3,2`; japan2 `3,2,4,2,5,3,3,3,2`; japan3 `3,2,4,2,4,3,3,3,2`; japan4 `3,2,4,2,4,3,2,3,2`; japan5 `2,2,4,3,4,3,1,3,3` |

The shared failure pattern is not prose quality — why/misconceptions
are often 3–5. It is assessment and feedback: correct-only `? ` lines,
single hints that give the algorithm, recall warm-ups, and lessons
that never drive the sandbox or name their lab. Fix those first.

---

## 2. Required lesson anatomy

Every rewritten lesson follows this order. A section that does not
apply must be omitted deliberately, with the reason in the handoff —
not silently dropped.

1. **Header.** `@@lesson` (immutable id), `@@concepts`, then
   `@@objectives` (≥ 2 objectives, observable verbs — "Classify",
   "Decide", "Diagnose", "Draft" — never "Understand"/"Explain" alone),
   before the first `@@text`. Every objective must be traceable to an
   assessment (§4.1).
2. **Prerequisites.** The first `@@text` opens with a
   `## Prerequisites` subsection naming each required lesson/lab and
   concept, marking required vs. optional, before any of them is used.
   Until a `@@prereq` parser marker exists (see §6.1), use this
   `@@text` subsection — do not invent a marker the parser will ignore.
3. **Why it matters.** Before definitions, one concrete failure:
   what fires, leaks, expires, or is unlawfully sent when this is got
   wrong, and where the learner can see it (DevTools Network, Audit
   Log, receipt). If the "why" cannot be made concrete, the lesson is
   teaching a definition, not a skill.
4. **Worked example BEFORE the first exercise.** At least one runnable
   example, on realistic-shaped input, showing the reasoning trace —
   inputs, the rule applied, the decision, the consequence — not a bare
   function definition, not a placeholder (`return true`,
   `needsDPIA = highRisk`), and not a commented-out stub. Prose after
   the example must add consequence and qualification; it must not
   restate the example line-for-line (the #39 pattern: runnable blocks
   at the top, then the same content as prose). The first exercise
   must change at least one load-bearing fact from the worked example.
5. **Named misconceptions with corrections.** Each misconception is
   stated as a claim ("Consent once = consent forever", "A hash is
   anonymous", "GPC is a global override") followed by the correction
   and the reason. Every named misconception must be probed by at
   least one quiz, drill, or exercise (§1, criterion 5).
6. **Body / decision content.** Teach the rule, its scope, and its
   limits. House conventions (e.g. a visible "GPC Signal Honored"
   badge, default-denied framing) must be labelled as conventions, not
   stated as requirements. Unverified claims keep their unverified
   flag in every restatement, including summaries — a summary that
   drops the caveat is a defect (japan1 Art. 29).
7. **Scenario application.** At least one scenario that requires a
   *decision* on novel facts across ≥ 2 dimensions (regime × purpose,
   state × age × purpose, consent × freshness × browser support,
   evidence quality × impact). Inputs must not pre-digest the
   judgment: the learner derives flags (anticipated recipient?
   disclosure sufficient? purpose exceeded?) from the facts, rather
   than receiving `recipientMatches: true` handed to them.
8. **Assessment blocks** (quizzes, drill, flashcards, exercises) per
   §3–§4, interleaved after the content they assess, not dumped at
   the end if the content is long.
9. **Forward link.** The lesson ends by naming the following lab
   (by number, e.g. "Lab 3"), what it will exercise, and one concrete
   sandbox/DevTools action with the expected outcome (§6.1). Blank
   "Lab " references and wrong numbers (eng6 citing Lab 1 for Lab 13)
   are defects. Fast-moving lessons then end with the
   `## Sources & check date` footer.

---

## 3. Feedback rules

Feedback is where most current lessons fail (criterion 6 is 2 in
most tracks). "The explanation exists" is not the standard.

### 3.1 Quiz and drill `? ` explanations

- Every quiz `? ` explanation must state **why the correct answer is
  correct and why each tempting wrong option is wrong**, naming the
  specific error in each distractor (wrong layer, wrong regime, wrong
  threshold, keyword-match, absolute overclaim). A `? ` line that
  restates the correct idea only — the dominant pattern in #39–#43 —
  fails. A distractor that is merely implausible/absurd does not need
  a refutation, but then it is not a distractor: replace it (§5).
- Drills keep `= ` answers and a `? ` explanation; the `? ` must
  address plausible wrong completions (e.g. a partial list, a
  table-order recitation) and say what would make the answer
  insufficient, not just repeat the answer.
- Exercise test labels must name the misconception or the re-read
  target on failure, not just `expected X, got Y` or a label that
  reveals the key outright. The runner currently shows only
  expected/got (#41 F7, #44 F6) — a rewrite must write labels as if
  they will be the *only* feedback, and the platform task that
  surfaces per-test explanations must not be treated as optional.
- Feedback must not accept "any reasonable mapping" or grade on
  non-empty presence (evidence, citation, reason, `tcString`) —
  presence is not quality (§4.3).

### 3.2 Hints escalate in three tiers

Every `@@hint` is authored as three labelled tiers:

- **Tier 1 — concept.** Remind the learner of the rule or concept
  that applies. No code shape, no predicate, no algorithm.
- **Tier 2 — approach.** The order of operations or the cases to
  split on. No exact expression, no template literal, no complete
  algorithm.
- **Tier 3 — code.** A fragment or near-solution, revealed only
  after Tiers 1–2 have been tried (second failure / second reveal).

**Tier 1 must never leak the solution.** Hints that give the exact
return expression, the literal boolean, the full algorithm, or the
threshold/order verbatim are the #39–#43 norm (e.g. eng6's two hints
giving the same `isFirstParty` algorithm, adtech1's decoder hint) and
are prohibited in Tiers 1–2. A single-hint block that reveals Tier 3
on the first click fails, even if the three tiers are present as
text — the reveal mechanism must gate them (§6.3). Where the current
UI reveals the whole `@@hint` at once, the rewrite records the
platform dependency in its handoff instead of downgrading to one
leaking paragraph.

### 3.3 Load-solution gating

Lesson exercises must not offer unconditional "Load solution" then
"Run tests" → pass. Mirror the lab rule: reference solutions are
gated behind at least one failed attempt (and, for labs/projects,
behind `done`). A pass obtained by loading the solution must be
recorded as solution-assisted, distinct from a first-try pass
(§6.3). Content rewrites must not write exercises whose only
distinguishing feature from the worked example is the solution
itself.

---

## 4. Assessment rules

### 4.1 Objective coverage

- **No recall-only quiz as the sole check for any objective.** Every
  objective needs at least one assessment that requires applying the
  rule to facts the prose did not state: an exercise, a scenario
  drill, or a lab. Quizzes alone may check recognition; they may
  never be the only evidence an objective was met.
- Objectives that name a regime, signal, or API (Australia, Korea,
  GPP, Art. 9, DPIA, ITP 2.1 vs 2.2, Permissions-Policy, `ad_user_data`)
  must each appear in at least one graded item. If a topic is taught
  but deliberately unassessed, remove it from the objectives.
- **Starters fail by TODO throw.** Every exercise starter ships
  `throw new Error("TODO …")` (or an equivalent guaranteed failure);
  `scripts/verify-all-lessons.mjs` pins this. A starter that already
  passes part of the test suite (Lab 5's pattern) is a defect.
  Solutions must pass all tests, and tests must use
  JSON-serialisable expectations with `check(actual, expected, label)`.
- Tests must include negative and edge cases, not only the happy
  path: null/forged receipt, partial grants, boundary values
  (`>` vs `>=`), unknown region, late update, second call. A test
  suite that only re-asserts the worked example proves memorisation.

### 4.2 Exercise mix

- No lesson ships with only build-from-spec predicate warm-ups.
  Every lesson needs at least one exercise that is a **debugging,
  race/state, or novel-decision** case: broken code to diagnose
  (mutating input, truthy check, double-fire), a state transition
  (accept during route change, multi-tab, stale receipt), or a
  decision on facts not given in the worked example. The audits found
  zero such exercises across 18 eng exercises and 31 lessons in
  general; the pattern is the defect.
- The second exercise must **extend, not repeat**, the first: a
  second `isFirstParty` copy, a duplicate DSAR lookup
  (`routesForType` vs `routeDsar`), or a warm-up chain whose capstone
  merely composes the warm-ups does not count. Delete duplicates.
- Granularity must match the domain. Consent is per-category, GPC is
  per-state/regime, identity ranking is consent × freshness ×
  browser support, receipt handling is per-category with signature
  verification failing closed. A scalar `anyGranted` / `forward`,
  a state-blind `resolveGpcSignals`, a ranking that ignores consent
  for the top rungs, or a single boolean where the objective promises
  per-signal behaviour is a teaching bug, however well the tests
  pass.
- Exercises must not contradict their own prose. A resolver that
  hard-codes `mustHonorGPC: true` for every comprehensive state while
  the prose says recognition is phased in (law3), a consent validator
  missing freely-given/informed while the prose requires five
  conditions (law1), or an edge gate that forwards on any grant while
  the spec says "only categories explicitly granted" (adtech3) fails
  review even if starter/solution/tests are internally consistent.

### 4.3 Lab and project verification

- **No regex-gameable verify.** A lab/project verify that passes on
  a single token (`skeleton`, `pushState`, `minHeight`), a class-token
  count, a digit-only timer, or a fixed phrase, without executing
  behaviour, is prohibited. If static analysis is genuinely the
  point, say so in the lab text and grade a *behavioural* proxy
  (compare Accept vs. Reject properties, inspect the whole close
  handler — not just `data-action="close"` tags, strip string
  literals as well as comments). Lab 2, Lab 12 and Project 2 as
  currently written are the counterexamples.
- Verify **sequence and granularity, not existence.** "Any update
  grants any signal and any denied-all update exists somewhere" is
  not a dispatcher (Lab 7); "accept only checked on
  `analytics_storage`" is not Consent Mode (Project 3). The final
  state and the per-signal outcome must be asserted.
- Verify must **execute learner code** against discriminating cases,
  including traps: first-party URL with the same provider name,
  protocol-relative URL, missing URL, Purpose 1 without vendor
  consent, LI-only purposes, GPC in France (inert) vs. California
  (honoured), stale receipt, JP Art. 31 matching vs. plain external
  send. Return values must be observable: a label-only `serverRoute`
  that returns a string cannot prove ANONYMIZE stripped the IP
  (#44 F7). Grade rationale by content, not by `reason.length > 0`
  or any non-empty `tcString`.
- Labs/projects must not grade a rule the lessons/review bank
  reject. The canonical counterexample: Lab 4 and Project 1 grade
  universal 12-month expiry while `review.tsx` f14/q18 correctly
  state age alone does not expire EU/UK consent (12 months is a US
  opt-out re-ask window). The 400-day checkpoint that calls a
  receipt "inside the 12-month window" is wrong twice over. Cross-
  check every lab claim against the review bank and the teaching
  lesson before shipping.
- Hints for labs/projects follow §3.2 (three tiers, no Tier-1 leak);
  `verify()` failure labels follow §3.1. Lab 14 + `verify-lab14.mjs`
  (shared solution, starter fails, no duplicate copy) is the model
  for lab verification; `verify-all-lessons.mjs` covering only
  lesson markdown is a known gap — a Q task that lands a lab/project
  rewrite must add or extend its guard, not rely on lesson verify.

### 4.4 Review bank

- Answer position must be balanced (current bank: 54 of 60 answers
  at index 1 — answering "second option" scores ~90%). Distractors
  must be plausible and detail-bearing; the correct option must not
  be the only one naming the keyword, the longest, or the only
  non-absolute option (16/19 adtech quizzes, #42 F6).
- No duplication: the same fact must not recur as flashcard and quiz,
  and lesson flashcards must be deduplicated against the bank when
  merged. Flashcards that are definition/name/list prompts only are
  insufficient — scenario/application cards are required (§2.7
  style).
- Quiz, exam and drill must feed the spaced-repetition loop, not just
  flashcards (§6.4). A quiz miss that only increments a lifetime
  counter is not review.

---

## 5. Anti-slop rules

These are the failure modes the audits kept finding under different
names. Each is a hard fail on review.

1. **No restating prose as a quiz.** The stem must present facts not
   in the prose, and the correct option must not be a verbatim
   sentence from the text. If deleting the prose would leave the
   quiz unchanged, the quiz is restatement. Prose must likewise not
   restate runnable blocks line-for-line (§2.4).
2. **No keyword-stuffing answer keys.** Severity, scores, or verdicts
   graded by which keywords appear in a title, or by paired
   substrings, reward stuffing, not judgment (audit1 `isCritical` /
   `scoreFinding`; audit4's paired-claim scorer is closer but still
   substring-gameable — add coherence/negative tests). Grade evidence
   quality, timestamp, initiator, impact and context, with
   counter-examples: keyword present but no artifact; "reject" that
   is parity-compliant. Unknown types must not silently default to
   Low.
3. **No fake or alias protocol data.** Vendor ids are plain numbers
   (no `vendor-42` / `vendor\d+` aliases — Lab 8 uses numeric 347);
   purposes are 1–11 (purpose 0 is not valid); TCF strings are real-
   shaped and decoded segment-by-segment, GPP strings are raw
   `~`-joined Fibonacci base64url with header/section checks, USP
   strings are decoded over `1YNN`/`1YYN`/`1YNY`/`1XNN`; bid requests
   are OpenRTB-shaped, not `{ cookieId: "abc", emailHash: "deadbeef" }`.
   A decoder exercise on an invented `vendor1:1,2;tc:9` format does
   not assess "Decode a TC string" (adtech1). House conventions
   must be labelled as conventions (§2.6).
4. **No invented or mislabelled numbers.** No unsourced statistics
   ("~20 laws", "80% of the world"), no invented entropy models, no
   DJB2 hash presented as SHA-256, no `Math.random` id presented as
   UUIDv4. Every quantitative claim is sourced, dated, or labelled
   a simulation.
5. **No tautologies or placeholders presented as logic.**
   `sandboxPosture` returning "allowed" on both branches,
   `hasDuties() { return true; }`, `canRepurpose() { return false; }`,
   `needsDPIA = highRisk` — these teach nothing and must be replaced
   with a real decision or deleted.
6. **No duplicate teaching.** The same algorithm in two exercises,
   the same lookup in two exercises, the same history in two
   lessons (adtech4/adtech5 Sandbox history), the same fact as
   flashcard and quiz — merge, extend, or delete.
7. **No categorical overclaims against the lesson's own guardrails.**
   A quiz that says no DPA is unlawful "regardless of vendor
   location" while the text qualifies by location (audit2), a
   resolver that universalises a phased-in rule, or a summary that
   drops an unverified flag — the exercise, not the prose, is what
   learners encode, so the exercise loses.

---

## 6. Integration rules (from #45)

The sandbox and DevTools already share one state (`SandboxCtx`,
`store.tsx`) with every view, `complianceScan` is snapshot-derived,
and sandbox levers persist — keep those. The gap is control and
honesty: lessons cannot drive the sandbox, mastery is ever-passed,
and review is spaced only for flashcards. Content rewrites and
platform tasks split the work as below; a content-only rewrite does
not claim integration it did not land.

### 6.1 Sandbox and DevTools links

- **Every lesson names its following lab by number and gives one
  concrete sandbox/DevTools action** — which lever to set (region,
  GPC, policy version, notice, ad-matching), what to watch (Network
  snapshot, Audit Log scan), and the expected outcome. Prose that
  merely mentions DevTools does not count; japan5's prose prompt is
  the current minimum, not the model.
- **Presets are the target mechanism.** A `@@sandbox` preset marker
  (e.g. JP, notice off, matching on) rendered as a "Try it in the
  sandbox" button that sets the existing sandbox levers and reopens
  the right pane is specified in #45. Until the parser/UI lands,
  rewrites express the preset as the explicit lever instructions
  above and record the dependency. Seed presets when the marker
  lands: japan5 (JP), eng1 (EU, no consent), adtech4 (US + GPC),
  eng2 (policy-version bump).
- Sandbox exploration must not be silently uncredited: either it
  feeds a visible signal (completed sandbox task per lesson) or the
  lesson states plainly that it is exploratory. Never imply mastery
  from having looked at the pane.

### 6.2 Prerequisites: soft, not locked

Preserve the product decision that nothing is locked
(`Home`: "Nothing is locked"; `openItem` navigates unconditionally).
When a learner opens an item whose immediate curriculum predecessor
is not done, show a non-blocking "Recommended first: X — Continue
anyway / Go to X" prompt. This surfaces the learn → apply → build
spine without gating progress. The `## Prerequisites` subsection
(§2.2) is the content half; the prompt is the platform half.

### 6.3 Honest completion and first-try

- Ever-passed mastery is kept for back-compat, but first-try is
  tracked alongside it (quiz `firstTryCorrect`, exercise
  solution-assisted flag) and shown. A quiz that can be remounted
  and retried until correct, a drill that reveals its explanation
  on failure and retries unlimited, and an exercise passable by
  unconditional "Load solution" do not demonstrate understanding —
  the Home claim "you can't click your way through" must not be
  made until these are gated (§3.3).
- The certificate requires labs + projects **and** lesson mastery,
  and its claims must be truthful: include Japan/APPI coverage
  (Lab 14, Project 5) and drop blanket "All exercises verified by
  real code execution" wording unless first-try gating has landed.

### 6.4 Review feeds mastery

- Missed quiz/exam/drill items are requeued within the session and
  weighted by weak topics (misses derived from existing `quizStats`),
  not just recorded. Weak-topic buttons route to **drill**, not
  flashcards. The flashcard Leitner loop (intervals 0/1/3/7/16/35d)
  is the model; extend the same due/missed discipline to the other
  modes instead of cycling the bank in order.
- Self-graded "Knew it" flashcard promotion and fuzzy drill matching
  (containment / ≥60% token overlap) stay, but must not be treated
  as first-try evidence for mastery.

### 6.5 Do not re-implement what is landed

Already landed and out of scope for Q rewrites: persisted sandbox
levers under `consentlab.progress.v1`, snapshot-derived
`complianceScan`, internal `trackerStatus` staleness enforcement,
`@@objectives` rendering, Lab 2 / Lab 7 live sandbox coupling.
Rewrites build on these; they do not re-derive them.

---

## 7. Per-lesson rewrite checklist

Copy this checklist into the rewrite's working notes and tick every
item with a file:line pointer. An unticked item is a finding, not a
deferral, unless the handoff names the blocking platform task.

**Objectives and coverage**
- [ ] `@@objectives` ≥ 2, observable verbs, before first `@@text`
- [ ] Every objective mapped to ≥ 1 discriminating assessment
      (quiz + drill + exercise/lab); no recall-only sole check (§4.1)
- [ ] No objective names a regime/signal/API that is never graded

**Anatomy (§2)**
- [ ] `## Prerequisites` first, required vs. optional, before first use
- [ ] Why-it-matters failure stated before definitions
- [ ] Runnable worked example before first exercise; reasoning trace,
      realistic input; first exercise changes a load-bearing fact
- [ ] Prose does not restate runnable blocks; no bare-definition /
      placeholder blocks presented as worked examples
- [ ] Misconceptions named, corrected, and each probed by an assessment
- [ ] ≥ 1 novel scenario application (≥ 2 dimensions; flags derived,
      not pre-digested)
- [ ] House conventions labelled as conventions; unverified flags
      survive every restatement, including summaries
- [ ] Forward link: following lab by number + sandbox/DevTools action
      with expected outcome; no blank "Lab " reference
- [ ] Fast-moving lesson: `## Sources & check date` footer present

**Feedback (§3)**
- [ ] Every quiz `? ` refutes each tempting wrong option by name
- [ ] Every drill `= ` + `? `; `? ` addresses plausible wrong
      completions
- [ ] Exercise test labels name the misconception / re-read target
- [ ] Every `@@hint` has Tier 1 / Tier 2 / Tier 3; Tier 1 leaks
      nothing; reveal gates tiers (or platform dependency recorded)
- [ ] Load-solution gated behind a failed attempt (§3.3)

**Assessment (§4)**
- [ ] Starters throw `TODO`; solutions pass all tests
- [ ] Tests include negative/edge cases (null/forged, partial,
      boundary, unknown, late, second call)
- [ ] ≥ 1 debugging / race-state / novel-decision exercise; second
      exercise extends the first (no duplicates)
- [ ] Granularity matches the domain (per-category, per-state,
      consent × freshness × support); no scalar/any-grant shortcuts
- [ ] No exercise contradicts its own prose
- [ ] Lab/project verify executes behaviour, asserts sequence +
      granularity, grades rationale by content, and matches the
      review bank and teaching lesson

**Anti-slop (§5)**
- [ ] No quiz restates prose verbatim; correct option not keyword-only
- [ ] No keyword/substring answer keys; evidence-quality grading
- [ ] Real protocol data only: numeric vendor ids, purposes 1–11,
      real-shaped TC/GPP/USP, OpenRTB-shaped requests
- [ ] No invented/mislabelled numbers; no tautology placeholders
- [ ] No duplicated teaching (exercises, lessons, flashcard/quiz)

**Integration (§6)**
- [ ] Sandbox/DevTools task names lever + expected outcome
- [ ] Prerequisites stated in-lesson; platform soft-prompt dependency
      noted if not landed
- [ ] Review items for this lesson are scenario-level, deduplicated,
      answer-position balanced

**Verification**
- [ ] Self-scorecard: full 9-vector with file:line evidence;
      criteria 1, 6, 7 ≥ 4; no other criterion < 3; no hard rule
      violated
- [ ] Grep sweep: no blank `Lab `, no `vendor\d+`, no purpose 0, no
      universal 12-month / GPC claims outside their qualified senses
- [ ] `npm run build` green and `npm run verify` green
- [ ] Manual pass: open the lesson, run its exercise, toggle sandbox
      region buttons, watch the Audit Log; confirm the forward-link
      lab still passes with the rewritten lesson's model

---

## 8. Enforcement

- `npm run build` and `npm run verify` are necessary, never
  sufficient. `verify-all-lessons.mjs` checks grammar, one-correct,
  explanations, starter/solution execution — it does not measure
  feedback depth, objective alignment, or lab/review honesty. A
  green run never overrides a failed checklist item.
- Every Q-rewrite task ships its §1 scorecard and §7 checklist in
  its handoff. Reviewers score the *file*, not the handoff's claims.
- Lab/project/review rewrites must add or extend a guard in the
  `verify-lab14.mjs` pattern (solution passes, starter fails,
  discriminating traps) before the rewrite is considered verified.
- Cross-lesson consistency is part of the standard: 12 months
  (US opt-out re-ask only), GPC (state/regime-gated, inert in
  EU/JP), TCF 2.4 (not 2.2), vendor ids (numeric), and US sensitive
  data (Right to Limit, not a general opt-in) must read identically
  in every lesson, lab, project, and review item that touches them.
  A rewrite that fixes one copy and leaves the others has not
  fixed the defect.

## 9. What this standard does not do

- It does not re-litigate Phase-2 legal accuracy or re-verify
  fast-moving sources; it requires dated, flagged, linked claims
  and flags new contradictions for the legal/source tasks.
- It does not change the curriculum spine, lesson ids, engine gate
  order, or the nothing-locked navigation decision.
- It does not claim the current 31 lessons pass. As §1's baseline
  shows, they do not. The standard exists so the Q-rewrite tasks
  that follow have one bar to meet instead of 31 separate judgments.
