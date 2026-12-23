@@lesson audit4_career Building a CMP Career & Portfolio
@@concepts career, portfolio, certs, interviews

@@objectives
- Build portfolio artifacts that prove CMP competence, and answer interview questions with paired specific claims (regime + rule, action + timing) rather than keyword stuffing.
- Choose certifications as signal, not substance, and map the 2026 privacy-engineering role landscape.
- Run a 90-day plan from this curriculum to a demonstrable portfolio piece.

@@text
## Prerequisites

- Required: **audit1–audit3** (evidence, documents, incidents — the portfolio artifacts are made from them) and **law1/law2** (the regimes interview questions probe).
- Optional: **eng2** and **eng3** (state schema and Consent Mode — two of the filter questions name them).
- Forward link: **audit5** is the vendor-diligence capstone for the audit report; **Project 4** closes the track.

## Why it matters

Interviews for privacy-engineering roles are filtered by questions that punish keyword recall: "a marketer insists on firing a pixel before consent *just for A/B testing*" — the candidate who answers "consent, GDPR, block" has said nothing about *why* there is no lawful basis, *when* blocking must happen, or *how* they would verify it. A scorer that awards points for any substring rewards exactly that stuffing. This lesson teaches paired, specific claims — regime *and* rule, action *and* timing — and a human-review step the machine score can never replace.

## Worked example: score two answers, watch the pairs do the work

Run this trace. The second answer contains *every* magic word — and scores less than the first, because its claims are not paired.

```javascript
function paired(a, first, second) {
  return first.some((w) => a.includes(w)) && second.some((w) => a.includes(w));
}
function scoreAnswerSample(answer) {
  const a = answer.toLowerCase();
  const concepts = [
    ["legal basis", paired(a, ["eprivacy", "gdpr"], ["prior consent", "5(3)", "before consent"])],
    ["blocking", paired(a, ["block"], ["before consent", "before firing", "pre-consent"])],
    ["evidence", paired(a, ["har"], ["evidence", "verify", "prove"])],
    ["gpc/opt-out", paired(a, ["gpc"], ["opt-out", "honor", "block marketing"])],
  ];
  return { score: concepts.filter(([, ok]) => ok).length * 25, missing: concepts.filter(([, ok]) => !ok).map(([label]) => label) };
}
console.log(scoreAnswerSample("In the EU, ePrivacy Art 5(3) requires prior consent; we block trackers before consent and audit with HAR evidence; GPC must be honored as opt-out."));
console.log(scoreAnswerSample("consent eprivacy art block audit HAR gpc opt-out prior"));
```

The keyword list earns only the GPC pair: "prior" alone is not a legal-basis rule, and "block" without timing is not blocking. The final exercise adds a coherence check on top of this shape.

You now have the full stack: law (track 2), engineering (track 3), adtech (track 4), and audit methodology (track 5). This lesson converts knowledge into career capital — the portfolio, the certifications, and the interview answers that hire people for privacy engineering roles.

## The role landscape (2026, as checked 2026-12-21)

These are titles commonly listed for this skill set on job boards at the 2026-12-21 check; titles, employers, and demand vary by market — verify current listings before relying on any single title. What is stable is the skill combination, not the label: **Privacy Engineer**, **Consent Management Platform engineer**, **AdTech/Privacy Engineer**, **Compliance Engineer**, **Privacy Analyst → Engineer**, **DPO-track** (legal-leaning), **Vendor Risk**. Demand drivers: every site serving EU/UK/California traffic needs a CMP; every ad stack needs consent plumbing; every DPA audit needs someone who can read both a HAR file and Article 28.

## The portfolio that gets interviews

Build in public, in this order:
1. **ConsentLab itself** — you're building it. Ship it, write the architecture doc, record a demo. A working CMP engine with an audit log is a portfolio piece no certificate matches.
2. **An audit report** — pick a real (or synthetic) site, run the audit1 pipeline, publish a redacted findings report with severity + evidence. This is the single most convincing artifact for privacy engineering roles.
3. **A CMP integration guide** — "How to integrate Consent Mode v2 + GPC + TCF in a Next.js app" — a technical blog post that proves you can teach it.
4. **Open source** — a small consent library or an audit harness (your sweep harness pattern!) with tests. Green CI on a privacy tool is a signal.

## Certifications (signal, not substance)

- **IAPP CIPP/US** (US privacy law) and **CIPP/E** (European) — the recognized baseline for privacy professionals; CIPM (management) later.
- **IAPP CIPM**, **CIPP/M**, **FIP** (finance), **CIPP/CDGA** (health) — specializations.
- **OneTrust/Usercentrics cookie-banner certifications** — vendor-specific, useful for CMP-vendor jobs.
- Certs open doors; the portfolio closes them. Never lead with certs in an interview — lead with the audit report.

## Interview questions that actually filter

- "A marketer insists on firing a pixel before consent 'just for A/B testing.' Walk me through your answer." (Tests: law1/law2 — no lawful basis pre-consent in EU; propose consent-gated testing instead.)
- "How would you verify a CMP is actually blocking trackers?" (Tests: audit1 — cold-load Network audit, HAR evidence, CSP report-only.)
- "Design the consent state schema." (Tests: eng2 — categories, version, consentId, tamper-evidence.)
- "What happens when GPC is true?" (Tests: adtech4/law3 — honor as opt-out, block marketing pre-banner. A visible confirmation is a house convention / best practice, not a verified California requirement — do not present it as one.)
- "Explain Consent Mode v2's four signals." (Tests: eng3.)
- "How do you handle a DSAR about cookies?" (Tests: audit3 — receipts, ROPA query, retention enforcement.)

## The 90-day plan

- **Days 1-30**: finish all tracks here; build the audit report artifact; start CIPP/E or CIPP/US study.
- **Days 31-60**: contribute to an open-source CMP or privacy tool; write the integration guide; run 3 mock audits on real sites.
- **Days 61-90**: pass a cert exam; publish the portfolio; apply to privacy engineer roles with the audit report as the lead artifact.

## Scoring an interview answer: paired evidence, not keyword hits

A scorer that awards points for any substring — `consent`, `art`, `block`, `HAR` — rewards keyword stuffing: an answer can list every magic word, say nothing, and score 100. The final exercise below therefore scores **paired, specific** claims instead: a legal-basis point needs a regime *and* a specific rule (prior consent / Art. 5(3)); blocking needs an action *and* timing (before consent / before firing); evidence needs an artefact *and* a use (HAR + verify/prove); GPC needs the signal *and* its effect (opt-out / honor). Repeating one keyword four or more times caps the score at 25 and flags stuffing. Even then, the machine score is a *prompt for human review*, never a verdict: a human checks that the pairs cohere, that the candidate can defend them under follow-up questions, and that they are not reciting this lesson. That distinction — triage vs judgment — is the same one audit2 and audit5 draw for DPA checklists, and it is what interviewers are actually testing.

## Mindset

The best privacy engineers are **translators**: they speak law, code, and marketing fluently. Every time a concept confuses you, that's the next bridge to build — not a sign you're behind. The audit log in your sandbox is the same discipline professionals use: *record everything, prove everything, assume nothing.*

@@quiz
What is the single most convincing portfolio artifact for a privacy engineering role?
* A published audit report with severity-rated findings and evidence
- A list of certifications
- A LinkedIn post
- A resume bullet point
? An audit report proves you can run the pipeline and produce admissible evidence — the skill itself. A certification list signals interest, a LinkedIn post signals activity, and a resume bullet is an assertion; none of the three shows a finding graded from a HAR. Certs open doors; the report closes them.

@@quiz
A marketer wants to fire a pixel pre-consent "for A/B testing" in the EU. The correct answer is:
* No lawful basis pre-consent — propose consent-gated testing (only consenting users in the experiment)
- Fine, A/B testing is exempt
- Fine if the pixel is first-party
- Fine if it's anonymized IP
? ePrivacy requires prior consent for non-essential storage/access; there is no A/B-testing exemption, and "first-party" or "anonymized IP" does not create one — both still store/access information on a device. Consent-gated experiments (only consenting users in the experiment) are the compliant pattern. Picking any exemption distractor confuses a testing *goal* with a legal *basis*.

@@quiz
The IAPP CIPP/E certification covers:
* European privacy law (GDPR/ePrivacy foundations)
- US state law only
- Ad tech bidding
- Network security
? CIPP/E is the IAPP's European privacy certification (GDPR/ePrivacy foundations). CIPP/US covers US state law — a different jurisdiction, so it cannot stand in for European law; ad-tech bidding and network security are not privacy-law scope at all. Certs are signal; the portfolio is proof.

@@drill
Name the four portfolio artifacts recommended for a CMP career, in order (CMP engine, audit report, integration guide, open source).
= ConsentLab/CMP engine, audit report, integration guide, open source
= working CMP, audit report, blog guide, OSS tool
? The four: ship the CMP engine, publish an audit report, write an integration guide, contribute open source. The point is variety of proof — an engine shows code, a report shows judgment, a guide shows communication, and a contribution shows collaboration; a stack of certifications alone shows none of those.

@@flashcards
A role consolidates law, code and audit skills for consent systems. What is that title? :: Privacy engineer: the role that consolidates law, code and audit skills for consent systems. The title signals the hybrid — neither a lawyer nor a pure developer, but the person who makes consent enforceable in code.
You want the recognized baseline European privacy certificate from IAPP. Which one is it? :: IAPP CIPP/E: the recognized baseline European privacy certificate. It is the entry-level European credential — the baseline, not proof you can audit a site.
You want the US-focused IAPP privacy certificate. Which one is it? :: IAPP CIPP/US: the US-focused privacy certificate. Choose it for US state-law work; CIPP/E covers the European side — the two are not interchangeable.
A certificate alone does not prove you can audit a site. What portfolio artifact outweighs any certificate? :: A published audit report: a real finding, with evidence and citation, outweighs any certificate. Certificates attest study; a published report attests practice.
You want to A/B test a new banner, but only consenting users should be in the experiment. What is the compliant pattern? :: Gate the experiment to consenting users only: randomise within the consented population, never expose the variant to visitors who have not consented. Testing on non-consenting users would make the experiment itself unconsented processing.
Privacy engineers sit between lawyers, engineers and marketers. What mindset translates all three? :: Translation: privacy engineers turn legal duties into code gates and audit evidence, and explain trade-offs to marketers without losing the legal constraint. The mindset is bilingual — law in, working system out.
You want tracks, an artifact, a certificate and applications in ninety days. What does that sequence look like? :: Tracks first (law, engineering, audit), then an artifact (a published audit or working CMP), then the certificate, then applications. Reversing it — certificate before artifact — produces credentials without proof of practice.
You assume nothing and record everything so a finding can be proved later. What discipline is that? :: 'Assume nothing, record everything, prove everything': every audit claim needs replayable evidence. It is the discipline that separates an audit finding from an opinion in a meeting.

@@exercise Warm-up: Does the answer mention a concept?
First, practice the primitive: write `mentions(answer, needles)` — a building block only. On its own it is exactly what the final exercise fixes: a single substring hit is not evidence that an answer is right. that takes a string `answer` and an array of strings `needles`, and returns `true` when the lowercased answer contains ANY needle (case-insensitive). Return `false` for empty/missing answers or an empty `needles` array.
@@starter
function mentions(answer, needles) {
  throw new Error("TODO: implement mentions");
}
@@tests
check(mentions("we need CONSENT under GDPR", ["consent"]), true, "case-insensitive match");
check(mentions("we block scripts", ["consent", "block"]), true, "any needle matches");
check(mentions("we block scripts", ["consent"]), false, "no match");
check(mentions("", ["consent"]), false, "empty answer");
check(mentions("we consent", []), false, "empty needles");
check(mentions(undefined, ["consent"]), false, "missing answer");
@@hint
Tier 1 - concept: this primitive is deliberately weak — one substring hit is not evidence an answer is right (the final exercise fixes that).
Tier 2 - approach: guard the shapes first (string answer, non-empty needle array), then test any-needle against the lowercased answer.
Tier 3 - code: `needles.some((n) => answer.toLowerCase().includes(String(n).toLowerCase()))` inside the shape guards.
@@solution
function mentions(answer, needles) {
  if (typeof answer !== "string" || !Array.isArray(needles) || needles.length === 0) return false;
  const a = answer.toLowerCase();
  return needles.some((n) => a.includes(String(n).toLowerCase()));
}
@@exercise Warm-up: Score concept flags
Interview answers score 25 points per satisfied concept. The flags in `scoreFromFlags` must be judged by a reviewer against paired, specific claims (see "Scoring an interview answer" above) — not auto-derived from keyword presence. Write `scoreFromFlags(flags)` where `flags` is an object mapping concept label → boolean (satisfied or not). Return `{ score, missing }` where `score` is `25 * (number of true values)` and `missing` is the array of labels whose value is NOT exactly `true` (falsy values count as missing). Order of `missing` must follow the object key order.
@@starter
function scoreFromFlags(flags) {
  throw new Error("TODO: implement scoreFromFlags");
}
@@tests
const all = { legal: true, blocking: true, evidence: true, gpc: true };
check(scoreFromFlags(all).score, 100, "all satisfied");
check(scoreFromFlags(all).missing.length, 0, "nothing missing");
const some = { legal: true, blocking: true, evidence: false, gpc: false };
check(scoreFromFlags(some).score, 50, "half");
check(JSON.stringify(scoreFromFlags(some).missing), JSON.stringify(['evidence', 'gpc']), "missing order");
check(scoreFromFlags({}).score, 0, "empty flags");
check(scoreFromFlags({ a: "yes" }).score, 0, "truthy string is not true");
@@hint
Tier 1 - concept: flags are reviewer judgments (paired claims checked by a human), not keyword hits — the scoring here is arithmetic over those judgments.
Tier 2 - approach: walk the entries in key order, award only for values that are exactly `true`, and collect every other label as missing.
Tier 3 - code: `for (const [label, ok] of Object.entries(flags)) { if (ok === true) score += 25; else missing.push(label); }`.
@@solution
function scoreFromFlags(flags) {
  const missing = [];
  let score = 0;
  for (const [label, ok] of Object.entries(flags)) {
    if (ok === true) score += 25;
    else missing.push(label);
  }
  return { score, missing };
}
@@exercise Write an interview answer scorer
Write `scoreAnswer(answer)` returning `{ score: number, missing: string[], stuffing: boolean }` where `answer` is a string. Single keywords must NOT score — each concept needs a *pair* of case-insensitive substrings, so listing magic words earns nothing: 'legal basis' needs ('eprivacy' OR 'gdpr') AND ('prior consent' OR 'article 5' OR '5(3)' OR 'before consent' OR 'pre-consent'); 'blocking' needs ('block' OR 'withhold' OR 'do not fire') AND ('before consent' OR 'before firing' OR 'pre-consent' OR 'before the banner'); 'evidence' needs ('har' OR 'network log' OR 'audit log') AND ('evidence' OR 'verify' OR 'prove' OR 'reproduce' OR 'demonstrate'); 'gpc/opt-out' needs ('gpc' OR 'global privacy control') AND ('opt-out' OR 'honor' OR 'honour' OR 'block marketing' OR 'do not sell'). Each satisfied concept adds 25 points; `missing` lists the unsatisfied labels. Stuffing guard: if any of 'consent', 'block', 'audit', 'gpc', 'har' occurs 4 or more times, set `stuffing: true` and cap `score` at 25 regardless of pairs found.
@@starter
function scoreAnswer(answer) {
  throw new Error("TODO: scoreAnswer");
}
@@tests
const full = "In the EU, ePrivacy Art 5(3) requires prior consent; we block trackers before consent and audit with HAR evidence; GPC must be honored as opt-out.";
check(scoreAnswer(full).score, 100, "paired full answer 100");
check(scoreAnswer(full).missing.length, 0, "nothing missing");
check(scoreAnswer(full).stuffing, false, "no stuffing in full answer");
const partial = "We need consent under GDPR and we block scripts.";
check(scoreAnswer(partial).score, 0, "unpaired keywords score 0");
check(scoreAnswer(partial).missing.includes('legal basis'), true, "regime alone is not a legal basis");
check(scoreAnswer(partial).missing.includes('evidence'), true, "evidence missing");
check(scoreAnswer(partial).missing.includes('gpc/opt-out'), true, "gpc missing");
const stuffed = full + " consent consent consent consent";
check(scoreAnswer(stuffed).stuffing, true, "keyword repetition flagged");
check(scoreAnswer(stuffed).score, 25, "stuffing caps score at 25");
const keywordsOnly = "consent eprivacy art block audit HAR gpc opt-out prior";
check(scoreAnswer(keywordsOnly).score, 25, "keyword list only earns the one complete pair (GPC)");
check(scoreAnswer(keywordsOnly).missing.includes('legal basis'), true, "bare 'art'/'prior' is not a legal basis");
check(scoreAnswer(keywordsOnly).missing.includes('blocking'), true, "bare 'block' without timing is not blocking");
check(scoreAnswer("").score, 0, "empty 0");
check(scoreAnswer("").missing.length, 4, "all missing");
const incoherent = "In the EU, ePrivacy Art 5(3) requires prior consent; we block trackers after consent and audit with HAR evidence; GPC must be honored as opt-out.";
check(scoreAnswer(incoherent).missing.includes('blocking'), true, "blocking AFTER consent is incoherent — timing must precede consent");
check(scoreAnswer(incoherent).score, 75, "incoherent timing loses the blocking point only");
@@hint
Tier 1 - concept: each concept needs a *pair* of specific claims (regime + rule, action + timing, artefact + use, signal + effect) — single keywords earn nothing, and pairs must cohere.
Tier 2 - approach: lowercase once, test each concept as an AND of two OR-groups, then guard against repetition stuffing and against incoherent timing (blocking *after* consent is not blocking).
Tier 3 - code: `const has = (...alts) => alts.some((needle) => a.includes(needle));` plus `!a.includes('after consent')` in the blocking group, and `a.split(token).length - 1 >= 4` for the stuffing cap.
@@solution
function scoreAnswer(answer) {
  const a = String(answer || '').toLowerCase();
  const has = (...alts) => alts.some((needle) => a.includes(needle));
  const concepts = [
    ['legal basis', has('eprivacy', 'gdpr') && has('prior consent', 'article 5', '5(3)', 'before consent', 'pre-consent')],
    ['blocking', has('block', 'withhold', 'do not fire') && has('before consent', 'before firing', 'pre-consent', 'before the banner') && !a.includes('after consent')],
    ['evidence', has('har', 'network log', 'audit log') && has('evidence', 'verify', 'prove', 'reproduce', 'demonstrate')],
    ['gpc/opt-out', has('gpc', 'global privacy control') && has('opt-out', 'honor', 'honour', 'block marketing', 'do not sell')],
  ];
  const missing = [];
  let score = 0;
  for (const [label, ok] of concepts) {
    if (ok) score += 25; else missing.push(label);
  }
  const stuffing = ['consent', 'block', 'audit', 'gpc', 'har'].some((t) => a.split(t).length - 1 >= 4);
  return { score: stuffing ? Math.min(score, 25) : score, missing, stuffing };
}

@@text
## Try it, then audit5

Next: **audit5** grades vendor due diligence with the same substance-over-headings discipline — SCCs, TIA, signatory — on the DPA you now know how to read. Sandbox check (exploratory, not credited): open the Audit Log and run the scan in **EU/EEA · Opt-in**; expected: a timestamped pass/fail entry per check with a reason — the same evidence shape a portfolio audit report should show an interviewer.