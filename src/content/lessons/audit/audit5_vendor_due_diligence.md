@@lesson audit5 Vendor Due Diligence & DPAs
@@concepts vendors, dpa, due-diligence

@@objectives
- Assess a vendor against Article 28 substance: SCCs with a TIA, correct signatory, named sub-processor list, breach SLA — headings are not sufficiency.
- Rank vendors by risk (blocker, high, medium, low) from questionnaire evidence and route gaps to legal review.
- State who notifies whom, and when, when a processor suffers a breach.

@@text
Every audit finding eventually points at a vendor list. Your consent receipt is stored by a CMP provider; your analytics run through a processor; your ad pixels fire from a dozen sub-processors. Under GDPR you are the **controller** — the vendor is the **processor** — and Art. 82 makes you liable for the *whole chain*. Vendor due diligence is not procurement paperwork; it is the part of your compliance program that decides whether the rest of it holds.

> **Legal-review guardrail.** Controller vs processor (and joint-controller) status is a question of *who decides purposes and means in fact*, not of what a contract or vendor questionnaire calls itself — a label in a DPA does not make a vendor a processor if it in reality determines purposes itself. And every checklist in this lesson is a *screen*: eight clause headings, a filled-in questionnaire, or a `"low"` risk rating proves presence, not substance. A DPA signed by the wrong entity, a breach clause with no hours, an SCC module picked without a Transfer Impact Assessment, or a security claim with no evidence still fails legal review. Route borderline vendors to the DPO / qualified counsel with the facts, not with a boolean; the exercises below model triage only.

## The Art. 28 contract: eight clauses — headings are not enough

Art. 28(3) says you may only use a processor with a contract that binds it to specific obligations. An audit reads the DPA against that list, clause by clause:

```javascript
const REQUIRED_CLAUSES = [
  "instructions",        // process only on documented instructions
  "confidentiality",     // personnel bound to secrecy
  "security",            // Art. 32 measures (encryption, access control, ...)
  "subProcessors",       // prior authorization + right to object to changes
  "dsrAssistance",       // help you answer user rights requests
  "breachNotification",  // notify YOU without undue delay (you get 72h for the SA)
  "deletionReturn",      // delete or return data at end of services
  "auditRights",         // allow audits/inspections by you (or your auditor)
];
function dpaClauseGaps(dpa) {
  return REQUIRED_CLAUSES.filter((c) => dpa[c] !== true);
}
console.log(dpaClauseGaps({ instructions: true, confidentiality: true, security: false, subProcessors: true, dsrAssistance: true, breachNotification: false, deletionReturn: true, auditRights: true }));
// -> ["security", "breachNotification"] — two findings, straight into the evidence pack
// A gap list of [] means "all eight headings present" — not "this DPA is
// legally sufficient". Vague or unmeasurable clause content is a finding too,
// and only legal/DPO review can call it.
```

## The questionnaire that catches red flags

Before signing anything, the vendor answers eight questions. Each "weird" answer is a finding waiting to happen:

```javascript
const QUESTIONS = [
  { id: "hosting",      ask: "Where is data stored and processed?" },
  { id: "subprocessors",ask: "Full sub-processor list, with locations?" },
  { id: "retention",    ask: "Exact retention periods per data type?" },
  { id: "security",     ask: "Current ISO 27001 / SOC 2 reports?" },
  { id: "breach",       ask: "Breach notification SLA to you, in hours?" },
  { id: "purpose",      ask: "Will you use our data for your own products?" },
  { id: "deletion",     ask: "How is data deleted/returned, and proven?" },
  { id: "transfers",    ask: "Transfer mechanism for non-EEA access? (SCCs + TIA)" },
];
const RED_FLAGS = {
  purpose: "own-purpose-use",        // "we may improve our models with your data" = purpose limitation violation
  retention: "unlimited-retention",
  subprocessors: "no-subprocessor-list",
  security: "no-security-evidence",
};
function redFlags(answers) {
  const flags = [];
  for (const [q, flag] of Object.entries(RED_FLAGS)) {
    if (answers[q] === true) flags.push(flag);
  }
  return flags;
}
console.log(redFlags({ purpose: true, retention: false, subprocessors: true, security: false }));
// -> ["own-purpose-use", "no-subprocessor-list"]
```

## Risk ranking: blocker, high, medium, low

Not every gap kills a deal — but the order of severity is non-negotiable. **No DPA at all is a blocker** *where the vendor is a processor* (processing without an Art. 28 contract is unlawful per se; an independent controller or a joint-controller arrangement needs different analysis — see the guardrail above). A non-EEA vendor without SCCs + TIA is **high** (restricted transfer violation — see the law track). A missing breach SLA is **medium** (you can still meet your 72-hour duty if you contract hard enough). Everything else is **low** — track it, fix it at renewal. `"low"` is a triage result, not an approval: it only means no flag fired in this simplified model.

```javascript
function vendorRisk(vendor) {
  if (!vendor.hasDpa) return "blocker";
  if (!vendor.regionEEA && !vendor.hasSCCs) return "high";
  if (!vendor.hasBreachSla) return "medium";
  return "low";
}
console.log(vendorRisk({ hasDpa: false, regionEEA: true, hasSCCs: false, hasBreachSla: true }));  // blocker
console.log(vendorRisk({ hasDpa: true, regionEEA: false, hasSCCs: false, hasBreachSla: true }));  // high
console.log(vendorRisk({ hasDpa: true, regionEEA: true, hasSCCs: false, hasBreachSla: true }));   // low triage — still needs legal review of the contract itself
```

## Who notifies whom, when

The chain is strict: the vendor notifies **you** "without undue delay" (your DPA should contract this to hours, not days); **you** notify the supervisory authority within **72 hours** of becoming aware (Art. 33); affected users get notified without undue delay for high-risk breaches (Art. 34). A vendor's slow notification silently consumes your 72-hour budget — which is exactly why the SLA is a contract term, not a courtesy.

@@quiz
Your analytics vendor — a processor — suffers a breach exposing your users' data. Who must notify the supervisory authority?
* You, the controller, within 72 hours of becoming aware — the vendor's duty is to notify YOU without undue delay per the DPA
- The vendor, because their systems were breached
- Both independently, within 48 hours each
- No one, unless users file complaints
? Art. 33 puts the SA-notification duty on the controller. That's why the vendor-to-you notification SLA matters: their delay eats your 72-hour window.

@@quiz
Under GDPR Art. 28(3), a processor contract MUST bind the processor to at least which set of obligations?
* Processing only on documented instructions, confidentiality, Art. 32 security, sub-processor controls, DSR assistance, breach notification, deletion/return, and audit rights
- Security measures and confidentiality only — the rest is best practice
- Only sub-processor approval and breach notification
- Whatever the vendor's standard terms offer, as long as a DPA exists
? Art. 28(3) lists all eight. A DPA missing any of them is a finding; missing the contract entirely is unlawful processing per se (where the vendor is a processor). A heading present but with no operative content — no hours, no named list, no deletion period — is a finding too: the checklist proves presence, legal review judges sufficiency.

@@quiz
Your CMP vendor wants to add a new sub-processor hosted in a third country. What rights does your DPA need to give you?
* The right to be informed of the change in advance and to object before it goes live
- Nothing special — sub-processors are the vendor's business
- Automatic approval rights, since the vendor is ISO 27001 certified
- The right to audit only after a breach occurs
? Art. 28(2)/(4): specific or general authorization with the controller informed of intended changes and a real opportunity to object. "We'll tell you after" is a compliance hole — and in a third country it's also a transfer question (SCCs + TIA).

@@drill
Name the EU Commission's standard contractual clauses template that governs personal-data transfers to vendors in third countries.
= sccs
= scc
= standard contractual clauses
= the standard contractual clauses
= standard contractual clauses (sccs)
? The SCCs — and post-Schrems II they must be paired with a Transfer Impact Assessment and supplementary measures where the destination law is weak. See the law track's transfers lesson.

@@flashcards
DPA :: data processing agreement — the Art. 28(3) contract without which using a processor is unlawful per se
Controller :: the entity that determines purposes and means of processing — bears GDPR liability for the whole vendor chain
Processor :: the entity processing data on the controller's behalf (CMP vendor, analytics, cloud) — bound by the DPA
Sub-processor :: a processor's processor — changes require controller authorization and a right to object
Art. 28(3) :: the eight mandatory DPA clauses: instructions, confidentiality, security, sub-processors, DSR help, breach notice, deletion/return, audit rights
Clause present != clause sufficient :: headings prove presence only; hours, named lists, and evidence need legal/DPO review
Joint controller :: Art. 26 arrangement when two parties jointly decide purposes/means — not a DPA substitute
SCCs :: Standard Contractual Clauses — Commission template for third-country transfers; post-Schrems II requires a TIA alongside
Breach SLA :: the contracted hours within which a vendor must notify YOU of a breach — protects your own 72-hour Art. 33 window
72-hour rule :: Art. 33 — controller notifies the supervisory authority within 72h of becoming aware of a personal-data breach

@@exercise Warm-up: Find the DPA gaps
Write `dpaClauseGaps(dpa)` where `dpa` is an object with boolean keys for the eight required clauses. Return an array of the MISSING clause names, in this exact order: `instructions`, `confidentiality`, `security`, `subProcessors`, `dsrAssistance`, `breachNotification`, `deletionReturn`, `auditRights`. A complete DPA returns `[]`.
@@starter
function dpaClauseGaps(dpa) {
  throw new Error("TODO: implement dpaClauseGaps");
}
@@tests
const full = { instructions: true, confidentiality: true, security: true, subProcessors: true, dsrAssistance: true, breachNotification: true, deletionReturn: true, auditRights: true };
check(dpaClauseGaps(full), [], "complete DPA: no gaps");
check(dpaClauseGaps({ ...full, security: false, breachNotification: false }), ["security", "breachNotification"], "two gaps, REQUIRED order");
check(dpaClauseGaps({ instructions: true }), ["confidentiality", "security", "subProcessors", "dsrAssistance", "breachNotification", "deletionReturn", "auditRights"], "only instructions: seven gaps in order");
@@hint
Hardcode the REQUIRED order as an array, then `.filter((c) => dpa[c] !== true)` — the `!== true` treats missing keys AND false values as gaps, and `.filter` preserves your required order for free.
@@solution
function dpaClauseGaps(dpa) {
  const REQUIRED = ["instructions", "confidentiality", "security", "subProcessors", "dsrAssistance", "breachNotification", "deletionReturn", "auditRights"];
  return REQUIRED.filter((c) => dpa[c] !== true);
}
@@exercise Rank the vendor risk
Write `vendorRisk(vendor)` where vendor is `{ hasDpa, regionEEA, hasSCCs, hasBreachSla }`. Severity, checked in order: no DPA -> `"blocker"`; non-EEA region without SCCs -> `"high"`; missing breach SLA -> `"medium"`; otherwise `"low"`. (An EEA vendor does NOT need SCCs.)
@@starter
function vendorRisk(vendor) {
  throw new Error("TODO: implement vendorRisk");
}
@@tests
check(vendorRisk({ hasDpa: false, regionEEA: true, hasSCCs: false, hasBreachSla: true }), "blocker", "no DPA = blocker, even EEA");
check(vendorRisk({ hasDpa: true, regionEEA: false, hasSCCs: false, hasBreachSla: true }), "high", "non-EEA without SCCs");
check(vendorRisk({ hasDpa: true, regionEEA: false, hasSCCs: true, hasBreachSla: false }), "medium", "SCCs fine, no breach SLA");
check(vendorRisk({ hasDpa: true, regionEEA: true, hasSCCs: false, hasBreachSla: true }), "low", "EEA vendor needs no SCCs");
check(vendorRisk({ hasDpa: true, regionEEA: true, hasSCCs: true, hasBreachSla: true }), "low", "everything in place");
@@hint
Four early returns in severity order. The `"high"` condition is `!vendor.regionEEA && !vendor.hasSCCs` — both halves required: an EEA vendor without SCCs is fine.
@@solution
function vendorRisk(vendor) {
  if (!vendor.hasDpa) return "blocker";
  if (!vendor.regionEEA && !vendor.hasSCCs) return "high";
  if (!vendor.hasBreachSla) return "medium";
  return "low";
}
@@exercise Scan the questionnaire for red flags
Write `redFlags(answers)` where answers is `{ ownPurposeUse, unlimitedRetention, noSubprocessorList, noSecurityDocs }` (booleans). Return the array of triggered flag codes in this exact order: `"own-purpose-use"`, `"unlimited-retention"`, `"no-subprocessor-list"`, `"no-security-docs"`. All-clear returns `[]`.
@@starter
function redFlags(answers) {
  throw new Error("TODO: implement redFlags");
}
@@tests
check(redFlags({ ownPurposeUse: false, unlimitedRetention: false, noSubprocessorList: false, noSecurityDocs: false }), [], "clean vendor");
check(redFlags({ ownPurposeUse: true, unlimitedRetention: false, noSubprocessorList: false, noSecurityDocs: false }), ["own-purpose-use"], "own-purpose use flagged alone");
check(redFlags({ ownPurposeUse: false, unlimitedRetention: true, noSubprocessorList: true, noSecurityDocs: false }), ["unlimited-retention", "no-subprocessor-list"], "two flags, required order");
check(redFlags({ ownPurposeUse: true, unlimitedRetention: true, noSubprocessorList: true, noSecurityDocs: true }), ["own-purpose-use", "unlimited-retention", "no-subprocessor-list", "no-security-docs"], "deal-breaker vendor");
@@hint
Pair each answer key with its flag code in an array of `[key, code]` tuples (order = required output order), then filter on truthiness and map to codes.
@@solution
function redFlags(answers) {
  const PAIRS = [
    ["ownPurposeUse", "own-purpose-use"],
    ["unlimitedRetention", "unlimited-retention"],
    ["noSubprocessorList", "no-subprocessor-list"],
    ["noSecurityDocs", "no-security-docs"],
  ];
  return PAIRS.filter(([key]) => answers[key] === true).map(([, code]) => code);
}
@@exercise Past the booleans: does this vendor need legal review?
`vendorRisk` and `dpaClauseGaps` only see flags. Write `vendorNeedsLegalReview(vendor)` that routes a vendor to human review when the flags hide a substantive problem. `vendor` = `{ hasDpa: boolean, breachSlaHours: number|null, subProcessorList: 'named'|'blank'|'general-uncapped', transferMechanism: 'adequacy'|'sccs'|'none'|null, tiaOnFile: boolean, signedByProcessingEntity: boolean, legalReviewed: boolean }`. Return `{ needsReview: boolean, reasons: string[] }`, reasons in this exact order: `'no DPA'` when `!hasDpa`; `'no breach SLA hours'` when `breachSlaHours` is `null` or not a positive number; `'sub-processor list not named'` when `subProcessorList !== 'named'`; `'SCCs without TIA'` when `transferMechanism === 'sccs' && !tiaOnFile`; `'wrong signatory'` when `hasDpa && !signedByProcessingEntity`; `'not legally reviewed'` when `legalReviewed` is not exactly `true`. `needsReview` is `true` whenever `reasons` is non-empty.
@@starter
function vendorNeedsLegalReview(vendor) {
  throw new Error("TODO: vendorNeedsLegalReview");
}
@@tests
const clean = { hasDpa: true, breachSlaHours: 24, subProcessorList: 'named', transferMechanism: 'sccs', tiaOnFile: true, signedByProcessingEntity: true, legalReviewed: true };
check(vendorNeedsLegalReview(clean).needsReview, false, "clean, reviewed vendor passes");
check(JSON.stringify(vendorNeedsLegalReview(clean).reasons), JSON.stringify([]), "no reasons for clean vendor");
check(vendorNeedsLegalReview({ ...clean, transferMechanism: 'sccs', tiaOnFile: false }).reasons.includes('SCCs without TIA'), true, "SCCs without TIA flagged");
check(vendorNeedsLegalReview({ ...clean, signedByProcessingEntity: false }).reasons.includes('wrong signatory'), true, "parent-signed DPA flagged");
check(vendorNeedsLegalReview({ ...clean, subProcessorList: 'general-uncapped', legalReviewed: false }).reasons.includes('sub-processor list not named'), true, "uncapped general authorization flagged");
check(vendorNeedsLegalReview({ hasDpa: false, breachSlaHours: null, subProcessorList: 'blank', transferMechanism: null, tiaOnFile: false, signedByProcessingEntity: false, legalReviewed: false }).reasons[0], 'no DPA', "no DPA reported first");
check(vendorNeedsLegalReview({ hasDpa: false, breachSlaHours: null, subProcessorList: 'blank', transferMechanism: null, tiaOnFile: false, signedByProcessingEntity: false, legalReviewed: false }).needsReview, true, "flag-only vendor needs review");
@@hint
Check each substantive fact in the stated order. `breachSlaHours` needs a positive-number test; the signatory check only applies when a DPA exists; the TIA check only applies to the `'sccs'` mechanism.
@@solution
function vendorNeedsLegalReview(vendor) {
  const reasons = [];
  if (!vendor.hasDpa) reasons.push('no DPA');
  if (typeof vendor.breachSlaHours !== 'number' || vendor.breachSlaHours <= 0) reasons.push('no breach SLA hours');
  if (vendor.subProcessorList !== 'named') reasons.push('sub-processor list not named');
  if (vendor.transferMechanism === 'sccs' && !vendor.tiaOnFile) reasons.push('SCCs without TIA');
  if (vendor.hasDpa && !vendor.signedByProcessingEntity) reasons.push('wrong signatory');
  if (vendor.legalReviewed !== true) reasons.push('not legally reviewed');
  return { needsReview: reasons.length > 0, reasons };
}