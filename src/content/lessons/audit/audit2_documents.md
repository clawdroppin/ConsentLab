@@lesson audit2_documents DPA, ROPA & DPIA Documentation
@@concepts dpia, ropa, dpa, documentation

@@objectives
- Distinguish the DPA (Article 28), ROPA (Article 30), and DPIA (Article 35) and what each must actually contain.
- Treat boolean presence as triage only: route a DPA whose Art. 28 headings are present but whose SLA, sub-processor list, or retention is missing to legal review.
- Write DPAs you can enforce, including breach-notification hours and named sub-processors.

@@text
## Prerequisites

- Required: **law2** (GDPR principles and the controller/processor split) and **audit1** (evidence vs. opinion — a `dpa: true` flag is a claim, not an artifact).
- Optional: **eng2** (consent receipts — the evidence layer the DPA chain must feed).
- Nothing here requires a live vendor; the forward link at the end names **audit3**, where documents meet incidents.

## Why it matters

A registry says `dpa: true` for a vendor whose breach clause names no hours, whose sub-processor list is blank, and whose deletion period is "when convenient". An auditor who ticks the box has approved a contract you cannot enforce when a breach consumes your 72-hour window (audit3) — the vendor's delay becomes your violation. Presence is triage; substance is what survives a dispute. This lesson teaches you to read past headings before the capstone exercise forces you to.

## Worked example: a DPA that looks complete

Run this trace. The contract has every Art. 28 heading — and three substance gaps the headings hide.

```javascript
const dpa = {
  allClausesPresent: true,          // headings: yes, all eight
  breachSlaHours: null,             // breach clause: "without undue delay" — no number
  subProcessorList: "blank",        // list exists in the template, nobody filled it in
  retentionPeriod: "when convenient",
  legalReviewed: false,
};
function triage(d) {
  const gaps = [];
  if (typeof d.breachSlaHours !== "number" || d.breachSlaHours <= 0) gaps.push("no breach SLA hours");
  if (d.subProcessorList !== "named") gaps.push("sub-processor list not named");
  if (typeof d.retentionPeriod !== "string" || !d.retentionPeriod.trim() || d.retentionPeriod === "when convenient") gaps.push("no concrete retention period");
  return gaps;
}
console.log("headings present:", dpa.allClausesPresent, "| substance gaps:", triage(dpa));
console.log("verdict: route to legal/DPO review — presence is not sufficiency");
```

The first exercise below changes load-bearing facts (a real SLA, a named list) and the verdict must change with them; the capstone generalises the trace.

@@text
Auditors don't just test behavior — they read documents. The three artifacts every organization must be able to produce (and a CMP engineer must understand deeply) are the **DPA** (Data Processing Agreement), the **ROPA** (Record of Processing Activities), and the **DPIA** (Data Protection Impact Assessment).

> **Legal-review guardrail — read before you tick any box.** The code in this lesson reduces documents to booleans (`dpa: true`, a clause heading present, a row exists) because booleans are teachable. Real documents are not boolean-reducible: a clause heading with no operative content, a blank sub-processor list, a breach clause with no hours, a ROPA row that says "retention: per policy", or a DPIA that was never signed or reviewed can all look complete in a registry and fail in an audit or a dispute. A green checklist is *triage*, not a legal determination. Every example here needs review by the DPO or qualified counsel for the actual facts — controller/processor roles, the data involved, and the destination countries — before it is relied on. Where this lesson says "unlawful", read it as "unlawful *where the vendor is acting as a processor on your behalf*": a vendor acting as an independent controller for its own purposes needs a different instrument, and a vendor handling no personal data needs no DPA at all.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The document triangle as data.** Three documents, three jobs — check the chain:

```javascript
const triangle = { ROPA: "map", DPA: "contracts", DPIA: "risk" };
function chainComplete(docs) { return Object.keys(triangle).every((k) => docs.includes(k)); }
console.log(chainComplete(["ROPA", "DPA", "DPIA"]), chainComplete(["ROPA", "DPA"])); // missing DPIA -> false
```

**2. A vendor without a DPA is an unlawful processor.** Make DPA status a required registry field:

```javascript
const vendors = [
  { id: "analytics-x", dpa: true },
  { id: "pixel-y", dpa: false }, // unlawful processor
];
const unlawful = vendors.filter((v) => !v.dpa);
console.log("unlawful processors:", unlawful.map((v) => v.id));
```

**3. ROPA rows: one per processing activity.** Your cookie taxonomy becomes legally real here:

```javascript
function ropaRow(category, basis, retention) {
  return { activity: `store/${category}`, basis, retention };
}
const ropa = [ropaRow("essential", "legitimate interest", "session"), ropaRow("marketing", "consent", "per policy/DPA (purpose-specific)")];
console.log(ropa.length, "ROPA rows — the map a DPA audit asks for first");
```

**4. DPIA triggers are risk-based, not count-based.** Cookie count is not the trigger:

```javascript
function needsDpia(process) {
  return process.largeScaleProfiling || process.systematicMonitoring || process.sensitiveData;
}
console.log(needsDpia({ cookieCount: 50 }), needsDpia({ systematicMonitoring: true }));
// 50 cookies alone: no DPIA. Systematic monitoring: yes.
```

**5. The audit walkthrough order.** ROPA → vendor list → DPAs → transfer mechanisms → DPIA → consent records. Any missing link breaks the chain:

```javascript
const order = ["ROPA", "vendor list", "DPAs", "transfers", "DPIA", "consent records"];
function firstBreak(have) { return order.find((stage) => !have.includes(stage)) ?? "chain intact"; }
console.log(firstBreak(["ROPA", "vendor list"]), "|", firstBreak(order));
```

**6. DPA clauses you must enforce.** Check a contract for the clauses that protect you:

```javascript
const requiredClauses = ["documented instructions", "sub-processor controls", "breach notification", "deletion/return", "transfer mechanism"];
function dpaOk(contract) { return requiredClauses.every((c) => contract.clauses.includes(c)); }
console.log(dpaOk({ clauses: ["documented instructions", "breach notification"] })); // false — incomplete
// Screening only: a contract listing all five headings can still fail legal
// review if the breach clause names no hours, the sub-processor list is blank,
// or the deletion period is undefined. Presence is not sufficiency.
```

## DPA — Data Processing Agreement (Art. 28)

When a processor (your CMP vendor, analytics provider, cloud host) processes personal data **on behalf of** the controller (your company), Art. 28 requires a written contract. A CMP engineer's job: ensure every vendor in the tracking stack has a DPA with:
- Documented instructions (only process per the controller's documented purposes)
- Confidentiality commitments
- Security measures (Art. 32)
- Sub-processor controls (approval + flow-down of obligations)
- Data subject rights assistance
- Breach notification without undue delay
- Deletion/return of data at end of service
- International transfer mechanisms (SCCs/DPF — law2)

**Trap**: a vendor without a DPA is an unlawful processor *when it processes personal data on your behalf*. Your vendor registry must track DPA status per vendor — it's a compliance field, not a nice-to-have. But a `dpa: true` flag is only the first question: who signed it (the actual processing entity, or a parent?), is the sub-processor list named and current, does the breach clause give you a usable number of hours, and does the transfer mechanism match where data actually goes? Those are legal-review questions, not boolean ones. A vendor you have decided is an independent controller, or that handles no personal data, should be recorded as such with the reasoning — not forced into a DPA box.

## ROPA — Record of Processing Activities (Art. 30)

The register of *all* processing activities: purposes, legal bases, categories of data, recipients, transfers, retention. For a cookie/consent stack, each cookie category is a row (or group of rows). The ROPA is the document that makes your category taxonomy *legally real* — and it's what a DPA asks for first ("show me your ROPA").

Guardrail: a row is not a record. Retention must be a concrete period per purpose (not "per policy" with no date), recipients must name the actual vendors and sub-processors, and the ROPA must be current — a stale register that omits a vendor the CMP is loading is worse than an admitted gap. Art. 30(5) excuses some smaller, occasional, low-risk controllers from a full ROPA, but that exemption is a fact-specific judgment (and it does not remove accountability or the duty to be able to explain processing), so record *why* you claim it rather than assuming it.

## DPIA — Data Protection Impact Assessment (Art. 35)

Required for high-risk processing (law2). A DPIA for a tracking stack answers: description of processing, necessity/proportionality assessment, risks to data subjects, mitigations (the CMP itself!), and DPO/authority consultation if residual risk is high. The DPIA is where you justify *why* you collect what you collect — and where over-collection gets caught and removed (minimization, law2).

Guardrail: "we did a DPIA" is not the deliverable; the signed, dated assessment — with a documented threshold decision even when the answer is *no DPIA required*, a real necessity argument per purpose, and mitigations that are actually enforced — is. A DPIA that rubber-stamps every vendor, or that is never revisited when the stack changes, fails the same way a missing one does. The threshold judgment (Art. 35(3) and the EDPB criteria / national lists) needs legal or DPO review; the code above is a risk triage, not that judgment.

## The document triangle

- **ROPA** says *what* you process and *why* (the map).
- **DPA** says *who else* processes it and *under what instructions* (the contracts).
- **DPIA** says *what could go wrong* and *how you mitigate* (the risk assessment).
- The **consent receipt/audit log** (eng2) is the *evidence* layer proving the map and contracts are honored in practice.

A DPA audit walkthrough typically goes: ROPA → vendor list → DPAs → transfer mechanisms → DPIA → consent records. If any link is missing, the chain breaks and the audit fails — regardless of how good the banner looks.

## Writing DPAs you can actually enforce

As the controller side: never sign a DPA with blank sub-processor lists; require change notification with a right to object; cap liability sensibly; require breach notification *without undue delay* (GDPR: 72h to the authority is the controller's duty — your contract must give you time to meet it). As a CMP vendor side: your DPA template IS a product feature — sales teams lose deals over missing DPAs.

@@quiz
A vendor processes your users' personal data **on your behalf, as a processor**, but has no DPA with you. This is:
* An unlawful processor relationship under GDPR Art. 28 — processing personal data on a controller's behalf without a written contract is a violation
- Fine if the vendor is EU-based
- Fine if the cookies are analytics
- Only a problem if a breach occurs
? Where the vendor is acting as your processor, Art. 28 requires a written contract — the EU/EEA location of the vendor and the analytics purpose do not substitute for one, and the violation exists from the first processing, not only after a breach. The qualifier matters: an independent controller needs a different instrument, and a vendor handling no personal data needs no DPA at all (see the guardrail above) — so "no DPA, regardless of anything" overclaims in both directions.

@@quiz
Which document is the "map" of all processing activities?
* ROPA
- DPIA
- DPA
- The privacy policy
? The ROPA (Art. 30) is the register/map of processing activities. A DPIA assesses risk for one high-risk processing; a DPA contracts one processor's obligations; a privacy policy is public-facing prose, not the register. Choosing DPIA/DPA confuses the risk assessment or the contract with the map they both depend on.

@@quiz
A DPIA is mandatory when:
* Processing is likely high-risk (large-scale profiling, systematic monitoring, sensitive data)
- The site has more than 10 cookies
- A DPA is signed
- The company has employees
? Art. 35(3) triggers on likely high risk — large-scale profiling, systematic monitoring, sensitive data. Cookie count (10 or 50) measures volume, not risk; a signed DPA and headcount are unrelated triggers. The common error is treating a count threshold as the rule because it is easier to check than a risk judgment.

@@quiz
A DPA lists all eight Art. 28 clause headings, but the breach clause names no notification hours, the sub-processor list is blank, and deletion is "when convenient". The registry shows `dpa: true`. What should happen?
* Send it for legal/DPO review — headings present, substance missing; presence is not sufficiency
- Approve it: all required headings are present
- Delete the vendor: a DPA with any gap is automatically void
- Treat the registry flag as proof for auditors
? A checklist can only prove headings exist. Usable breach hours, a named sub-processor list, and a concrete deletion period are what make the clauses enforceable — approving on headings alone (or trusting the `dpa: true` flag) mistakes presence for sufficiency. Deleting the vendor is the opposite error: a gap routes the document to legal/DPO review, it does not void the vendor by itself. Whether the document works for these facts is a legal-review question, not a boolean one.

@@drill
Name the three documents in the "document triangle" and one thing each proves (map/contracts/risk).
= ROPA proves what is processed, DPA proves vendor obligations, DPIA proves risk assessment
= ROPA (map), DPA (contracts), DPIA (risk)
? ROPA = the map (what is processed), DPA = the contracts (who else processes it, on what instructions), DPIA = the risk assessment (what could go wrong, mitigated how). A drill answer that swaps DPA and DPIA fails the same way a registry that conflates a signed heading with substance does: right documents, wrong job.

@@flashcards
A vendor processes personal data on your instructions, but no contract exists. Which GDPR article requires the agreement, and what does it bind the processor to? :: Art. 28 requires a data-processing agreement binding the processor to act only on documented controller instructions. Without it, using a processor is unlawful per se — a vendor relationship without a DPA is a finding before any code review.
Your DPA lacks sub-processor approval, security terms and a breach-notice clause. Which obligations are you missing, and why does that matter? :: The Art. 28 DPA obligations: sub-processor approval, security terms and breach notice (among the eight mandatory clauses). Missing them means the processor can add sub-processors silently and notify you too late for your own 72-hour deadline.
A DPA asks where personal data is processed, on what basis, by whom and for how long. Which register answers that? :: The Art. 30 Record of Processing Activities: purposes, legal bases, recipients, transfers and retention. It is the map that lets a DPA see the whole processing picture at once.
High-risk tracking processing needs a documented impact assessment before launch. Which article requires it, and when does it apply? :: Art. 35 requires a DPIA for high-risk processing, including large-scale profiling and systematic monitoring. It must happen before launch, when design can still change — a post-launch DPIA is an audit failure.
Your analytics vendor quietly adds a sub-processor. Who is that in the chain, and what approval and flow-down obligations apply? :: A processor's processor. Sub-processor changes require prior controller authorization (with a right to object), and the Art. 28 obligations must flow down to the new sub-processor — a quiet addition breaks both.
A vendor breach threatens your own 72-hour authority deadline. What contract duty must enable timely notice? :: The DPA must require the processor to notify the controller without undue delay, with contracted hours and named contacts. Your Art. 33 72-hour window runs from your awareness, so a vendor that notifies after four days has already blown it for you.
You have contracts but no map of processing, and a risk assessment but no contracts. Which three documents must fit together? :: ROPA (the map of processing) + DPA (the contracts) + DPIA (the risk assessment). Each answers a different question — what, who, and is it safe — and an audit expects all three to agree.
You sell a CMP and include a DPA template. Why is that a sales asset, not just paperwork? :: For CMP vendors, a DPA template is a sales asset: it removes a procurement blocker for every customer. The template is both a compliance document and the artefact that closes deals — but its substance still needs legal review.
A DPA contains a heading 'Security measures' but no evidence or hours. Why does presence alone not prove sufficiency? :: A clause heading or registry flag proves presence only. Sufficiency needs evidence — hours, named contacts, tested measures — reviewed by legal/DPO. Auditors grade substance, not headings.

@@exercise Warm-up: Does this vendor need a DPA?
Art. 28 requires a written contract whenever a vendor processes personal data **on your behalf as a processor**. Role and data both matter: an independent controller needs a different instrument, and a vendor handling no personal data needs no DPA. Write `needsDpa(vendor)` where `vendor` is `{ processesPersonalData, dpa, role }` (`role` is `'processor' | 'controller' | 'none' | undefined`). Return `true` only when `processesPersonalData` is truthy, `role === 'processor'`, and `dpa` is falsy — otherwise `false`. Missing fields read as no.
@@starter
function needsDpa(vendor) {
  throw new Error("TODO: implement needsDpa");
}
@@tests
check(needsDpa({ processesPersonalData: true, dpa: false, role: "processor" }), true, "processor handling data, no DPA");
check(needsDpa({ processesPersonalData: true, dpa: true, role: "processor" }), false, "processor with a DPA");
check(needsDpa({ processesPersonalData: true, dpa: false, role: "controller" }), false, "independent controller is not a DPA case — different instrument");
check(needsDpa({ processesPersonalData: false, dpa: false, role: "processor" }), false, "no personal data, no DPA");
check(needsDpa({ processesPersonalData: true, dpa: false }), false, "missing role: do not assume processor");
check(needsDpa({}), false, "missing fields");
@@hint
Tier 1 - concept: a DPA is a processor contract — both the data fact and the role fact must hold.
Tier 2 - approach: require the data flag, require the exact role string, then require the DPA to be absent; anything else is false.
Tier 3 - code: `Boolean(vendor.processesPersonalData) && vendor.role === "processor" && !vendor.dpa`.
@@solution
function needsDpa(vendor) {
  return Boolean(vendor.processesPersonalData) && vendor.role === "processor" && !vendor.dpa;
}
@@exercise Warm-up: Is this ROPA row a record or a placeholder?
A row that says "retention: per policy" and names no recipients is not a record. Write `ropaRowSufficient(row)` where `row` is `{ purpose, retention, recipients }`. Return `true` only when `purpose` is a non-blank string, `retention` is a non-blank string that is not exactly `'per policy'` (case-insensitive), and `recipients` is a non-empty array of non-blank strings. Anything else → `false`.
@@starter
function ropaRowSufficient(row) {
  throw new Error("TODO: implement ropaRowSufficient");
}
@@tests
check(ropaRowSufficient({ purpose: "analytics", retention: "13 months", recipients: ["AnalyticsCo"] }), true, "concrete purpose, period, recipient");
check(ropaRowSufficient({ purpose: "analytics", retention: "per policy", recipients: ["AnalyticsCo"] }), false, "'per policy' retention is a placeholder, not a period");
check(ropaRowSufficient({ purpose: "analytics", retention: "13 months", recipients: [] }), false, "no named recipients");
check(ropaRowSufficient({ purpose: "  ", retention: "13 months", recipients: ["A"] }), false, "blank purpose");
check(ropaRowSufficient({ purpose: "analytics", retention: "13 months", recipients: ["  "] }), false, "blank recipient name");
check(ropaRowSufficient({}), false, "missing fields");
@@hint
Tier 1 - concept: sufficiency means concrete values a stranger could act on, not a pointer to another document.
Tier 2 - approach: check purpose, then retention (non-blank and not the 'per policy' placeholder), then that recipients is an array with at least one non-blank entry.
Tier 3 - code: `typeof row.retention === "string" && row.retention.trim() && row.retention.trim().toLowerCase() !== "per policy" && Array.isArray(row.recipients) && row.recipients.some((r) => typeof r === "string" && r.trim())`.
@@solution
function ropaRowSufficient(row) {
  const nonBlank = (v) => typeof v === "string" && v.trim().length > 0;
  if (!nonBlank(row.purpose)) return false;
  if (!nonBlank(row.retention) || row.retention.trim().toLowerCase() === "per policy") return false;
  return Array.isArray(row.recipients) && row.recipients.some(nonBlank);
}
@@exercise Write a vendor compliance checker
Write `checkVendor(vendor)` returning `{ ok: boolean, issues: string[] }`. `vendor` = `{ name: string, dpa: boolean, subProcessorsApproved: boolean, transferMechanism: 'adequacy'|'sccs'|'bcrs'|'derogation'|'none'|null, processesPersonalData: boolean }`. Issues (exact strings): `'no DPA'` when `processesPersonalData && !dpa`; `'unapproved sub-processors'` when `processesPersonalData && !subProcessorsApproved`; `'no transfer mechanism'` when `processesPersonalData && (transferMechanism === 'none' || transferMechanism === null)`; `'unknown vendor'` when `!name || !name.trim()`. `ok` = issues empty. Vendors that don't process personal data only need the name check.
@@starter
function checkVendor(vendor) {
  throw new Error("TODO: checkVendor");
}
@@tests
const good = { name: "AnalyticsCo", dpa: true, subProcessorsApproved: true, transferMechanism: 'sccs', processesPersonalData: true };
check(checkVendor(good).ok, true, "good vendor");
check(checkVendor({ ...good, dpa: false }).issues.includes('no DPA'), true, "no DPA");
check(checkVendor({ ...good, subProcessorsApproved: false }).issues.includes('unapproved sub-processors'), true, "sub-processors");
check(checkVendor({ ...good, transferMechanism: 'none' }).issues.includes('no transfer mechanism'), true, "no mechanism");
check(checkVendor({ ...good, transferMechanism: null }).issues.includes('no transfer mechanism'), true, "null mechanism");
check(checkVendor({ name: "", dpa: false, subProcessorsApproved: false, transferMechanism: 'none', processesPersonalData: true }).issues.length, 4, "all four issues");
check(checkVendor({ name: "NoPIPCo", dpa: false, subProcessorsApproved: false, transferMechanism: 'none', processesPersonalData: false }).ok, true, "non-PI vendor ok");
@@hint
Tier 1 - concept: this is triage over flags — name always, DPA/sub-processors/transfer only when personal data is actually processed.
Tier 2 - approach: build the issues list in the stated order, gating the three data-dependent issues on `processesPersonalData`, then derive `ok` from emptiness.
Tier 3 - code: `if (vendor.processesPersonalData) { if (!vendor.dpa) issues.push('no DPA'); ... }` and `return { ok: issues.length === 0, issues };`.
@@solution
function checkVendor(vendor) {
  const issues = [];
  if (!vendor.name || !String(vendor.name).trim()) issues.push('unknown vendor');
  if (vendor.processesPersonalData) {
    if (!vendor.dpa) issues.push('no DPA');
    if (!vendor.subProcessorsApproved) issues.push('unapproved sub-processors');
    if (vendor.transferMechanism === 'none' || vendor.transferMechanism == null) issues.push('no transfer mechanism');
  }
  return { ok: issues.length === 0, issues };
}
@@exercise Presence is not sufficiency: route a DPA for legal review
`checkVendor` above can only see booleans. Write `dpaNeedsReview(dpa)` that looks past them. `dpa` = `{ allClausesPresent: boolean, breachSlaHours: number|null, subProcessorList: 'named'|'blank'|'general-uncapped', retentionPeriod: string|null, legalReviewed: boolean }`. Return `{ needsReview: boolean, reasons: string[] }` with reasons in this exact order: `'missing clause'` when `!allClausesPresent`; `'no breach SLA hours'` when `breachSlaHours` is `null` or not a positive number; `'sub-processor list not named'` when `subProcessorList !== 'named'`; `'no concrete retention period'` when `retentionPeriod` is `null` or blank/whitespace; `'not legally reviewed'` when `legalReviewed` is not exactly `true`. `needsReview` is `true` whenever `reasons` is non-empty — a complete-looking DPA still needs review until a human has checked the substance.
@@starter
function dpaNeedsReview(dpa) {
  throw new Error("TODO: dpaNeedsReview");
}
@@tests
const solid = { allClausesPresent: true, breachSlaHours: 24, subProcessorList: 'named', retentionPeriod: '30 days after termination', legalReviewed: true };
check(dpaNeedsReview(solid).needsReview, false, "substantive, reviewed DPA passes");
check(JSON.stringify(dpaNeedsReview(solid).reasons), JSON.stringify([]), "no reasons for solid DPA");
const headingsOnly = { allClausesPresent: true, breachSlaHours: null, subProcessorList: 'blank', retentionPeriod: 'when convenient', legalReviewed: false };
check(dpaNeedsReview(headingsOnly).reasons.includes('no breach SLA hours'), true, "headings without hours flagged");
check(dpaNeedsReview(headingsOnly).reasons.includes('sub-processor list not named'), true, "blank list flagged");
check(dpaNeedsReview(headingsOnly).reasons.includes('not legally reviewed'), true, "unreviewed flagged");
check(dpaNeedsReview(headingsOnly).needsReview, true, "headings-only DPA needs review");
check(dpaNeedsReview({ ...solid, breachSlaHours: 0 }).reasons.includes('no breach SLA hours'), true, "zero hours is not an SLA");
check(dpaNeedsReview({ ...solid, retentionPeriod: '  ' }).reasons.includes('no concrete retention period'), true, "blank retention flagged");
check(dpaNeedsReview({ ...solid, allClausesPresent: false }).reasons[0], 'missing clause', "missing clause first");
check(dpaNeedsReview({ ...solid, breachSlaHours: "24" }).reasons.includes('no breach SLA hours'), true, "string hours are not a usable SLA");
check(dpaNeedsReview({ ...solid, subProcessorList: 'general-uncapped' }).reasons.includes('sub-processor list not named'), true, "general uncapped authorization is not a named list");
check(dpaNeedsReview({ ...solid, legalReviewed: "yes" }).reasons.includes('not legally reviewed'), true, "truthy string is not a human review");
@@hint
Tier 1 - concept: the capstone judges substance — hours, named lists, concrete periods, and a human review — not whether headings exist.
Tier 2 - approach: collect reasons in the stated order, using strict type checks (a string hour count or a truthy review flag does not count), then derive `needsReview` from whether any reason was collected.
Tier 3 - code: `if (typeof dpa.breachSlaHours !== 'number' || dpa.breachSlaHours <= 0) reasons.push('no breach SLA hours');` — the `typeof` guard catches `null` and `'24'` together.
@@solution
function dpaNeedsReview(dpa) {
  const reasons = [];
  if (!dpa.allClausesPresent) reasons.push('missing clause');
  if (typeof dpa.breachSlaHours !== 'number' || dpa.breachSlaHours <= 0) reasons.push('no breach SLA hours');
  if (dpa.subProcessorList !== 'named') reasons.push('sub-processor list not named');
  if (typeof dpa.retentionPeriod !== 'string' || !dpa.retentionPeriod.trim()) reasons.push('no concrete retention period');
  if (dpa.legalReviewed !== true) reasons.push('not legally reviewed');
  return { needsReview: reasons.length > 0, reasons };
}

@@text
## Try it, then audit3

Next: **audit3_incidents** puts the documents under fire — breach clocks, DSAR deadlines, and cookie walls — and grades the breach-timeline and freely-given judgments this lesson's documents feed. Sandbox check (exploratory, not credited): switch the region to **US · Opt-out** and open the Audit Log; expected: marketing fires by default but the GPC opt-out blocks it — a live reminder that a DPA's breach SLA is a contract term, not a courtesy.