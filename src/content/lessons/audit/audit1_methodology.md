@@lesson audit1_methodology Audit Methodology & DevTools Evidence
@@concepts audit, methodology, evidence, devtools

@@objectives
- Write an admissible audit finding: claim, reproducible evidence, verdict — not opinion.
- Capture DevTools evidence that proves a tracker fired before consent, and score severity honestly.
- Score findings with a reproducible rubric and distinguish critical (pre-consent firing, cookie walls) from lower severities.

@@text
An audit is a reproducible argument: *here is the claim, here is the evidence, here is the verdict.* This lesson teaches the methodology professional auditors use — the same methodology your ConsentLab sandbox automates, at production scale.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The pipeline is data.** Model the five stages as an ordered array and execute them:

```javascript
const pipeline = ["scope", "inventory", "classify", "test", "report"];
function runPipeline(stages) { return stages.map((s, i) => `${i + 1}. ${s}: done`); }
console.log(runPipeline(pipeline).join("\n"));
```

**2. Severity is a function, not a vibe.** Map finding types to severities deterministically:

```javascript
const SEVERITY = { "processing-without-basis": "Critical", "dark-pattern": "High", "weak-persistence": "Medium", "copy": "Low" };
function severityOf(findingType) { return SEVERITY[findingType] ?? "Low"; }
console.log(severityOf("processing-without-basis"), severityOf("dark-pattern"), severityOf("unknown-type"));
```

**3. An admissible finding has three parts.** Evidence + legal citation + severity — anything less is an opinion:

```javascript
function admissible(finding) {
  return !!finding.evidence && !!finding.citation && !!finding.severity;
}
console.log(admissible({ evidence: "har-1", citation: "ePrivacy 5(3)", severity: "Critical" }));
console.log(admissible({ evidence: null, citation: "GDPR Art 7", severity: "High" })); // rejected: no evidence
```

**4. The test matrix, enumerated.** The same cases your sandbox automates — write them out:

```javascript
const cases = ["cold-load", "accept", "reject", "revoke", "gpc-on", "region-switch"];
console.log(cases.length, "test cases per audit:", cases.join(", "));
// every case needs: expected behavior + observed artifact (HAR/screenshot/log)
```

**5. Reproducibility record.** A stranger must be able to replay your audit:

```javascript
const cases = ["cold-load", "accept", "reject", "revoke", "gpc-on", "region-switch"];
const reproRecord = { browser: "Chrome 141", regionSim: "EU toggle", sequence: cases, expectedVsObserved: "see findings" };
console.log(Object.keys(reproRecord).length, "fields a replayable audit must document");
```

**6. Generate the report.** Findings in, report out — the discipline your Audit Log tab automates:

```javascript
const severityOf = (t) => ({ "processing-without-basis": "Critical", "dark-pattern": "High" }[t] ?? "Low");
const admissible = (f) => !!f.evidence && !!f.citation && !!f.severity;
const findings = [{ type: "processing-without-basis", citation: "ePrivacy 5(3)", evidence: "har-1" }];
const report = findings.map((f) => ({ ...f, severity: severityOf(f.type), admissible: admissible(f) }));
console.table(report);
```

## The audit pipeline

1. **Scope**: which properties, which regimes (EU/UK/US-state), which data flows (cookies, storage, pixels, server endpoints), which legal instruments (ePrivacy/GDPR, CCPA/CPRA, state laws).
2. **Inventory** (discover): crawl the site, enumerate every tracker. Tools: DevTools Network filter, CSP report-only, server logs, GTM container export, and the TCF/GPP strings present on the page.
3. **Classify**: map each tracker to a category (Lab 's registry) and a legal basis. This produces the ROPA input (law2).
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
? Evidence + legal reference + severity. Opinions without artifacts don't survive review.

@@quiz
You must prove a marketing pixel fired before consent in EU mode. The strongest artifact is:
* A HAR export showing the request timestamped before the consent event, with initiator attribution
- A screenshot of the banner
- The auditor's memory
- A cookie screenshot
? HAR gives timestamps + full request records; initiator attribution proves which script fired it. That's the evidence chain.

@@quiz
A site's "Reject All" is a small gray text link while "Accept All" is a large colored button. Severity?
* High — asymmetric choice violates cookie-wall/reject-parity rules (CNIL 2021, DPA enforcement)
- Low — cosmetic issue
- Critical — illegal everywhere
- Not a finding
? Reject parity is an enforcement pattern across the EU; asymmetric weight is a High finding (Critical when combined with cookie walls).

@@drill
List the five stages of the audit pipeline in order (scope, inventory, classify, test, report).
= scope, inventory, classify, test, report
= scope, discover, classify, test, report
? The five stages: scope → inventory/discover → classify → test → report.

@@flashcards
Audit pipeline :: scope → inventory → classify → test → report
HAR export :: timestamped record of every request — the gold-standard evidence
Initiator attribution :: proving which script fired a beacon
Severity language :: Critical/High/Medium/Low with legal citations
Reject parity :: reject must be one click, same layer (CNIL 2021)
Cookie wall :: bundling consent with service access — Critical finding
Reproducibility :: a stranger must be able to replay your audit
Evidence chain :: artifact + citation + severity = finding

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
`Array.isArray(f.evidence) && f.evidence.length > 0 && typeof f.citation === "string" && f.citation.trim().length > 0`.
@@solution
function isAdmissible(finding) {
  return Array.isArray(finding.evidence) && finding.evidence.length > 0 &&
    typeof finding.citation === "string" && finding.citation.trim().length > 0;
}
@@exercise Warm-up: Spot a critical finding
Critical findings share keywords. Write `isCritical(title)` that returns `true` when the lowercased title contains `before consent` or `cookie wall` (case-insensitive substring match), `false` otherwise.
@@starter
function isCritical(title) {
  throw new Error("TODO: implement isCritical");
}
@@tests
check(isCritical("Marketing fired BEFORE CONSENT"), true, "case-insensitive");
check(isCritical("cookie wall with no alternative"), true, "cookie wall");
check(isCritical("Reject hidden behind 3 clicks"), false, "not critical keyword");
check(isCritical(""), false, "empty title");
@@hint
`title.toLowerCase().includes("before consent") || title.toLowerCase().includes("cookie wall")`.
@@solution
function isCritical(title) {
  const t = String(title).toLowerCase();
  return t.includes("before consent") || t.includes("cookie wall");
}
@@exercise Write an audit finding scorer
Write `scoreFinding(finding)` returning `{ severity: 'critical'|'high'|'medium'|'low'|'none', admissible: boolean }`. `finding` = `{ title: string, evidence: string[], citation: string }`. Rules: admissible requires `evidence.length > 0` AND a non-empty `citation`. Severity mapping by title keywords (case-insensitive substring): contains 'before consent' or 'cookie wall' → 'critical'; contains 'reject' or 'gpc' or 'dark pattern' → 'high'; contains 'persistence' or 'receipt' or 'tcf' → 'medium'; otherwise → 'low'. If not admissible, severity is 'none' regardless.
@@starter
function scoreFinding(finding) {
  throw new Error("TODO: scoreFinding");
}
@@tests
check(scoreFinding({ title: "Marketing fired before consent", evidence: ["har1"], citation: "ePrivacy 5(3)" }).severity, 'critical', "critical");
check(scoreFinding({ title: "Reject hidden", evidence: ["shot1"], citation: "CNIL" }).severity, 'high', "high");
check(scoreFinding({ title: "GPC ignored", evidence: ["har2"], citation: "CPRA" }).severity, 'high', "gpc high");
check(scoreFinding({ title: "Weak persistence", evidence: ["x"], citation: "gdpr" }).severity, 'medium', "medium");
check(scoreFinding({ title: "Copy unclear", evidence: ["x"], citation: "gdpr" }).severity, 'low', "low default");
check(scoreFinding({ title: "before consent", evidence: [], citation: "x" }).severity, 'none', "no evidence -> none");
check(scoreFinding({ title: "before consent", evidence: ["x"], citation: "" }).severity, 'none', "no citation -> none");
@@hint
Admissibility first; if not admissible return none. Then lowercase the title and test keyword substrings in order (critical keywords first).
@@solution
function scoreFinding(finding) {
  const admissible = Array.isArray(finding.evidence) && finding.evidence.length > 0 && typeof finding.citation === 'string' && finding.citation.trim().length > 0;
  if (!admissible) return { severity: 'none', admissible: false };
  const t = finding.title.toLowerCase();
  let severity = 'low';
  if (t.includes('before consent') || t.includes('cookie wall')) severity = 'critical';
  else if (t.includes('reject') || t.includes('gpc') || t.includes('dark pattern')) severity = 'high';
  else if (t.includes('persistence') || t.includes('receipt') || t.includes('tcf')) severity = 'medium';
  return { severity, admissible: true };
}