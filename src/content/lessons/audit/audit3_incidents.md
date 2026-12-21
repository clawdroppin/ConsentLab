@@lesson audit3_incidents Incidents, DSARs & Cookie Walls
@@concepts incidents, dsar, cookie-walls, rights

@@objectives
- Run breach response under Articles 33–34: 72-hour notification from awareness, phased reporting, and when affected users must be told.
- Route DSARs on the one-month clock (plus a notified two-month extension) to the right handling path.
- Analyse cookie walls under the freely-given test, flagging the EDPB/CNIL parity formulation as unverified where this lesson says so.

@@text
Compliance isn't a launch checklist — it's an operating discipline. This lesson covers the three situations where a CMP engineer gets pulled into legal fire drills: data breaches, data subject requests, and cookie walls.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The 72-hour clock is arithmetic.** Compute the deadline, don't guess it:

```javascript
const discoveredAt = Date.now();
const deadline = discoveredAt + 72 * 3600 * 1000; // Art. 33
const hoursLeft = (deadline - Date.now()) / 3600000;
console.log("notification deadline in", hoursLeft.toFixed(1), "hours");
```

**2. The incident state machine.** Contain → assess → notify → document — each transition gated:

```javascript
const RUNBOOK = ["contain", "assess", "notify", "document"];
function nextState(state) { const i = RUNBOOK.indexOf(state); return i < RUNBOOK.length - 1 ? RUNBOOK[i + 1] : "closed"; }
let state = "contain";
state = nextState(state); console.log("after contain:", state);
state = nextState(state); console.log("after assess:", state);
```

**3. Notify thresholds.** Authority notification is the default; data-subject notification only when high risk:

```javascript
function notifyPlan(breach) {
  const toAuthority = breach.risk !== "unlikely"; // 72h unless unlikely to result in risk
  const toSubjects = breach.risk === "high";      // Art. 34
  return { toAuthority, toSubjects };
}
console.log(notifyPlan({ risk: "high" }), notifyPlan({ risk: "unlikely" }));
```

**4. DSAR routing.** Six rights, one query path — your receipts make it a lookup, not an investigation:

```javascript
const RIGHTS = ["access", "rectify", "erase", "restrict", "port", "object"];
function routeDsar(right) { return RIGHTS.includes(right) ? "fulfill from records" : "reject: not a right"; }
console.log(routeDsar("erase"), "|", routeDsar("demand"));
```

**5. The freely-given test.** Cookie walls fail when refusal costs the user the service:

```javascript
function consentFreelyGiven(hasGenuineAlternative) { return hasGenuineAlternative; }
console.log("free site, hard wall:", consentFreelyGiven(false), "| consent-or-pay with real alternative:", consentFreelyGiven(true));
```

**6. Run the quarterly drill.** Simulate → block → bump version → re-consent → export → assess:

```javascript
function drill() {
  const steps = ["simulate rogue tag", "block at CMP", "bump policyVersion", "force re-consent", "export audit log", "breach assessment"];
  return steps.length + " steps — teams that drill respond in hours";
}
console.log(drill());
```

## Breach response (Arts. 33-34)

When trackers or systems are compromised (a rogue tag, a leaked consent database, a vendor breach):
1. **Contain**: kill the flow — your CMP's block layer is the first responder. A well-built banner can *stop* a breach by refusing to load the compromised tag.
2. **Assess**: what personal data, how many subjects, what risk? (This is where the ROPA and DPIA earn their keep — you already documented the flows.)
3. **Notify the authority within 72h** (Art. 33) unless the breach is unlikely to result in risk; notify data subjects without undue delay when high risk (Art. 34).
4. **Document everything** — even when notification isn't required, the decision must be recorded (accountability).

The rationale is in the *judgments*, not the sequence. The 72-hour clock runs from when you become **aware** of the breach — not from when it started, and not from when you finish investigating — so "we were still assessing" does not stop the clock. "Unlikely to result in risk" is a risk assessment you must be able to defend (nature of the data, encryption, whether the attacker actually accessed anything), not a default you pick to save paperwork; if facts are still emerging, Art. 33(3) allows phased notification — notify what you know, then supplement — rather than waiting for certainty and missing the deadline. The authority notification and the data-subject notification are different duties with different thresholds: the authority is the default (unless unlikely risk), subjects only for high risk. And when a vendor is involved, your clock is already partly spent by the time they tell you — which is why the vendor-to-you SLA in the DPA (audit5) is an incident control, not a procurement detail.

The CMP engineer's role: incident runbooks that include "which tags to block, how to force re-consent (policyVersion bump), how to export audit logs as evidence."

## DSARs — Data Subject Access Requests

Users have the right to access (Art. 15), rectify (16), erase (17), restrict (18), port (20), and object (21) — plus CCPA's Know/Delete/Correct/Opt-out (law3). A DSAR about cookies requires the organization to produce: what was collected, from whom, why, how long retained, who received it. Your consent receipts, audit logs, and ROPA make DSAR response a *query*, not an investigation. Engineering requirements: searchable consent records by user/device id, retention enforcement (delete on schedule), and export tooling.

Rationale, not just a deadline: the EU clock is **one month** from receipt (Art. 12(3)), extendable by a further **two months** for complex or numerous requests — but only if you tell the requester, and why, within the first month. The exercise below simplifies this to a fixed 720/1080-hour SLA for routing practice; the real deadline is the shorter of "one month" and "one month plus a properly notified extension", and identity verification must be proportionate — demanding documents you don't need, or stalling while you verify, is itself a compliance failure. A DSAR about cookies also tests whether your receipts are *complete*: if you cannot show which purposes and vendors a device consented to, the gap is an engineering finding, not a legal technicality. Where a request conflicts with another legal duty (e.g., a statutory retention period), the answer is a reasoned partial response with legal review — not silent refusal.

## Cookie walls & the EDPB line

A **cookie wall** blocks content until consent. The position as commonly taught — and the one this lesson uses — is that pay-or-consent models are only lawful with a genuine alternative (e.g., a paid subscription or "pay-per-use" option that doesn't require consent), and that a free site with a hard wall and no alternative produces consent that is not freely given. A free site with a hard wall and no alternative = likely invalid consent.

> **Citation caution (checked 2026-12-21, G1):** the EDPB/CNIL one-click reject-parity and cookie-wall sources could not be re-fetched this round (all URLs returned 404), so treat "CNIL parity rule" and the exact EDPB formulation below as *unverified guidance*, not settled authority. Before you rely on a specific parity or price-proportionality test in a real audit, re-check the current EDPB consent guidelines and the relevant national DPA position. The underlying freely-given analysis (Art. 4(11), Recital 43) is what you should be able to defend either way.

The safe patterns:
- **Soft wall**: banner overlays but content remains usable; reject is one click (the claimed parity pattern — see citation caution).
- **Consent-or-pay**: only with a real, proportionate price and documented alternative; "pay or consent" is not a blanket safe harbour, and an extortionate price or a paywall that is itself a trap fails the same freely-given test.
- **Freely given test**: would the user reasonably feel free to refuse? If refusal costs them the service, consent is likely invalid. Ask the same question about granularity and dark patterns: a wall that hides "reject" behind a second screen, pre-ticks, or bundles purposes fails even if it technically offers a choice.

## Rights infrastructure a CMP must support

- **Access/erasure**: map device/browser identifiers to consent records; support deletion requests with proof.
- **Objection (Art. 21)**: legitimate-interests processing must honor objection — for cookies, objection ≈ opt-out; wire it to the same state machine.
- **Portability (Art. 20)**: consent receipts are machine-readable by design (JSON) — that's portability-friendly.
- **Do Not Sell/Share (CPRA)**: the 12-month US opt-out re-ask window only (eng2/law3) — honor the opt-out for ≥12 months before re-asking, without login when tied to the device. Not consent expiry.

## The incident drill

Run it quarterly: simulate a compromised marketing tag → block at CMP → bump policyVersion → force re-consent → export audit log → write the breach assessment. Teams that have run the drill respond in hours; teams that haven't respond in weeks.

@@quiz
A rogue tag starts exfiltrating user data. The first technical response from the CMP layer is:
* Block the tag at the CMP/blocking layer — prior blocking is the first-responder control
- Wait for the vendor to fix it
- Delete the privacy policy
- Notify users before containing
? Containment comes first because every minute the rogue tag runs extends the breach — and the 72-hour clock runs from awareness, not from the end of the investigation. A well-built block layer can stop a breach by refusing to execute the compromised tag. Only then assess scope and risk, then notify (authority within 72h unless unlikely risk; subjects without undue delay for high risk), and document the whole sequence including the decision not to notify, if that is the call.

@@quiz
Under GDPR, a controller must notify the supervisory authority of a personal data breach:
* Within 72 hours, unless unlikely to result in risk
- Within 30 days
- Only if users complain
- Never — it's voluntary
? Art. 33 puts the 72-hour duty on the controller, from becoming aware of the breach, and it is the default — the exception is only a breach unlikely to result in risk, a judgment you must document. Art. 34 is a separate, higher threshold: subjects are notified without undue delay only where the breach is likely to result in high risk. "Wait until we know everything" is not a defence — phased notification under Art. 33(3) exists precisely so you can notify what you know on time and supplement later.

@@quiz
A free website blocks all content behind a cookie wall with no alternative. Per EDPB/CNIL guidance this is:
* Likely invalid consent — not freely given; consent-or-pay needs a genuine alternative
- Fully lawful
- Required in the EU
- Only a UX issue
? Consent must be freely given (Art. 4(11)); freezing all content until consent, with no alternative, makes refusal cost the user the service — so the choice is not really free. Pay-or-consent is only a candidate fix when the paid alternative is genuine and proportionate. The specific CNIL/EDPB parity formulation is flagged unverified in this lesson (G1, 2026-12-21): defend the freely-given analysis from the facts and re-check current guidance before citing a one-click rule.

@@drill
List the six data subject rights a DSAR pipeline must handle (access, rectification, erasure, restriction, portability, objection).
= access, rectification, erasure, restriction, portability, objection
= access, deletion, correction, restriction, portability, objection
? Arts. 15-21: access, rectify, erase, restrict, port, object. (CCPA adds Know/Delete/Correct/Opt-out.) A DSAR pipeline needs one identity-verification step and then purpose-built handling per right — access is an export from receipts + ROPA, erasure is deletion plus vendor notification, objection is an opt-out wired into the same state machine as consent withdrawal. The EU deadline is one month, extendable by two for complex or numerous requests only with timely notice — the fixed 720/1080-hour figures in the exercises are routing simplifications, not the full rule.

@@flashcards
Art 33 :: 72h breach notification to the authority, from awareness (phased if needed)
DSAR deadline :: EU one month, +2 months only for complex/numerous requests with timely notice
Art 34 :: data-subject notification when high risk
DSAR :: data subject access request — access/rectify/erase/restrict/port/object
Cookie wall :: content blocked until consent — lawful only with genuine alternative
Consent-or-pay :: pay-per-use model — needs real, proportionate alternative
Objection (Art 21) :: legitimate-interests processing must honor objection ≈ opt-out
Incident drill :: quarterly simulate-breach runbook — hours vs weeks response
Retention enforcement :: delete on schedule — makes DSAR a query, not investigation

@@exercise Warm-up: SLA hours by region
EU GDPR gives 30 days (720 hours) to answer a DSAR; CCPA gives 45 days (1080 hours). This is a routing simplification: the real EU rule is one month, extendable by two months for complex or numerous requests with timely notice, and verification must be proportionate. Write `slaHours(region)` that returns `720` when `region === 'EU'` and `1080` for anything else (including `'US'` and unknown regions).
@@starter
function slaHours(region) {
  throw new Error("TODO: implement slaHours");
}
@@tests
check(slaHours('EU'), 720, "EU 720h");
check(slaHours('US'), 1080, "US 1080h");
check(slaHours('XX'), 1080, "unknown region falls back");
check(slaHours(undefined), 1080, "missing region falls back");
@@hint
A ternary: `region === 'EU' ? 720 : 1080`.
@@solution
function slaHours(region) {
  return region === "EU" ? 720 : 1080;
}
@@exercise Warm-up: Routes for a request type
The DSAR router maps request types to step lists. Write `routesForType(type)` that returns the step array for `'access'`, `'erase'`, `'optout'`, or `'complaint'` (use the exact routes from the capstone description) and an empty array `[]` for unknown/missing types — never throw.
@@starter
function routesForType(type) {
  throw new Error("TODO: implement routesForType");
}
@@tests
check(JSON.stringify(routesForType('access')), JSON.stringify(['identity-verify', 'consent-export', 'ropa-lookup']), "access routes");
check(JSON.stringify(routesForType('erase')), JSON.stringify(['identity-verify', 'delete-records', 'notify-vendors']), "erase routes");
check(JSON.stringify(routesForType('optout')), JSON.stringify(['apply-12-month', 'block-marketing']), "optout routes");
check(JSON.stringify(routesForType('complaint')), JSON.stringify(['legal-review', 'dpa-check']), "complaint routes");
check(JSON.stringify(routesForType('nonsense')), JSON.stringify([]), "unknown type");
check(JSON.stringify(routesForType(undefined)), JSON.stringify([]), "missing type");
@@hint
A lookup object plus `routesByType[type] || []`.
@@solution
function routesForType(type) {
  const routesByType = {
    access: ["identity-verify", "consent-export", "ropa-lookup"],
    erase: ["identity-verify", "delete-records", "notify-vendors"],
    optout: ["apply-12-month", "block-marketing"],
    complaint: ["legal-review", "dpa-check"],
  };
  return routesByType[type] || [];
}
@@exercise Write a DSAR router
Write `routeDsar(request)` returning `{ route: string[], slaHours: number }`. `request` = `{ type: 'access'|'erase'|'optout'|'complaint', region: 'EU'|'US' }`. Routes: `access` → `['identity-verify', 'consent-export', 'ropa-lookup']`; `erase` → `['identity-verify', 'delete-records', 'notify-vendors']`; `optout` → `['apply-12-month', 'block-marketing']`; `complaint` → `['legal-review', 'dpa-check']`. SLA hours: EU requests → 30 days = 720 hours; US (CCPA) → 45 days = 1080 hours. Complaints always add 'legal-review' first regardless of region.
@@starter
function routeDsar(request) {
  throw new Error("TODO: routeDsar");
}
@@tests
const acc = routeDsar({ type: 'access', region: 'EU' });
check(acc.route[0], 'identity-verify', "access starts with verify");
check(acc.slaHours, 720, "EU 720h");
check(routeDsar({ type: 'erase', region: 'US' }).slaHours, 1080, "US 1080h");
check(routeDsar({ type: 'optout', region: 'US' }).route.includes('apply-12-month'), true, "optout 12-month");
const comp = routeDsar({ type: 'complaint', region: 'EU' });
check(comp.route[0], 'legal-review', "complaint legal first");
check(comp.route.includes('dpa-check'), true, "complaint dpa-check");
@@hint
Map type → routes, region → slaHours; prepend legal-review for complaints.
@@solution
function routeDsar(request) {
  const routesByType = {
    access: ['identity-verify', 'consent-export', 'ropa-lookup'],
    erase: ['identity-verify', 'delete-records', 'notify-vendors'],
    optout: ['apply-12-month', 'block-marketing'],
    complaint: ['legal-review', 'dpa-check'],
  };
  const slaHours = request.region === 'EU' ? 720 : 1080;
  const route = routesByType[request.type] || [];
  return { route, slaHours };
}

@@text
## Sources & check date

Checked **2026-12-21**. GDPR Arts. 33–34 (breach notification), Art. 15–22 and the one-month DSAR clock, and the EDPB/CNIL cookie-wall line. The EDPB/CNIL one-click reject-parity sources could not be re-fetched in that check (**UNVERIFIED**) — defend the freely-given analysis (Art. 4(11), Recital 43) and re-check current guidance before citing a parity rule.
