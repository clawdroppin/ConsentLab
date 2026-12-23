@@lesson audit1_methodology Audit Methodology & DevTools Evidence
@@concepts audit, methodology, evidence, devtools

@@objectives
- Write an admissible audit finding: claim, reproducible evidence, verdict — not opinion.
- Capture DevTools evidence that proves a tracker fired before consent, and score severity honestly.
- Score findings with a reproducible rubric and distinguish critical (pre-consent firing, cookie walls) from lower severities.

@@text
## Prerequisites

- Required: **web4** (initiator attribution — who fired the beacon) and **law1** (prior consent for non-essential storage/access). Without these, "before consent" is a slogan, not a testable claim.
- Optional: **eng2** (consent receipts and policy versions — what the consent event looks like in a log).
- The sandbox Audit Log models this lesson's test matrix; you do not need it yet — it appears in the forward link at the end.

## Why it matters

A regulator or client does not reject a finding because it is wrong; they reject it because it is unreproducible. "The marketing pixel fired before consent" from memory is an opinion. The same claim with a HAR export, a timestamp *before* the consent event, and initiator attribution naming the script is an admissible finding — and the vendor cannot argue it away. Severity follows the same rule: a keyword in a title ("before consent", "cookie wall") proves nothing until the artifact shows the timing or the parity failure. This lesson teaches you to grade the *evidence*, never the wording.

## Worked example: one HAR, one verdict

Run this, then read the reasoning trace. The input is a cold-load event log in the shape a HAR export gives you (epoch milliseconds, host, initiator script); the decision is derived from timestamps, not from anyone's title for the finding.

```javascript
// Cold load, EU simulation. consentAt = when the user actually chose.
const consentAt = 1_726_400_000_000;
const events = [
  { host: "cdn.example.net/pixel", at: consentAt - 4200, initiator: "gtm.js", category: "marketing" },
  { host: "analytics.example.net/collect", at: consentAt - 1800, initiator: "analytics.js", category: "analytics" },
  { host: "example.com/session", at: consentAt + 900, initiator: "app.js", category: "essential" },
];
// Reasoning trace: a non-essential request with at < consentAt and a named
// initiator is PROVEN pre-consent firing; a request after consentAt is not,
// whatever the finding title claims.
const preConsent = events.filter((e) => e.category !== "essential" && e.at < consentAt && e.initiator);
console.log("pre-consent firings:", preConsent.map((e) => e.host)); // pixel + analytics
console.log("verdict:", preConsent.length ? "Critical — firing before consent (ePrivacy 5(3))" : "no pre-consent firing");
```

Note what the example deliberately does *not* do: it never looks at a title, and an event without an initiator cannot prove *which* script fired it. The exercises below change load-bearing facts — missing timestamps, a compliant reject button, a title that overclaims — and the verdict must change with them.

An audit is a reproducible argument: *here is the claim, here is the evidence, here is the verdict.* This lesson teaches the methodology professional auditors use — the same methodology your ConsentLab sandbox automates, at production scale.

## The audit pipeline

1. **Scope**: which properties, which regimes (EU/UK/US-state), which data flows (cookies, storage, pixels, server endpoints), which legal instruments (ePrivacy/GDPR, CCPA/CPRA, state laws).
2. **Inventory** (discover): crawl the site, enumerate every tracker. Tools: DevTools Network filter, CSP report-only, server logs, GTM container export, and the TCF/GPP strings present on the page.
3. **Classify**: map each tracker to a category (Lab 1's registry) and a legal basis. This produces the ROPA input (law2).
4. **Test** (the evidence phase): execute the test matrix — cold load, accept, reject, revoke, GPC on/off, region switch — capturing Network HAR files, Application panel screenshots, console logs, and your audit log entries.
5. **Report**: findings with severity, legal reference, evidence attachment, and remediation. An audit without evidence is an opinion.

## DevTools as an audit instrument

The skills that make evidence admissible:
- **HAR export** (Network → Export): a timestamped, complete record of every request — the gold standard for "what fired when." Redact before sharing.
- **Application panel**: cookies (name/value/domain/expiry/SameSite/HttpOnly/Secure), localStorage/sessionStorage/IndexedDB contents — screenshot or export the consent payload.
- **Initiator attribution**: proving *which* script fired a beacon (web4).
- **Console + CSP violations**: report-only CSP violations are pre-consent leak detectors.
- **Timing**: waterfall screenshots show pre-consent requests visually — devastating in a report.

## Severity & verdict language

Professional audit findings use consistent severity: **Critical** (processing without legal basis, e.g., marketing before consent in EU), **High** (dark patterns, missing reject parity), **Medium** (weak persistence, missing receipts), **Low** (copy improvements). Every finding cites the instrument (ePrivacy Art 5(3), GDPR Art 7, CPRA §7060...) and attaches evidence. "FAIL: Marketing pixel fired before consent!" is a finding; "the banner looks bad" is not.

## Reproducibility

An audit must be repeatable by a third party: document the exact browser version, region simulation method, test sequence, and expected vs observed. Your sandbox's Audit Log tab is a miniature of this — it produces timestamped pass/fail entries with reasons. Scale that discipline: every production audit you run should end with a log a stranger could replay.

## Misconceptions, named

- **"The title says 'before consent', so it is Critical."** Correction: severity is graded from artifacts (timestamp before the consent event, named initiator), never from title keywords. A finding titled that way with only a banner screenshot is inadmissible until a HAR proves timing.
- **"A confident, well-written report is admissible."** Correction: tone, job title, and follower counts are not evidence. Admissible means artifact + legal citation + severity, replayable by a stranger.
- **"Unknown finding type = Low."** Correction: an unclassified type is *ungraded*, not low risk. Defaulting unknown to Low hides exactly the findings you have not understood yet.
- **"A compliant reject button is still a High finding if the title mentions 'reject'."** Correction: parity is a fact about the UI (one click, same layer). If reject is symmetric, there is no parity finding at all.

## Common audit findings (the greatest hits)

- Marketing/analytics cookies set before consent (EU) — Critical.
- Reject hidden behind 3 clicks / different styling weight — High (CNIL cookie-wall ruling).
- No revoke path after initial choice — High (Art 7(3)).
- Consent stored only in a session cookie → re-prompt every visit, no audit trail — Medium.
- GPC ignored in California — High (CPRA regs).
- Cookie wall with no genuine alternative — Critical (EDPB guidelines).
- Stale TCF string / missing GPP section — Medium-High.

@@quiz
What makes an audit finding "admissible" rather than an opinion?
* Attached evidence — HAR files, screenshots, logs — plus a legal citation and severity
- A confident tone
- A large follower count
- The auditor's job title
? Admissible = attached artifact (HAR, screenshot, log) + legal citation + severity. A confident tone, a follower count, and a job title are all social proof, not evidence — none of them lets a stranger replay the claim, so all three fail the same way: the finding is an opinion.

@@quiz
You must prove a marketing pixel fired before consent in EU mode. The strongest artifact is:
* A HAR export showing the request timestamped before the consent event, with initiator attribution
- A screenshot of the banner
- The auditor's memory
- A cookie screenshot
? The HAR gives a timestamped request record *before* the consent event, and initiator attribution proves which script fired it — the full chain. A banner screenshot proves only that a banner existed; a cookie screenshot proves storage, not firing order; memory proves nothing replayable. Only the HAR refutes the vendor's "we blocked it" defence.

@@quiz
A site's "Reject All" is a small gray text link while "Accept All" is a large colored button. Severity?
* High — asymmetric choice violates cookie-wall/reject-parity rules (CNIL 2021, DPA enforcement)
- Low — cosmetic issue
- Critical — illegal everywhere
- Not a finding
? Asymmetric weight (small grey link vs. large coloured button) is the parity failure: refusal is technically possible but practically buried, so it is High. It is not Low/cosmetic — parity is an enforcement pattern across the EU — and not automatically Critical, which is reserved for processing without a legal basis or a hard cookie wall; the combination (asymmetry *plus* a wall) is what escalates it. "Not a finding" mistakes a degraded choice for no choice.

@@drill
List the five stages of the audit pipeline in order (scope, inventory, classify, test, report).
= scope, inventory, classify, test, report
= scope, discover, classify, test, report
? Scope → inventory/discover → classify → test → report. Reciting the order is not enough: a pipeline that jumps from inventory straight to report (no classify, no test matrix) produces findings with no legal basis and no artifact — the two failures this lesson exists to prevent. The second accepted form says "discover" for inventory; both name the same stage.

@@flashcards
You inherit a messy site and must audit it without missing pre-consent firing. In what order do scope, inventory, classification, testing and reporting fit? :: Scope, then inventory, then classify, then test, then report. Testing before inventory misses trackers you never listed; reporting before testing asserts findings you never proved — the order is the method.
You need timestamped proof of every request, not a screenshot a teammate could stage. What evidence format is the gold standard? :: A timestamped record of every request — HAR with initiator and timing. A screenshot can be staged or cropped; a timestamped request log is replayable evidence an auditor can re-derive.
A beacon fires before consent, but the owner claims it was not their script. How do you prove which script created the request? :: Prove attribution from the Network initiator column and the request timestamp relative to the consent decision. 'Not my script' is a claim; the initiator is evidence — gate the identified script, not the alleged owner.
Your report must let a DPO prioritize fixes, not just list bugs. What severity language and legal citations should findings carry? :: Critical/High/Medium/Low severity with legal citations. A finding without severity cannot be prioritised and without a citation cannot be defended — both belong on every reportable finding.
Reject is buried three clicks deep while Accept is one big button. What parity rule does that violate? :: Choice parity: reject must be one click, at the same layer as accept, with equal weight (CNIL 2021 guidance). Three clicks versus one makes the choice coercive, and consent obtained that way is not freely given.
A site blocks all content until the visitor accepts cookies. What kind of finding is that, and how severe? :: A cookie wall — bundling consent with service access — and a Critical finding. Consent behind a wall is not freely given; only a genuine alternative (such as a paid option) can mitigate it, and even then it remains high-risk.
Another auditor cannot replay your test steps and gets a different result. What quality rule did you break? :: A stranger must be able to replay your audit: record the exact steps, state and evidence so an independent auditor reaches the same result. Unreplayable findings are opinions, not audit findings.
A finding states only 'tracker bad' with no proof or citation. What must a reportable finding combine? :: Artifact + citation + severity. The artifact proves it happened, the citation says which rule it breaks, and the severity says what to fix first — any one alone is not a finding.
A HAR entry is titled 'before consent' by the site, but its timestamp is after the banner choice. What do you grade? :: Grade the HAR timestamp and initiator, never the title wording. Titles are marketing; the timestamp against the consent decision is the evidence.

@@exercise Warm-up: Is this finding admissible?
An audit finding is only admissible with attached evidence AND a legal citation. Write `isAdmissible(finding)` that returns `true` when `finding.evidence` is a non-empty array AND `finding.citation` is a non-empty (trimmed) string — otherwise `false` (never throw on missing fields).
@@starter
function isAdmissible(finding) {
  throw new Error("TODO: implement isAdmissible");
}
@@tests
check(isAdmissible({ evidence: ["har1"], citation: "ePrivacy 5(3)" }), true, "evidence + citation");
check(isAdmissible({ evidence: [], citation: "x" }), false, "no evidence");
check(isAdmissible({ evidence: ["x"], citation: "" }), false, "empty citation");
check(isAdmissible({ evidence: ["x"], citation: "   " }), false, "whitespace citation");
check(isAdmissible({}), false, "missing fields");
@@hint
Tier 1 - concept: admissibility is two independent presence checks — real evidence and a real citation — never tone or title.
Tier 2 - approach: require the evidence to be an array with at least one entry, and the citation to be a string with non-whitespace content; missing fields read as false, not errors.
Tier 3 - code: `Array.isArray(finding.evidence) && finding.evidence.length > 0 && typeof finding.citation === "string" && finding.citation.trim().length > 0`.
@@solution
function isAdmissible(finding) {
  return Array.isArray(finding.evidence) && finding.evidence.length > 0 &&
    typeof finding.citation === "string" && finding.citation.trim().length > 0;
}
@@exercise Grade severity from evidence, not from the title
A finding's title is a claim, not proof. Write `assessFinding(f)` returning `{ severity, admissible }` where `severity` is `'critical'|'high'|'medium'|'low'|'none'` and `f` is:

```javascript
{ title: string, kind: 'firing'|'reject-parity'|'persistence'|'copy',
  citation: string, consentAt: number,
  evidence: [{ kind: 'har'|'log'|'screenshot'|'memory', at: number, initiator: string }],
  parityViolated: boolean }
```

Rules — derive everything from the artifacts:
- **Admissibility first.** Not admissible if `citation` is blank, `evidence` is not a non-empty array, or no entry has a real artifact kind (`har`, `log`, or `screenshot` — `memory` is not an artifact) with a numeric `at` and a non-blank `initiator`. Inadmissible findings return severity `'none'`, whatever the title says.
- **Firing:** `critical` only when some artifact entry has `at < consentAt` (proven pre-consent firing). A firing claim whose artifacts are all at or after `consentAt` is unproven timing → `medium`.
- **Reject-parity:** `high` only when `parityViolated` is exactly `true`; a parity-compliant reject (`parityViolated: false`) is not a finding → `low`.
- **Persistence** → `medium`; **copy** → `low`.
@@starter
function assessFinding(f) {
  throw new Error("TODO: assessFinding");
}
@@tests
const proven = { title: "Marketing fired before consent", kind: "firing", citation: "ePrivacy 5(3)", consentAt: 1000, evidence: [{ kind: "har", at: 900, initiator: "gtm.js" }], parityViolated: false };
check(assessFinding(proven), { severity: "critical", admissible: true }, "HAR timestamp before consent + initiator proves Critical");
check(assessFinding({ ...proven, title: "Cookie wall", evidence: [{ kind: "memory", at: 900, initiator: "gtm.js" }] }).severity, "none", "keyword title + memory-only evidence is inadmissible, not Critical");
check(assessFinding({ ...proven, evidence: [{ kind: "har", at: 1200, initiator: "gtm.js" }] }).severity, "medium", "artifact after consentAt does not prove pre-consent firing");
check(assessFinding({ ...proven, evidence: [{ kind: "har", at: 900, initiator: "  " }] }).severity, "none", "no initiator: cannot attribute the firing");
check(assessFinding({ ...proven, citation: "  " }).severity, "none", "blank citation fails admissibility");
check(assessFinding({ title: "Reject hidden", kind: "reject-parity", citation: "CNIL 2021", consentAt: 1000, evidence: [{ kind: "screenshot", at: 500, initiator: "banner.js" }], parityViolated: true }).severity, "high", "parity violation proven by screenshot");
check(assessFinding({ title: "Reject is fine", kind: "reject-parity", citation: "CNIL 2021", consentAt: 1000, evidence: [{ kind: "screenshot", at: 500, initiator: "banner.js" }], parityViolated: false }).severity, "low", "parity-compliant reject is not a High finding");
check(assessFinding({ title: "Weak persistence", kind: "persistence", citation: "GDPR Art 7", consentAt: 1000, evidence: [{ kind: "log", at: 500, initiator: "app.js" }] }).severity, "medium", "persistence finding stays Medium");
check(assessFinding({ title: "Copy unclear", kind: "copy", citation: "GDPR Art 7", consentAt: 1000, evidence: [{ kind: "screenshot", at: 500, initiator: "app.js" }] }).severity, "low", "copy finding stays Low");
@@hint
Tier 1 - concept: admissibility is about artifact quality (real kind, timestamp, initiator, citation), and Critical needs a timestamp *before* consent — titles never grade.
Tier 2 - approach: check admissibility first and bail to 'none'; then split by kind, and for 'firing' test whether any artifact predates consentAt.
Tier 3 - code: `const real = Array.isArray(f.evidence) && f.evidence.some((e) => ["har","log","screenshot"].includes(e.kind) && typeof e.at === "number" && typeof e.initiator === "string" && e.initiator.trim());` then `f.evidence.some((e) => e.at < f.consentAt)` for the Critical branch.
@@solution
function assessFinding(f) {
  const hasCitation = typeof f.citation === "string" && f.citation.trim().length > 0;
  const real = Array.isArray(f.evidence) && f.evidence.some(
    (e) => ["har", "log", "screenshot"].includes(e.kind) && typeof e.at === "number" &&
      typeof e.initiator === "string" && e.initiator.trim().length > 0);
  if (!hasCitation || !real) return { severity: "none", admissible: false };
  if (f.kind === "firing") {
    return { severity: f.evidence.some((e) => e.at < f.consentAt) ? "critical" : "medium", admissible: true };
  }
  if (f.kind === "reject-parity") {
    return { severity: f.parityViolated === true ? "high" : "low", admissible: true };
  }
  if (f.kind === "persistence") return { severity: "medium", admissible: true };
  return { severity: "low", admissible: true };
}
@@exercise Debug the HAR verdict: who fired before consent?
Your first version of the worked example is buggy: it counts essential cookies and events without initiators, and it re-sorts the input. Write the corrected `verdictFromHar(events, consentAt)` returning `{ firedBeforeConsent: boolean, hosts: string[] }` where `hosts` is the unique, first-seen-ordered list of non-essential hosts with a named initiator and `at < consentAt`. Do not mutate `events`.
@@starter
function verdictFromHar(events, consentAt) {
  throw new Error("TODO: verdictFromHar");
}
@@tests
const har = [
  { host: "cdn.example.net/pixel", at: 900, initiator: "gtm.js", category: "marketing" },
  { host: "example.com/session", at: 800, initiator: "app.js", category: "essential" },
  { host: "cdn.example.net/pixel", at: 850, initiator: "gtm.js", category: "marketing" },
  { host: "ghost.example.net/beacon", at: 700, initiator: "", category: "analytics" },
  { host: "late.example.net/tag", at: 1200, initiator: "tag.js", category: "marketing" },
];
check(JSON.stringify(verdictFromHar(har, 1000)), JSON.stringify({ firedBeforeConsent: true, hosts: ["cdn.example.net/pixel"] }), "only attributed non-essential pre-consent host, deduplicated");
check(har[0].at, 900, "input events are not mutated or re-sorted");
check(JSON.stringify(verdictFromHar([{ host: "x", at: 1000, initiator: "a.js", category: "marketing" }], 1000)), JSON.stringify({ firedBeforeConsent: false, hosts: [] }), "at exactly consentAt is not before consent");
check(JSON.stringify(verdictFromHar([], 1000)), JSON.stringify({ firedBeforeConsent: false, hosts: [] }), "empty HAR: no firing proven");
@@hint
Tier 1 - concept: "before consent" is a strict timestamp comparison, and an unattributed request cannot be blamed on a script.
Tier 2 - approach: filter once, in input order, then deduplicate hosts while preserving first-seen order; leave the input array untouched.
Tier 3 - code: `const seen = new Set(); const hosts = events.filter((e) => e.category !== "essential" && e.at < consentAt && typeof e.initiator === "string" && e.initiator.trim()).filter((e) => !seen.has(e.host) && seen.add(e.host)).map((e) => e.host);`
@@solution
function verdictFromHar(events, consentAt) {
  const seen = new Set();
  const hosts = events
    .filter((e) => e.category !== "essential" && e.at < consentAt && typeof e.initiator === "string" && e.initiator.trim().length > 0)
    .filter((e) => !seen.has(e.host) && seen.add(e.host))
    .map((e) => e.host);
  return { firedBeforeConsent: hosts.length > 0, hosts };
}

@@text
## Try it, then audit2

Next: **audit2_documents** turns the evidence pack into documents — DPA, ROPA, DPIA — and grades whether a document's substance survives past its headings. Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, open DevTools → Network, and watch which hosts fire on cold load. Expected: non-essential trackers stay BLOCKED until you decide — the same pre-consent question the worked example graded from a HAR.