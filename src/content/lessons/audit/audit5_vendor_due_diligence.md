@@lesson audit5 Vendor Due Diligence & DPAs
@@concepts vendors, dpa, due-diligence

@@objectives
- Assess a vendor against Article 28 substance: SCCs with a TIA, correct signatory, named sub-processor list, breach SLA — headings are not sufficiency.
- Rank vendors by risk (blocker, high, medium, low) from questionnaire evidence and route gaps to legal review.
- State who notifies whom, and when, when a processor suffers a breach.

@@text
## Prerequisites

- Required: **audit2** (Art. 28 DPA substance — this lesson grades the same contract from the vendor side) and **law2** (controller/processor, transfers).
- Optional: **audit3** (why a breach SLA matters: it protects your 72-hour window).
- Forward link: **Project 4** caps the audit track with a launch-readiness audit that uses this ranking.

## Why it matters

A vendor questionnaire comes back clean: DPA signed, SCCs selected, ISO certificate attached. The DPA was signed by a parent company that does not process the data, the SCC module was never paired with a Transfer Impact Assessment, and the vendor is a controller for its own ad products while the contract calls it a processor. A heading checklist approves all three. Your liability under Art. 82 covers the whole chain — so due diligence must judge *who the vendor is in fact* and *whether the transfer mechanism was assessed*, not whether a form was returned. This lesson grades that judgment.

## Worked example: same SCCs, different verdicts

Run this trace. Two vendors both tick "SCCs: yes" — only one is assessed.

```javascript
function vendorRiskWorked(v) {
  if (v.role === "processor" && !v.hasDpa) return "blocker";                       // no contract, no use
  if (v.role === "processor" && !v.regionEEA && !v.adequacy && (!v.hasSCCs || !v.tiaOnFile)) return "high";
  if (v.role === "processor" && !v.hasBreachSla) return "medium";
  return "low";
}
console.log(vendorRiskWorked({ role: "processor", regionEEA: false, adequacy: false, hasSCCs: true, tiaOnFile: false, hasBreachSla: true })); // high — SCCs without a TIA
console.log(vendorRiskWorked({ role: "processor", regionEEA: false, adequacy: true, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }));  // low — adequacy country, no SCCs needed
console.log(vendorRiskWorked({ role: "controller", regionEEA: false, adequacy: false, hasSCCs: true, tiaOnFile: true, hasBreachSla: true }));  // low — but see the role check in the exercise
```

The exercise below adds the role judgment the trace deliberately leaves out: a "controller" without a DPA is not a blocker — it is a different legal relationship that needs review, not a missing contract.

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

Not every gap kills a deal — but the order of severity is non-negotiable. **No DPA at all is a blocker** *where the vendor is a processor* (processing without an Art. 28 contract is unlawful per se; an independent controller or a joint-controller arrangement needs different analysis — see the guardrail above, and the exercise returns `"review"` for those roles rather than pretending a DPA is missing). A non-EEA processor without adequacy and without SCCs **with a TIA on file** is **high** (restricted transfer violation — see the law track). A missing breach SLA is **medium** (you can still meet your 72-hour duty if you contract hard enough). Everything else is **low** — track it, fix it at renewal. `"low"` is a triage result, not an approval: it only means no flag fired in this simplified model.

```javascript
function vendorRisk(vendor) {
  if (vendor.role === "processor" && !vendor.hasDpa) return "blocker";
  if (vendor.role === "processor" && !vendor.regionEEA && !vendor.adequacy && (!vendor.hasSCCs || !vendor.tiaOnFile)) return "high";
  if (vendor.role === "processor" && !vendor.hasBreachSla) return "medium";
  if (vendor.role === "controller" || vendor.role === "joint") return "review";
  return "low";
}
console.log(vendorRisk({ role: "processor", hasDpa: false, regionEEA: true, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }));  // blocker
console.log(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: false, hasSCCs: true, tiaOnFile: false, hasBreachSla: true }));  // high — SCCs without TIA
console.log(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: true, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }));   // low — adequacy country
```

## Who notifies whom, when

The chain is strict: the vendor notifies **you** "without undue delay" (your DPA should contract this to hours, not days); **you** notify the supervisory authority within **72 hours** of becoming aware (Art. 33); affected users get notified without undue delay for high-risk breaches (Art. 34). A vendor's slow notification silently consumes your 72-hour budget — which is exactly why the SLA is a contract term, not a courtesy.

@@quiz
Your analytics vendor — a processor — suffers a breach exposing your users' data. Who must notify the supervisory authority?
* You, the controller, within 72 hours of becoming aware — the vendor's duty is to notify YOU without undue delay per the DPA
- The vendor, because their systems were breached
- Both independently, within 48 hours each
- No one, unless users file complaints
? Art. 33 puts the SA-notification duty on the controller, within 72 hours of becoming aware. The vendor's duty is only to notify *you* without undue delay per the DPA — picking "the vendor, because their systems were breached" confuses the two duties, and a 48-hour split duty does not exist. Their delay eats your window, which is why the SLA is a contract term.

@@quiz
Under GDPR Art. 28(3), a processor contract MUST bind the processor to at least which set of obligations?
* Processing only on documented instructions, confidentiality, Art. 32 security, sub-processor controls, DSR assistance, breach notification, deletion/return, and audit rights
- Security measures and confidentiality only — the rest is best practice
- Only sub-processor approval and breach notification
- Whatever the vendor's standard terms offer, as long as a DPA exists
? Art. 28(3) lists all eight obligations. Security and confidentiality alone (the first distractor) omit sub-processor controls, breach notice, deletion, and more; sub-processor approval plus breach notice alone (second) omit security and instructions; and "whatever the standard terms offer" makes the vendor's template the standard, which it is not. A missing clause is a finding, and missing the contract entirely is unlawful processing where the vendor is a processor. A heading present but with no operative content — no hours, no named list, no deletion period — is a finding too: the checklist proves presence, legal review judges sufficiency.

@@quiz
Your CMP vendor wants to add a new sub-processor hosted in a third country. What rights does your DPA need to give you?
* The right to be informed of the change in advance and to object before it goes live
- Nothing special — sub-processors are the vendor's business
- Automatic approval rights, since the vendor is ISO 27001 certified
- The right to audit only after a breach occurs
? Art. 28(2)/(4) requires authorization with the controller informed of intended sub-processor changes in advance and a real opportunity to object — "the vendor's business" and audit-after-breach both remove the objection right, and ISO certification does not substitute for it. "We'll tell you after" is a compliance hole — and in a third country it is also a transfer question (SCCs + TIA).

@@drill
A vendor in a third country shows you signed SCCs and asks for sign-off. Name the two substance checks that must pass before you approve, beyond the SCCs existing.
= Transfer Impact Assessment (TIA) on file for the destination
= the DPA was signed by the entity that actually processes the data
= TIA + processing-entity signatory
? The SCCs alone prove the template was chosen. Post-Schrems II they must be paired with a Transfer Impact Assessment (and supplementary measures where the destination law is weak), and the signature must bind the processing entity, not a parent. Naming only "SCCs" is the presence trap; naming only the TIA misses the signatory trap.

@@flashcards
You use a processor with no data processing agreement at all. Is that merely informal, or unlawful per se, and which article's contract is missing? :: Unlawful per se: the Art. 28(3) contract is missing. Using a processor without a DPA is not an informal arrangement — it is a direct Art. 28 violation found before any code review.
Two companies use a vendor, but one determines purposes and means. Who bears GDPR liability for the whole chain? :: The entity that determines purposes and means — the controller — bears GDPR liability for the whole vendor chain. Delegating processing does not delegate liability; the DPA allocates duties, not responsibility.
A CMP vendor, analytics tool or cloud host processes data only on your instructions. What role is that, and what binds it? :: A processor: an entity processing data on the controller's behalf (CMP vendor, analytics, cloud), bound by the DPA. The DPA is what makes 'only on instructions' enforceable rather than a hope.
A processor adds another processor without your authorization. Who is that second entity, and what rights must you retain? :: A processor's processor (sub-processor). You must retain authorization rights over sub-processor changes and a right to object — a silent addition breaks both and invalidates the chain.
Your DPA is missing mandatory clauses on instructions, confidentiality, sub-processors and audit rights. Which article lists the eight, and why must they all be present? :: Art. 28(3) lists the eight mandatory clauses: instructions, confidentiality, security, sub-processors, DSR help, breach notice, deletion/return and audit rights. All eight must be present — a DPA missing one is incomplete, not 'mostly compliant'.
A DPA has a 'breach notice' heading but no hours or named contacts. Why is presence not sufficiency? :: Headings prove presence only. Hours, named contact lists and tested evidence need legal/DPO review — a breach-notice heading without hours cannot protect your own 72-hour Art. 33 window.
Two parties jointly decide purposes and means, so a one-way DPA does not fit. Which article's arrangement applies instead? :: Art. 26: a joint-controllership arrangement when two parties jointly decide purposes and means. A one-way DPA fits controller-processor, not joint control — using it there misstates who decides what.
You transfer personal data to a third country with a Commission template contract but no impact assessment. What is missing after Schrems II? :: The Transfer Impact Assessment alongside the Standard Contractual Clauses. Post-Schrems II, SCCs alone do not survive a weak destination law — the TIA plus supplementary measures are the missing half.
Your vendor notifies you after four days, blowing your 72-hour window. What contracted hours should have protected you? :: Contracted notification hours within which a vendor must notify YOU of a breach — short enough to leave you time inside your own 72-hour Art. 33 window. Four days of silence is a contract failure, not bad luck.
You become aware of a personal-data breach. How long until the supervisory authority must be notified, and when does the clock start? :: Art. 33: the controller notifies the supervisory authority within 72 hours of becoming aware of a personal-data breach, unless the breach is unlikely to risk rights and freedoms. Awareness, not forensic completion, starts the clock.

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
Tier 1 - concept: a gap list is triage over clause headings — an empty list means headings are present, not that the DPA is sufficient.
Tier 2 - approach: hardcode the required order once, then keep every clause that is not exactly `true` (missing keys count as gaps).
Tier 3 - code: `REQUIRED.filter((c) => dpa[c] !== true)` — `.filter` preserves your required order for free.
@@solution
function dpaClauseGaps(dpa) {
  const REQUIRED = ["instructions", "confidentiality", "security", "subProcessors", "dsrAssistance", "breachNotification", "deletionReturn", "auditRights"];
  return REQUIRED.filter((c) => dpa[c] !== true);
}
@@exercise Rank the vendor risk — role, adequacy, and TIA change the answer
Write `vendorRisk(vendor)` where vendor is `{ role, hasDpa, regionEEA, adequacy, hasSCCs, tiaOnFile, hasBreachSla }` (`role` is `'processor' | 'controller' | 'joint' | 'no-personal-data'`). Check in this order:
- A **processor** with no DPA → `"blocker"`.
- A **processor** outside the EEA, not in an adequacy country, and either without SCCs or with SCCs but no TIA on file → `"high"`.
- A **processor** missing a breach SLA → `"medium"`.
- A **controller** or **joint** controller → `"review"` (a different legal relationship, not a missing DPA).
- Everything else — including an EEA processor and a vendor handling no personal data → `"low"`.
@@starter
function vendorRisk(vendor) {
  throw new Error("TODO: implement vendorRisk");
}
@@tests
check(vendorRisk({ role: "processor", hasDpa: false, regionEEA: true, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }), "blocker", "processor without DPA = blocker, even EEA");
check(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }), "high", "non-EEA processor without SCCs");
check(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: false, hasSCCs: true, tiaOnFile: false, hasBreachSla: true }), "high", "SCCs without a TIA is still high");
check(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: true, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }), "low", "adequacy country needs no SCCs or TIA");
check(vendorRisk({ role: "processor", hasDpa: true, regionEEA: false, adequacy: false, hasSCCs: true, tiaOnFile: true, hasBreachSla: false }), "medium", "SCCs + TIA fine, no breach SLA");
check(vendorRisk({ role: "controller", hasDpa: false, regionEEA: false, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: false }), "review", "controller without a DPA is a different relationship, not a blocker");
check(vendorRisk({ role: "no-personal-data", hasDpa: false, regionEEA: false, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: false }), "low", "no personal data: no DPA, no transfer, no SLA needed");
check(vendorRisk({ role: "processor", hasDpa: true, regionEEA: true, adequacy: false, hasSCCs: false, tiaOnFile: false, hasBreachSla: true }), "low", "EEA processor needs no SCCs");
@@hint
Tier 1 - concept: the ranking judges the vendor's actual role and whether the transfer was *assessed* — a controller is not a missing DPA, and SCCs are not a TIA.
Tier 2 - approach: gate the processor-only branches on role first, then test adequacy before SCCs, and SCCs before the TIA; fall through to review, then low.
Tier 3 - code: `if (vendor.role === "processor" && !vendor.regionEEA && !vendor.adequacy && (!vendor.hasSCCs || !vendor.tiaOnFile)) return "high";`
@@solution
function vendorRisk(vendor) {
  if (vendor.role === "processor" && !vendor.hasDpa) return "blocker";
  if (vendor.role === "processor" && !vendor.regionEEA && !vendor.adequacy && (!vendor.hasSCCs || !vendor.tiaOnFile)) return "high";
  if (vendor.role === "processor" && !vendor.hasBreachSla) return "medium";
  if (vendor.role === "controller" || vendor.role === "joint") return "review";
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
Tier 1 - concept: red flags are questionnaire answers that predict a substantive failure — own-purpose use, unlimited retention, no sub-processor list, no security evidence.
Tier 2 - approach: pair each answer key with its flag code in the required output order, then keep only the pairs whose answer is exactly `true`.
Tier 3 - code: `PAIRS.filter(([key]) => answers[key] === true).map(([, code]) => code)`.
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
check(vendorNeedsLegalReview({ ...clean, transferMechanism: 'adequacy', tiaOnFile: false }).needsReview, false, "adequacy route needs no TIA");
check(vendorNeedsLegalReview({ ...clean, breachSlaHours: "24" }).reasons.includes('no breach SLA hours'), true, "string hours are not a usable SLA");
@@hint
Tier 1 - concept: the capstone looks past flags to substance — hours, named lists, a TIA paired with SCCs, and the right signatory.
Tier 2 - approach: collect reasons in the stated order, gating the TIA check on the `'sccs'` mechanism and the signatory check on a DPA existing.
Tier 3 - code: `if (typeof vendor.breachSlaHours !== 'number' || vendor.breachSlaHours <= 0) reasons.push('no breach SLA hours');` — the `typeof` guard catches `null` and string hours together.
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

@@text
## Try it, then Project 4

Next: **Project 4** caps the audit track — a launch-readiness audit that runs this ranking, the document checks, and the incident drills against one vendor stack. Sandbox check (exploratory, not credited): in **JP · Notice** mode, watch the Audit Log flag external sends until a notice is published — the same presence-vs-substance question, now about publication instead of a DPA.