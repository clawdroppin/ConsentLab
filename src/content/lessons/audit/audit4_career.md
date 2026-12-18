@@lesson audit4_career Building a CMP Career & Portfolio
@@concepts career, portfolio, certs, interviews
@@text
You now have the full stack: law (track 2), engineering (track 3), adtech (track 4), and audit methodology (track 5). This lesson converts knowledge into career capital — the portfolio, the certifications, and the interview answers that hire people for privacy engineering roles.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Score your portfolio.** Artifacts prove skill; certs only signal interest:

```javascript
const artifacts = [
  { name: "ConsentLab engine", weight: 40 },
  { name: "published audit report", weight: 30 },
  { name: "integration guide", weight: 20 },
  { name: "open-source tool with green CI", weight: 10 },
];
const total = artifacts.reduce((sum, a) => sum + a.weight, 0);
console.log("portfolio completeness:", total, "/ 100");
```

**2. Interview questions map to skills.** Every filter question tests a specific track:

```javascript
const qmap = {
  "pixel before consent": "law1/law2",
  "verify CMP blocking": "audit1",
  "consent state schema": "eng2",
  "GPC true": "adtech4/law3",
  "Consent Mode four signals": "eng3",
  "DSAR about cookies": "audit3",
};
console.log(Object.entries(qmap).map(([q, track]) => `${q} -> ${track}`).join("\n"));
```

**3. The 90-day plan as data.** Phases with exit criteria — track your own completion:

```javascript
const plan = [
  { phase: "days 1-30", exit: ["finish tracks", "audit report artifact", "start CIPP study"] },
  { phase: "days 31-60", exit: ["OSS contribution", "integration guide", "3 mock audits"] },
  { phase: "days 61-90", exit: ["cert exam", "publish portfolio", "apply"] },
];
console.log(plan.map((p) => `${p.phase}: ${p.exit.length} exit criteria`).join(" | "));
```

**4. Certs vs. portfolio — know the difference.** Certs open doors; artifacts close them:

```javascript
function interviewLead(artifact, certs) { return artifact ? "lead with the audit report" : certs ? "lead with certs (weaker)" : "nothing to lead with"; }
console.log(interviewLead(true, true), "|", interviewLead(false, true));
```

**5. The translator mindset.** Every confused concept is a bridge to build — log them:

```javascript
const bridges = [];
function onConfused(concept) { bridges.push(concept); return `bridge to build: ${concept}`; }
console.log(onConfused("TCF strings"), onConfused("consent receipts"));
console.log("bridges built this session:", bridges.length);
```

## The role landscape (2026)

Titles that hire this skill set: **Privacy Engineer**, **Consent Management Platform engineer**, **AdTech/Privacy Engineer**, **Compliance Engineer**, **Privacy Analyst → Engineer**, **DPO-track** (legal-leaning), **Vendor Risk**. Demand drivers: every site serving EU/UK/California traffic needs a CMP; every ad stack needs consent plumbing; every DPA audit needs someone who can read both a HAR file and Article 28.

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
- "What happens when GPC is true?" (Tests: adtech4/law3 — honor as opt-out, visible confirmation, block marketing pre-banner.)
- "Explain Consent Mode v2's four signals." (Tests: eng3.)
- "How do you handle a DSAR about cookies?" (Tests: audit3 — receipts, ROPA query, retention enforcement.)

## The 90-day plan

- **Days 1-30**: finish all tracks here; build the audit report artifact; start CIPP/E or CIPP/US study.
- **Days 31-60**: contribute to an open-source CMP or privacy tool; write the integration guide; run 3 mock audits on real sites.
- **Days 61-90**: pass a cert exam; publish the portfolio; apply to privacy engineer roles with the audit report as the lead artifact.

## Mindset

The best privacy engineers are **translators**: they speak law, code, and marketing fluently. Every time a concept confuses you, that's the next bridge to build — not a sign you're behind. The audit log in your sandbox is the same discipline professionals use: *record everything, prove everything, assume nothing.*

@@quiz
What is the single most convincing portfolio artifact for a privacy engineering role?
* A published audit report with severity-rated findings and evidence
- A list of certifications
- A LinkedIn post
- A resume bullet point
? An audit report proves you can run the pipeline and produce admissible evidence — certs signal interest, artifacts prove skill.

@@quiz
A marketer wants to fire a pixel pre-consent "for A/B testing" in the EU. The correct answer is:
* No lawful basis pre-consent — propose consent-gated testing (only consenting users in the experiment)
- Fine, A/B testing is exempt
- Fine if the pixel is first-party
- Fine if it's anonymized IP
? ePrivacy requires prior consent for non-essential storage/access; there is no A/B-testing exemption. Consent-gated experiments are the compliant pattern.

@@quiz
The IAPP CIPP/E certification covers:
* European privacy law (GDPR/ePrivacy foundations)
- US state law only
- Ad tech bidding
- Network security
? CIPP/E = European privacy; CIPP/US = US privacy. Certs are signal; the portfolio is proof.

@@drill
Name the four portfolio artifacts recommended for a CMP career, in order (CMP engine, audit report, integration guide, open source).
= ConsentLab/CMP engine, audit report, integration guide, open source
= working CMP, audit report, blog guide, OSS tool
? The four: ship the CMP engine, publish an audit report, write an integration guide, contribute open source.

@@flashcards
Privacy Engineer :: the role title that consolidates law + code + audit skills
CIPP/E :: IAPP European privacy cert — the recognized baseline
CIPP/US :: IAPP US privacy cert
Portfolio artifact :: published audit report > any certificate
Consent-gated testing :: the compliant A/B pattern — only consenting users
Translator mindset :: privacy engineers translate law, code, and marketing
90-day plan :: tracks → artifact → cert → applications
Audit log discipline :: record everything, prove everything, assume nothing

@@exercise Warm-up: Does the answer mention a concept?
The capstone scores interview answers by checking for concept keywords. First, practice the primitive: write `mentions(answer, needles)` that takes a string `answer` and an array of strings `needles`, and returns `true` when the lowercased answer contains ANY needle (case-insensitive). Return `false` for empty/missing answers or an empty `needles` array.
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
`Array.isArray(needles) && needles.length > 0 && typeof answer === "string" && needles.some((n) => answer.toLowerCase().includes(n.toLowerCase()))`.
@@solution
function mentions(answer, needles) {
  if (typeof answer !== "string" || !Array.isArray(needles) || needles.length === 0) return false;
  const a = answer.toLowerCase();
  return needles.some((n) => a.includes(String(n).toLowerCase()));
}
@@exercise Warm-up: Score concept flags
Interview answers score 25 points per satisfied concept. Write `scoreFromFlags(flags)` where `flags` is an object mapping concept label → boolean (satisfied or not). Return `{ score, missing }` where `score` is `25 * (number of true values)` and `missing` is the array of labels whose value is NOT exactly `true` (falsy values count as missing). Order of `missing` must follow the object key order.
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
`Object.entries(flags)` — count `v === true`, collect keys where it is not.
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
Write `scoreAnswer(answer)` returning `{ score: number, missing: string[] }` where `answer` is a string. Required concepts (case-insensitive substring checks): must mention 'consent' AND ('eprivacy' OR 'gdpr' OR 'art' OR '5(3)'); must mention 'block' OR 'prior'; must mention 'audit' OR 'evidence' OR 'HAR'; must mention 'GPC' OR 'global privacy control' OR 'opt-out'. Each satisfied concept adds 25 points; `missing` lists the concept labels not satisfied ('legal basis', 'blocking', 'evidence', 'gpc/opt-out'). Score = satisfied*25.
@@starter
function scoreAnswer(answer) {
  throw new Error("TODO: scoreAnswer");
}
@@tests
const full = "In the EU, ePrivacy Art 5(3) requires prior consent; we block trackers before consent and audit with HAR evidence; GPC must be honored as opt-out.";
check(scoreAnswer(full).score, 100, "full answer 100");
check(scoreAnswer(full).missing.length, 0, "nothing missing");
const partial = "We need consent under GDPR and we block scripts.";
check(scoreAnswer(partial).score, 50, "partial 50");
check(scoreAnswer(partial).missing.includes('evidence'), true, "evidence missing");
check(scoreAnswer(partial).missing.includes('gpc/opt-out'), true, "gpc missing");
check(scoreAnswer("").score, 0, "empty 0");
check(scoreAnswer("").missing.length, 4, "all missing");
@@hint
Lowercase the answer; each concept is a group of alternative substrings — any match satisfies the group.
@@solution
function scoreAnswer(answer) {
  const a = String(answer || '').toLowerCase();
  const concepts = [
    ['legal basis', [['consent'], ['eprivacy', 'gdpr', 'art', '5(3)']]],
    ['blocking', [['block', 'prior']]],
    ['evidence', [['audit', 'evidence', 'har']]],
    ['gpc/opt-out', [['gpc', 'global privacy control', 'opt-out']]],
  ];
  const missing = [];
  let score = 0;
  for (const [label, groups] of concepts) {
    const ok = groups.some((alts) => alts.some((needle) => a.includes(needle)));
    if (ok) score += 25; else missing.push(label);
  }
  return { score, missing };
}