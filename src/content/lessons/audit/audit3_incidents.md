@@lesson audit3_incidents Incidents, DSARs & Cookie Walls
@@concepts incidents, dsar, cookie-walls, rights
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

The CMP engineer's role: incident runbooks that include "which tags to block, how to force re-consent (policyVersion bump), how to export audit logs as evidence."

## DSARs — Data Subject Access Requests

Users have the right to access (Art. 15), rectify (16), erase (17), restrict (18), port (20), and object (21) — plus CCPA's Know/Delete/Correct/Opt-out (law3). A DSAR about cookies requires the organization to produce: what was collected, from whom, why, how long retained, who received it. Your consent receipts, audit logs, and ROPA make DSAR response a *query*, not an investigation. Engineering requirements: searchable consent records by user/device id, retention enforcement (delete on schedule), and export tooling.

## Cookie walls & the EDPB line

A **cookie wall** blocks content until consent. The EDPB and several DPAs (CNIL 2021) say: pay-or-consent models are only lawful with a genuine alternative (e.g., a paid subscription or "pay-per-use" option that doesn't require consent). A free site with a hard wall and no alternative = invalid consent (freely given fails). The safe patterns:
- **Soft wall**: banner overlays but content remains usable; reject is one click (CNIL parity rule).
- **Consent-or-pay**: only with a real, proportionate price and documented alternative.
- **Freely given test**: would the user reasonably feel free to refuse? If refusal costs them the service, consent is likely invalid.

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
? A well-built block layer can stop a breach by refusing to execute the compromised tag. Contain first, then assess, then notify (72h).

@@quiz
Under GDPR, a controller must notify the supervisory authority of a personal data breach:
* Within 72 hours, unless unlikely to result in risk
- Within 30 days
- Only if users complain
- Never — it's voluntary
? Art. 33: 72 hours to the authority; Art. 34 adds data-subject notification for high risk.

@@quiz
A free website blocks all content behind a cookie wall with no alternative. Per EDPB/CNIL guidance this is:
* Likely invalid consent — not freely given; consent-or-pay needs a genuine alternative
- Fully lawful
- Required in the EU
- Only a UX issue
? Freezing content until consent without a real alternative fails the "freely given" condition — CNIL's 2021 ruling targeted exactly this.

@@drill
List the six data subject rights a DSAR pipeline must handle (access, rectification, erasure, restriction, portability, objection).
= access, rectification, erasure, restriction, portability, objection
= access, deletion, correction, restriction, portability, objection
? Arts. 15-21: access, rectify, erase, restrict, port, object. (CCPA adds Know/Delete/Correct/Opt-out.)

@@flashcards
Art 33 :: 72h breach notification to the authority
Art 34 :: data-subject notification when high risk
DSAR :: data subject access request — access/rectify/erase/restrict/port/object
Cookie wall :: content blocked until consent — lawful only with genuine alternative
Consent-or-pay :: pay-per-use model — needs real, proportionate alternative
Objection (Art 21) :: legitimate-interests processing must honor objection ≈ opt-out
Incident drill :: quarterly simulate-breach runbook — hours vs weeks response
Retention enforcement :: delete on schedule — makes DSAR a query, not investigation

@@exercise Warm-up: SLA hours by region
EU GDPR gives 30 days (720 hours) to answer a DSAR; CCPA gives 45 days (1080 hours). Write `slaHours(region)` that returns `720` when `region === 'EU'` and `1080` for anything else (including `'US'` and unknown regions).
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