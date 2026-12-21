# 02 — Curriculum Audit

Source: audit task #2 (all 31 lesson files + `curriculum.ts`, `lessonIndex.ts`,
`review.tsx`, `labs.tsx`, `projects.tsx`, `verify-all-lessons.mjs`), cross-checked
against research task #5 where they overlap, and the on-disk `@@lesson` headers.
Nothing here was re-inspected by the planning task; where #2 and #5 disagree in
emphasis, both are noted.

## 1. Method and limits

- **Scores are #2's qualitative 1–5 pedagogical judgments** (5 = explicit outcomes,
  precise/current content, varied practice, explanatory feedback; 3 = coherent/useful
  but implicit outcomes or limited depth; 1 = unusable). They are **not legal opinions**
  and not measured learning outcomes. No lesson has a dedicated, measurable
  learning-objectives block; opening promises and README stage outcomes are implicit
  substitutes.
- Q/D/F/E = quiz / drill / flashcard / exercise **blocks** (not individual flashcards).
  Every lesson has exactly one flashcards block. All 31 have 3 quizzes, 1 drill, 1
  flashcard block, 3 exercises, except: law2 and eng6 (4/2/1/3), and all five Japan
  lessons (4/2/1/1). Aggregate: **100 quiz, 38 drill, 31 flashcard, 83 exercise blocks**
  — independently confirmed by baseline #1.
- Lab/project completeness in §3 was source-structure inspection (#2); execution was
  not run in #2's read-only worktree (it was run for Lab 14 only, by #1).
- #2's web search was unavailable; fast-changing legal claims are triage for the
  source re-verification in `03`/`06`, not legal conclusions.

## 2. Every lesson (31)

"Priority" is this plan's sequencing (P2 = curriculum phase, see `06`), not #2's score.

### Track: web — Foundations

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `web/web1_cookie_anatomy.md` | web1 | 3/1/1/3 | 3 | Clear runnable attribute examples, misconception framing; recall-heavy feedback. **Fact error:** session cookies end with a browser session, not necessarily a tab (lines 27, 71). | P2 — factual fix |
| `web/web2_storage_apis.md` | web2 | 3/1/1/3 | 4 | Strong: quota failures, versioning, tampering, multi-tab state; explicit caveats on client hashes. | — (maintain) |
| `web/web3_tracking_techniques.md` | web3 | 3/1/1/3 | 4 | Strong taxonomy and misconception correction (fingerprinting needs no storage); practical classifier. | — (maintain) |
| `web/web4_requests_and_leaks.md` | web4 | 3/1/1/3 | 4 | Concrete network pipeline; CSP/referrer/preconnect scenarios; testable checker. | — (maintain) |
| `web/web5_fingerprinting_itp.md` | web5 | 3/1/1/3 | 2 | Engaging entropy/CHIPS content, but overly categorical ITP rules and interaction/expiry claims make this time-sensitive block unreliable; feedback repeats the claims. | P2 — re-verify + qualify |

### Track: law — The Law

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `law/law1_consent_legality.md` | law1_consent_legality | 3/1/1/3 | 3 | Clear affirmative-action/necessity/withdrawal misconceptions; broad guidance, no jurisdictional/case links. One-stop-shop conflated with ePrivacy regime selection (#5 F9). | P2 — source/links + F9 |
| `law/law2_gdpr_principles.md` | law2_gdpr_principles | 4/2/1/3 | 3 | Good minimization/DPIA/transfers distinctions; outcome implicit. "~2 years" evidence-retention claim unsupported (#5 F3). | P2 — retention model |
| `law/law3_us_state_laws.md` | law3_us_state_laws | 3/1/1/3 | 3 | Practical CCPA/CPRA/GPC framing, but **blockers**: sale = monetary only, sell/share "merged", sensitive-PI opt-in, targeted-advertising as CCPA core right, CT/UT-only exercise omits DE/CA minor ages, flat UOOM coverage (#5 F1–F2, F8). | P2 — blocker fixes |
| `law/law4_global_map.md` | law4_global_map | 3/1/1/3 | 2 | Comparative map + geo-logic activity, but three-bucket model and strictest-wins heuristic flatten distinct laws; no objectives/citations. LGPD/PIPL/Canada/Australia/Korea qualifications needed (#5 F7). | P2 — qualify + objectives |
| `law/law5_transfers_schrems2.md` | law5_transfers_schrems2 | 3/1/1/3 | 3 | Teaches consent vs transfer mechanisms and TIA well. **ID is not wired in `curriculum.ts`** (uses `lesson:law5`). DPF rationale garbled; adequacy list omits Ukraine (#5 F10). | P2 — key + F10 |

### Track: eng — Engineering

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `eng/eng1_blocking_architecture.md` | eng1_blocking_architecture | 3/1/1/3 | 4 | Strong misconception-first prior-blocking account; well linked to Lab 3. `text/plain` `src` fetch claim overstated/unverified (#5 F11). | P2 — qualify claim |
| `eng/eng2_consent_state.md` | eng2_consent_state | 3/1/1/3 | 3 | Receipt/versioning/expiry and tamper-evidence practice; client hash-chain examples risk overstating integrity unless server trust boundaries are explicit. | P2 — boundary note |
| `eng/eng3_consent_mode_v2.md` | eng3_consent_mode_v2 | 3/1/1/3 | 3 | Good denied-default/revocation practice; mapping two app categories to four Google signals is a simplification that must be explicit/scenario-specific. "Mandatory-in-spirit", marketing→all-three-ad-signals as a rule (#5 F11). | P2 — flag conventions |
| `eng/eng4_spa_perf_a11y.md` | eng4_spa_perf_a11y | 3/1/1/3 | 4 | Strong production failure modes, accessibility, measurable exercises; good route-lifecycle links. Escape = reject conflicts with dismissal ≠ consent elsewhere (#5). | P2 — reconcile Escape |
| `eng/eng5_gtm_integration.md` | eng5 | 3/1/1/3 | 4 | Useful GTM bypass/default-deny/dataLayer scenarios; CMv2 overlap with eng3 is relevant reinforcement. Category names (necessary/ads) diverge from eng1/eng2 (essential/marketing). | P2 — naming consistency |
| `eng/eng6_embedded_content.md` | eng6 | 4/2/1/3 | 2 | Rich facade/leak examples, but **click-to-load treated too readily as consent**; test assumes provider-name "google-fonts" means self-hosted. | P2 — consent fix |

### Track: adtech — Protocols & Signals

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `adtech/adtech1_tcf_gpp.md` | adtech1_tcf_gpp | 3/1/1/3 | 2 | Rationale for protocol awareness good; examples use fake data, not actual strings. Purpose labels and Purpose 1/10 wrong; no real GPP decoder or version validation; no 13-month TC-string cap (#5 F5). | P2 — redesign with real strings |
| `adtech/adtech2_rtb_identity.md` | adtech2_rtb_identity | 3/1/1/3 | 3 | Data flows and cookie-sync chains visible; immutable filtering exercise. Legal treatment sometimes reduced to one generic consent gate. | P2 — gate nuance |
| `adtech/adtech3_server_side.md` | adtech3_server_side | 3/1/1/3 | 2 | Strong routing practice, but **first-party server cookies "survive ITP"** and non-cryptographic email hash "safe to log" (#2 F3). Server-side ≠ lawful basis or browser exemption. | P2 — blocker fixes |
| `adtech/adtech4_browser_signals.md` | adtech4_browser_signals | 3/1/1/3 | 4 | Clear JS/header GPC and precedence exercises; GPC tightens rather than grants. Stay jurisdiction-aware; GPC "visible confirmation" needs CPPA cite; interest-cohort is defunct API. | P2 — dates/cites |
| `adtech/adtech5_privacy_sandbox_identity.md` | adtech5 | 3/1/1/3 | 2 | Valuable post-cookie taxonomy, but API status/behavior claims age fast; no source/date references. Topics/Protected Audience/Attribution status unverified for Dec 2026 (#5 F6). | P2 — date-stamp + re-verify |

### Track: audit — Auditing

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `audit/audit1_methodology.md` | audit1_methodology | 3/1/1/3 | 4 | Reproducible pipeline, evidence/severity, audit matrix; professional process as executable checks. | — (maintain) |
| `audit/audit2_documents.md` | audit2_documents | 3/1/1/3 | 3 | Useful DPA/ROPA/DPIA framework; risks reducing nuanced documents to boolean fields. | P2 — nuance guardrails |
| `audit/audit3_incidents.md` | audit3_incidents | 3/1/1/3 | 3 | Practical breach/DSAR/cookie-wall scenarios; answer key too compressed for operational/legal complexity. | P2 — expand rationale |
| `audit/audit4_career.md` | audit4_career | 3/1/1/3 | 2 | Career-relevant, but objective unlike other lessons; keyword-based answer scoring can reward shallow responses. | P2 — rescore rubric |
| `audit/audit5_vendor_due_diligence.md` | audit5 | 3/1/1/3 | 3 | Good clause checklist, risk triage, questionnaire tasks; simplifies controller/processor categories. | P2 — legal review of examples |

*Note: #5 did not legally research the `audit/` track; those rows above are #2's
pedagogical audit only. Legal accuracy of audit2/audit5 examples is unresearched —
queued as a re-verification item in `03`.*

### Track: japan — APPI & Consent

| Lesson (file) | ID | Q/D/F/E | Score | Audit note | Priority |
|---|---|---:|---:|---|---|
| `japan/japan1_appi_basics.md` | japan1_appi_basics | 4/2/1/1 | 3 | Excellent distinction among 個人情報 / 個人関連情報 / third-party provision, bilingual vocabulary. **"2026 amendment" claim needs authoritative source/date** (#5 F4). | P2 — downgrade claim |
| `japan/japan2_cookies_tracking.md` | japan2_cookies_tracking | 4/2/1/1 | 3 | Distinctive, practical Art. 31 / 外部送信規律 teaching; high legal specificity, no citations/version controls for fast-changing guidance. | P2 — cite + version |
| `japan/japan3_cross_border.md` | japan3_cross_border | 4/2/1/1 | 2 | Strong pre-consent disclosure exercise; categorical processor/Art. 28 treatment warrants specialist review. Same 2026-amendment claim. | P2 — specialist review |
| `japan/japan4_anonymized_info.md` | japan4_anonymized_info | 4/2/1/1 | 3 | Clear anonymized vs pseudonymized distinction; absolute "only" formulations need scoped exceptions. | P2 — scope absolutes |
| `japan/japan5_japan_aware_cmp.md` | japan5_japan_aware_cmp | 4/2/1/1 | 2 | Valuable capstone decision table; "otherwise/server-side/first-party allow" can conceal separate purpose, transfer, and notice obligations. | P2 — qualify allow branches |

## 3. Labs (14) and capstones (5)

Every registry entry in `labs.tsx`/`projects.tsx` wires `starter`, `verify`, `hint`, and
`solution` with a title/time estimate (#2, structure inspection). Difficulty is #2's
judgment.

| Item | Difficulty | Completeness / assessment quality | Priority |
|---|---|---|---|
| Lab 1 Cookie Taxonomy | Low | Complete; category + EU/US consent checks per tracker. | — (maintain) |
| Lab 2 Dark Patterns | Low–medium | Complete; `darkPatternChecks` on markup/choice symmetry. | P2 — starter Reject/close behavior is the teaching point (UX F7); keep, document intent |
| Lab 3 Prior Blocking | Medium | Complete; false/partial/full consent + essential behavior. | — (maintain) |
| Lab 4 State/Versioning | Medium | Complete; receipt fields, null/stale/expired/fresh. | P2 — see engine E3/E7 (id uniqueness claims) |
| Lab 5 Geo-Logic | Low | Complete; five EU/US configs; largely declarative. | P2 — strictest-wins heuristic framing |
| Lab 6 GPC | Low | Complete; true/false/missing/null; narrow boolean extraction. | — (maintain) |
| Lab 7 Consent Mode v2 | Medium | Complete; default/accept/reject, all four signals; no category granularity. | P2 — granularity caveat (eng3) |
| Lab 8 TCF | Medium | Complete mechanically, but **one case fires Purpose 1 with no vendor consent**; object mocks, not TC-string parsing. | P2 — fix gate + real strings |
| Lab 9 GPP/USP | Medium | Complete mechanically, but **validates only old 4-char USP input, mislabels it as GPP**; conflicts with Project 5 on `1YNN`. | P2 — redesign (GPP sections) |
| Lab 10 Server Relay | Medium–high | Complete; seven routing cases incl. missing signal/anonymize; route labels don't establish authorization/security. | P2 — trust-model caveats |
| Lab 11 Global Scenarios | Low | Complete; six exact-answer classifications; little feedback on wrong choice. | P2 — feedback |
| Lab 12 Architecture/Performance | Medium–high | Complete; six static regex checks — easy to satisfy superficially; does not execute/measure loader behavior. | P2 — add executable checks if feasible |
| Lab 13 Embeds/Facades | Medium | Complete; five scenarios + hardcoding trap. **Provider-name test cannot verify first-party URL.** | P2 — URL/host check |
| Lab 14 Japan Engine | High | Most complete legal scenario verifier: seven flows + domestic matching trap + required rationale. **Verify grades a duplicated copy** (#3 F2). | P2/P3 — dedupe verifier; keep trap |
| Project 1 Mini CMP SDK | Medium–high | Complete; integrates blocking/state/GPC/regional config; largely reassembles Labs 3–6. | — (maintain) |
| Project 2 Dark-Pattern Audit | Medium | Complete; shared dark-pattern rules + timer/cookie-wall/policy-link additions. | — (maintain) |
| Project 3 CMv2 + Revocation | Medium | Complete; default/update/reject/revoke, four signals; overlaps Lab 7. | — (maintain) |
| Project 4 Launch Readiness | Low | Complete as eight-scenario classification (not a code build); per-verdict reasons given. | — (maintain) |
| Project 5 Final Engine | High | Complete 13-case `decide()` across EU/UK/US/CN; **lacks Japan** and has GPC/USP test inconsistencies (`1YNN`, GPC overriding fully-consented EU marketing). | P2 — add JP cases, align GPC/USP |

## 4. Review bank

`review.tsx`: f1–f68 flashcards, q1–q60 quizzes (#5). Core EU/Japan architecture
substantially right (#5). Defects to fix in P2: f2 (category count vs eng1's fifth),
f14/q18 (12-month conflation), f19 (sale/share), f20/q17 (sensitive-PI opt-in),
f27 (Purpose 1/10), f30 (sGTM IP anonymization overclaim), f31 (ANONYMIZE as Google
standard), f33 (PIPL blanket consent), f34 (UK PECR — verify EU–UK adequacy duration),
f43 (LGPD/ANPD overstatement), f45 (UK ARF status). The bank merges with every lesson's
own cards at runtime; fixing a card in one place does not fix a duplicate statement in a
lesson — P2 tasks must grep both.

## 5. Coverage, sequencing, omissions

- **Prior blocking** is strong and early (web4 → eng1 → Lab 3); Consent Mode is correctly
  presented as complementary, not a substitute. Keep.
- **Consent Mode v2** repeats in eng3/eng5, Lab 7, Project 3 — intentional reinforcement;
  only the universal binary category mapping needs flagging as a convention.
- **TCF/GPP currency** is the weakest seam: adtech1 + Labs 8–9 are superficial, no GVL
  refresh/version exercise, and the USP/GPP confusion propagates to Project 5.
- **UK PECR** is named but has no dedicated lesson or detailed cookie rules/exceptions;
  keep separate from UK GDPR and date changes explicitly. (No new lesson queued by
  default — see `00` non-goals.)
- **CCPA/CPRA** coverage is substantial but must be scoped by statute/regulation, not
  presented as one "US" regime; minor opt-in ages differ by state.
- **GPC** is repeated often, but Project 5's "GPC wins globally" contradicts the
  applicable-state-rights framing elsewhere. Distinguish California/other applicable
  state opt-out rights from an optional global product policy.
- **Transfers** (law2/law5, japan3) correctly separate processing basis from transfer
  mechanism; needs scoped examples, citations, and a final integrated flow test.
- **Server-side enforcement** (adtech3/Lab 10) needs trust model, retention,
  subprocessor destination, and hashed-identifier caveats.
- **Japan** is taught after audit (Stage 6) and never integrated into Project 5 — the
  single largest sequencing gap.
- **No explicit lesson-level prerequisites or objectives anywhere**; stages give only
  broad outcomes. P2 adds objectives blocks (grammar extension — see `04` §2).

## 6. Verification limits (why green ≠ correct)

`verify-all-lessons.mjs` enforces grammar, one correct option, explanations, hints, and
executable solutions — it does **not** check factual accuracy, source age, objective
alignment, or feedback depth. Its starter criterion accepts *any* thrown exception
(including a syntax error) as a valid "failing" starter (#2 F6, #3 F5). It also checks
curriculum references both directions, which is what should catch the `law5` key — P2
must confirm that check actually fires before trusting it. Strengthening the starter
criterion and the parser are queued as P6 tooling tasks; curriculum fixes in P2 must
not rely on verify alone.
