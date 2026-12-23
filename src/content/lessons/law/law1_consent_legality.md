@@lesson law1_consent_legality ePrivacy, GDPR Consent & DPA Enforcement
@@concepts eprivacy, gdpr, consent, dpas

@@objectives
- State the ePrivacy Article 5(3) storage/access rule and the GDPR Articles 4(11) and 7 validity conditions for consent.
- Apply Planet49 (C-673/17): pre-ticked boxes and 'continue browsing' are not consent, and withdrawal must be as easy as giving consent.
- Encode a consent-validity checklist (affirmative action, specificity, withdrawability) and explain DPA enforcement in practice.

@@text
Before you write a line of CMP code you must be able to state, precisely, *what the law requires*. This lesson covers the two legal instruments that shape every cookie banner you will ever build: the ePrivacy Directive (as national implementations) and the GDPR consent standard.

## Prerequisites
- Required: web1–web5 (what a cookie and a request actually are) — you cannot judge a storage act until you can see one in DevTools.
- Optional: none for this lesson. law2 assumes this lesson's consent vocabulary; keep it open alongside law2.
- Nothing here is locked: you can continue without the web track, but the "see it in Network" checks will mean less.

## Why it matters
A pre-ticked analytics box is the fastest way to turn a working banner into an enforcement file. The cookie fires before any choice, the receipt records "consent" the visitor never gave, and the DPA asks for evidence you cannot produce — because Art. 7(1) puts the burden of demonstration on the controller. Watch it fail: in the sandbox, set the region to **EU**, leave consent unset, and open DevTools → Network. In a correct build, non-essential trackers stay silent. If an analytics request fires before a decision, that is the Planet49 failure this lesson teaches you to prevent — not a UX shortcut.

## Which rule applies, where, and to whom — scope first
Consent rules are not one global switch. Two different questions must be answered separately for every storage act:

1. **Which national ePrivacy rule governs this storage/access?** The ePrivacy Directive Art. 5(3) is implemented nationally — PECR in the UK, the TTDSG in Germany, CNIL-enforced guidance in France. The rule follows the visitor's location for the storage act, not the controller's headquarters.
2. **Which DPA leads GDPR supervision?** One-stop-shop (GDPR Art. 56) allocates supervisory authority by the controller's main establishment. It does **not** select the cookie rule.

So a Berlin visitor's analytics cookie is judged under Germany's transposition even if the controller is established in Ireland, while the Irish DPA may still lead GDPR supervision. Jurisdiction selection is per-act, not per-company.

## Named misconceptions (corrected here, probed below)
- **"Consent is the universal basis."** Consent is one GDPR basis (Art. 6(1)(a)) and the ePrivacy storage gate; it does not license transfers, override purpose limitation, or substitute for a DPA. A valid consent receipt does not make a Chapter V transfer lawful.
- **"Strictest-wins is the law."** No statute says that. Applicability follows GDPR Art. 3 and the national ePrivacy transposition; serving the strictest ruleset on conflicting signals is a conservative engineering heuristic (law4), not a legal rule.
- **"One-stop-shop picks the cookie law."** See above: Art. 56 allocates supervision, not storage rules.
- **"Pre-ticked / continue-browsing = consent."** Planet49: no. Affirmative action is required.
- **"A small site may skip withdrawal."** Art. 7(3) has no size exception, and a revoke path must exist and be reachable — zero clicks to withdraw is not parity, it is a missing path.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. What makes consent valid** — four booleans, four legal conditions. Pre-ticked boxes fail the affirmative-action test by definition:

```javascript
function isValidConsent(choice) {
  return choice.affirmative && !choice.preTicked && choice.informed && choice.withdrawable;
}
console.log("pre-ticked box (Planet49):", isValidConsent({ affirmative: true, preTicked: true, informed: true, withdrawable: true }));
console.log("default-off toggle:", isValidConsent({ affirmative: true, preTicked: false, informed: true, withdrawable: true }));
```

**2. Only one of these is an affirmative action.** Silence, scrolling and pre-ticks are all invalid:

```javascript
const signals = { scroll: false, silence: false, preTicked: false, click: true };
console.log("counts as consent:", Object.entries(signals).filter(([, v]) => v).map(([k]) => k));
```

**3. The strictly-necessary exemption is narrow.** Transmission or an explicitly requested service — analytics never qualifies:

```javascript
function isExempt(purpose) { return purpose === "transmission" || purpose === "requested-service"; }
console.log("cart cookie:", isExempt("requested-service"));
console.log("analytics cookie:", isExempt("analytics"));
```

**4. Withdrawal parity (Art. 7(3)).** If accepting is one click, withdrawing must be ≤ one click deep — and a revoke path must actually exist:

```javascript
function withdrawalParity(acceptDepth, withdrawDepth) { return withdrawDepth >= 1 && withdrawDepth <= acceptDepth; }
console.log("accept 1 click, withdraw 1 click:", withdrawalParity(1, 1));
console.log("accept 1 click, withdraw 3 clicks:", withdrawalParity(1, 3), "<- violation");
console.log("no revoke path at all:", withdrawalParity(1, 0), "<- violation: no path is not parity");
```

**5. The controller must DEMONSTRATE consent (Art. 7(1)).** The receipt is not bureaucracy — it is the burden of proof sitting on your side:

```javascript
const receipt = { consentId: "uuid", timestamp: "2026-12-17T00:00:00Z", policyVersion: 3, categories: { analytics: false } };
console.log("evidence fields an auditor can check:", Object.keys(receipt).length);
```

## ePrivacy Article 5(3): the cookie rule

The ePrivacy Directive (2002/58/EC, Art. 5(3)) is the reason cookie banners exist at all. Its rule, as implemented nationally: **no non-essential storage or access may occur without prior, informed consent** — with one narrow exemption for storage/access that is *strictly necessary* to (a) transmit a communication, or (b) provide a service explicitly requested by the user.

The CJEU judgment in **Planet49 (C-673/17, 2019)** killed two shortcuts forever: pre-ticked checkboxes are invalid consent, and "continue browsing = consent" is not consent. National DPAs then enforced this: the **CNIL cookie-wall guidance (reported as 2021)** is commonly described as requiring rejecting to be as easy as accepting (one click, same layer). *Unverified in the 2026-12-21 G1 re-check*: the CNIL and EDPB pages could not be re-fetched (404s), so treat the reject-parity specifics as reported guidance, not as a claim verified here — Planet49 itself is the verified core. Continued fines against Google/Amazon/Facebook/Meta in France (2021–2024) forced "Reject all" buttons into the first layer across the EU.

## What "valid consent" means under GDPR Art. 4(11) & 7

Five conditions, each mapping to a concrete engineering requirement:

1. **Freely given** — no bundling consent with service delivery (cookie walls fail here unless a genuine alternative exists); no penalty for refusing.
2. **Specific** — consent per purpose. "I agree" to one blob is not specific consent for analytics + marketing + personalization separately.
3. **Informed** — you must name the controllers, purposes, retention, and rights, *before* the choice.
4. **Unambiguous, by clear affirmative action** — silence, pre-ticked boxes, continued scrolling are all invalid. Your click on a purpose-specific toggle is the affirmative act.
5. **As easy to withdraw as to give (Art. 7(3))** — a revoke path must exist, be reachable, and be persistent. If accepting is one click, withdrawal must be ≤ one click deep from any page.

Art. 7(1) also requires the controller to **demonstrate** consent — hence consent receipts, versioned policy records, and audit logs. That is not bureaucracy; it is the legal burden of proof sitting on *your* side of the table.

## DPA enforcement in practice

Supervisory authorities (CNIL, DPA DE/BE/IE, AEPD, AP-DM) fine on patterns: missing reject parity, dark-pattern banners, no revoke path, transferring data without SCCs.

**One-stop-shop is not ePrivacy regime selection.** One-stop-shop (GDPR Art. 56) allocates *supervisory authority* for cross-border GDPR processing: the lead authority is where the controller's main establishment sits, and other DPAs normally cooperate through it. It does **not** decide which cookie law applies to a visitor, or whether consent is needed for storage/access — that is the national transposition of ePrivacy Art. 5(3) (PECR in the UK, the national implementation elsewhere) together with GDPR Art. 3 territorial scope. Geo-logic must therefore answer two different questions: (1) which *national ePrivacy rule* governs this storage act, and (2) which DPA leads GDPR supervision. Conflating them — e.g. "lead authority is in Ireland, so the Irish rule applies to every visitor" — is a category error.

@@quiz
A site sets an analytics cookie before the user clicks anything, arguing "it's needed for the service the user requested." Under ePrivacy Art. 5(3) this is:
* Not exempt — analytics is not strictly necessary for the requested service, so prior consent is required
- Exempt, because the user asked for a webpage
- Legal if the cookie is first-party
- Legal if the cookie expires in 24 hours
? The strictly-necessary exemption is narrow: transmission of a communication or a service explicitly requested. "The user asked for a webpage" mistakes any page load for an explicitly requested *service* needing analytics — it is not. First-party status and a short expiry change nothing about the exemption test: the question is necessity, not who sets the cookie or how long it lives. Analytics fails on necessity alone.

@@quiz
Per Planet49 (C-673/17), which practice is explicitly invalid consent?
* Pre-ticked checkboxes
- A toggle defaulting to OFF
- A banner with separate purpose toggles
- A logged consent receipt
? Planet49 held pre-ticked boxes are not affirmative action — the visitor never acted. A default-OFF toggle is the opposite error-free pattern: inactivity means refusal. Separate purpose toggles supply the specificity Planet49's purpose context requires, and a logged receipt serves Art. 7(1) demonstration; neither is a consent defect.

@@quiz
GDPR Art. 7(3) requires that withdrawing consent is:
* As easy as giving it
- Always faster than giving it
- Possible only via email to the DPO
- Not required if the site is small
? Art. 7(3) sets a parity rule, not a speed bonus: "as easy to withdraw as to give." "Always faster" overstates the duty, email-only buries withdrawal behind a harder channel, and there is no small-site exception — size is not in Art. 7(3). This is why a persistent preferences trigger (floating icon) is a compliance feature, not decoration, and why a missing revoke path (zero clicks) fails parity rather than satisfying it.

@@quiz
Jurisdiction selection: a shop's main establishment is in Ireland, but a visitor in the **UK** lands on the site and an analytics cookie is set from a pre-ticked box. Which combination is correct?
* UK PECR decides the cookie consent (national transposition for the UK visitor's storage act); the Irish lead DPA supervises GDPR separately under Art. 56
- Irish national law decides the cookie, because the lead DPA is in Ireland
- GDPR Art. 56 decides cookie consent directly, so no national cookie rule applies
- No consent is needed, because the UK has an adequacy arrangement with the EU
? The cookie question and the supervision question have different answers. PECR is the UK's transposition of ePrivacy Art. 5(3), so it governs this storage act for a UK visitor; Art. 56 allocates *supervisory* authority to Ireland, which says nothing about which cookie rule applies. Adequacy concerns transfers of personal data, not whether storage needs prior consent — conflating the two is the category error this lesson warns against. The pre-tick would fail under either national rule anyway (Planet49).

@@drill
Name the four conditions in the GDPR Art. 4(11) definition of consent, then name the separate Art. 7(3) withdrawal condition. Keep the two articles distinct.
= freely given, specific, informed, unambiguous; Art 7(3): as easy to withdraw as to give
= freely given, specific, informed, unambiguous by clear affirmative action; withdrawal as easy as giving (Art 7(3))
? Art. 4(11) defines consent as freely given, specific, informed and unambiguous — four conditions. The fifth requirement in this lesson's checklist, withdrawal parity, comes from Art. 7(3), not from Art. 4(11): a list that calls withdrawal an Art. 4(11) element, or that drops freely-given/informed and keeps only "click + withdrawable", has confused definition with the Art. 7 duty. All four Art. 4(11) conditions plus Art. 7(3) are needed for a valid record.

@@flashcards
A site loads an analytics cookie before any choice, arguing GDPR processing consent is enough. What rule blocks it, and at which layer? :: ePrivacy Art. 5(3) governs the storage/access act itself: prior consent is required for any non-essential storage or access, regardless of the GDPR processing basis. Processing consent and the cookie gate are separate layers; passing one does not waive the other.
A banner ships with marketing pre-ticked and the team collects IP and time data. Which case invalidates the pre-ticked box, and what else does it establish? :: CJEU C-673/17 (Planet49): pre-ticked boxes are not a clear affirmative action, so consent is invalid. The same case establishes that IP addresses and time data can be personal data — the collection itself needs a lawful basis, not just the box.
A site blocks all content until consent, and the team cites CNIL parity guidance reported in 2021 as settled law. What must reject look like, and what is the status flag? :: Reject must be one click, at the same layer as accept, with equal weight. But the CNIL guidance was reported in 2021 and was UNVERIFIED in the 2026-12-21 G1 re-check — teach the parity rule, and keep the verification flag on the citation.
A visitor clicks nothing but stays on the page for an hour. Does staying count as consent under any reading? :: No. Silence and inactivity fail the consent definition: freely given, specific, informed and unambiguous. Consent requires a clear affirmative action; presence on the page is not one.
Consent was one click to give but requires a support ticket to withdraw. Which rule makes that asymmetry unlawful, and what UI does it drive? :: Withdrawal must be as easy as giving consent (GDPR Art. 7(3)). That drives a persistent, one-action revoke control in the UI — a support-ticket path makes withdrawal harder than opt-in and breaks the symmetry the article requires.
A DPA asks to demonstrate that a specific visitor consented to analytics. Which duty applies, and what evidence satisfies it? :: The controller must demonstrate consent (Art. 7(1) accountability). Satisfy it with versioned receipts and server-side logs showing categories, timestamp, policy version and consentId — a banner screenshot or a vendor's word proves neither who agreed nor under which policy.
A German company has its main establishment in Ireland and loads cookies for French visitors. Does the Irish lead DPA also select the cookie rule? :: No. GDPR Art. 56 makes the main establishment the lead supervisory authority for GDPR supervision only; it does not select the ePrivacy cookie rule, which follows the national law of the visitor's state. Two different authorities govern the two layers.
A session cookie stores only what is needed to transmit a message, and another is strictly necessary for the requested service. Which are exempt, and on what two tests? :: Only storage that is strictly necessary for the transmission of a communication or for providing a service explicitly requested by the user is exempt. Both tests — transmission, or requested service — must be met; 'useful for analytics' or 'common on the web' meets neither.
A UK visitor loads an analytics cookie and the team claims Brexit deregulated cookies. What governs, and who enforces it? :: The UK transposition of ePrivacy Art. 5(3) still governs UK visitors' storage acts, enforced by the ICO. Post-Brexit UK cookie law mirrors the EU prior opt-in model; deregulation is a myth that would fail the first audit.
A teammate claims consent licenses data transfers and overrides purpose limitation. Why is that not a universal basis? :: Consent is one GDPR basis and the storage gate — it does not license Chapter V transfers (which need their own mechanism) and does not override purpose limitation. Treating consent as a master key smuggles unassessed transfers and repurposing past their own rules.

@@text
## Worked example — judge one real banner before you code it
Trace this case by hand; the first exercise changes the facts. A shop in Paris serves a visitor in **France**. The banner shows one pre-ticked "Accept all" box covering analytics, marketing and personalization in a single blob, names no controllers or retention, and offers no revoke link.

```javascript
// Facts, as the auditor sees them:
//   method: 'pre-ticked'  -> no affirmative action (Planet49)
//   purposes: ['all']     -> one blob, not per-purpose specificity
//   informed: false       -> no controllers / purposes / retention named first
//   freelyGiven: true     -> refusal is possible (no cookie wall here)
//   withdrawable: false   -> no revoke path exists at all
function assessBanner(facts) {
  const reasons = [];
  if (facts.method !== "click") reasons.push("no affirmative action");
  if (!facts.freelyGiven) reasons.push("not freely given");
  if (!facts.informed) reasons.push("not informed");
  if (!facts.purposes.length) reasons.push("not specific");
  if (!facts.withdrawable) reasons.push("not withdrawable");
  return { valid: reasons.length === 0, reasons };
}
console.log(assessBanner({ method: "pre-ticked", purposes: ["all"], informed: false, freelyGiven: true, withdrawable: false }));
// -> { valid: false, reasons: ["no affirmative action", "not informed", "not withdrawable"] }
// Note: purposes ["all"] passes the length check — the blob is a specificity
// failure the length test alone cannot see; the capstone exercise fixes the
// input shape (per-purpose names) so specificity is checkable.
console.log(assessBanner({ method: "click", purposes: ["analytics", "marketing"], informed: true, freelyGiven: true, withdrawable: true }));
// -> { valid: true, reasons: [] }
```

Two lessons from the trace: (1) one failure is enough to invalidate — the function collects *all* reasons so the fix list is complete; (2) the first exercise below narrows to the method test only, on facts the trace did not show (silence, scroll, continue, unknown strings). The capstone then re-expands to all five conditions.

@@exercise Warm-up: Which methods are affirmative?
Planet49 killed pre-ticked boxes and "continue browsing". Write `isAffirmativeAction(method)` that returns `true` only when `method` is exactly `'click'` — every other value (`'pre-ticked'`, `'silence'`, `'scroll'`, `'continue'`, or anything else) is invalid.
@@starter
function isAffirmativeAction(method) {
  throw new Error("TODO: implement isAffirmativeAction");
}
@@tests
check(isAffirmativeAction("click"), true, "click is the only affirmative action");
check(isAffirmativeAction("pre-ticked"), false, "pre-ticked is invalid (Planet49)");
check(isAffirmativeAction("silence"), false, "silence is invalid");
check(isAffirmativeAction("scroll"), false, "scroll is invalid");
check(isAffirmativeAction("continue"), false, "continued browsing is invalid");
check(isAffirmativeAction("hover"), false, "unknown method rejected — only an explicit click counts");
check(isAffirmativeAction(""), false, "empty method rejected");
@@hint
Tier 1 — concept: an affirmative action is an explicit act by the visitor; inactivity, defaults and unknown signals are not acts.
Tier 2 — approach: do not enumerate the invalid methods — decide what single value counts and reject everything else, so future signal names fail closed.
Tier 3 — code: one strict equality check against `"click"`; no case folding, no truthiness test.
@@solution
function isAffirmativeAction(method) {
  return method === "click";
}
@@exercise Warm-up: Withdrawal parity
GDPR Art. 7(3): withdrawing consent must be *as easy as* giving it. Write `withdrawalParity(giveClicks, withdrawClicks)` that returns `true` only when a revoke path exists (`withdrawClicks >= 1`) and withdrawal is no harder than giving (`withdrawClicks <= giveClicks`). Zero clicks means *no path*, which fails — it is not "easier".
@@starter
function withdrawalParity(giveClicks, withdrawClicks) {
  throw new Error("TODO: implement withdrawalParity");
}
@@tests
check(withdrawalParity(1, 1), true, "1 click to give, 1 to withdraw = parity");
check(withdrawalParity(2, 1), true, "easier withdrawal is fine");
check(withdrawalParity(1, 2), false, "harder withdrawal violates Art. 7(3)");
check(withdrawalParity(1, 0), false, "no revoke path (0 clicks) is not parity — a reachable path is required");
check(withdrawalParity(2, 2), true, "equal depth at two clicks is still parity");
@@hint
Tier 1 — concept: Art. 7(3) is a parity rule between giving and withdrawing, plus the requirement that a withdrawal path exists at all.
Tier 2 — approach: combine the two requirements — the withdrawal depth must be at least one click and no greater than the giving depth.
Tier 3 — code: `withdrawClicks >= 1 && withdrawClicks <= giveClicks`.
@@solution
function withdrawalParity(giveClicks, withdrawClicks) {
  return withdrawClicks >= 1 && withdrawClicks <= giveClicks;
}
@@exercise Encode the consent-validity checklist
Write `validateConsent(interaction)` returning `{ valid: boolean, reasons: string[] }`. `interaction` is `{ method, purposes: string[], withdrawable: boolean, freelyGiven: boolean, informed: boolean }`. All five Art. 4(11)/7 conditions must hold: `method` must be `'click'` (else `"no affirmative action"`); `freelyGiven` must be `true` (else `"not freely given"`); `informed` must be `true` (else `"not informed"`); `purposes` must be a non-empty array of non-empty purpose names (else `"not specific"` — a missing or blank list is not per-purpose consent); `withdrawable` must be `true` (else `"not withdrawable"`). Return `valid: true` with empty reasons only when all five pass, and collect every failing reason (do not stop at the first).
@@starter
function validateConsent(interaction) {
  throw new Error("TODO: implement validateConsent");
}
@@tests
check(validateConsent({ method: 'click', purposes: ['analytics', 'marketing'], withdrawable: true, freelyGiven: true, informed: true }), { valid: true, reasons: [] }, "valid click consent with per-purpose list");
check(validateConsent({ method: 'pre-ticked', purposes: ['analytics'], withdrawable: true, freelyGiven: true, informed: true }).valid, false, "pre-ticked invalid (Planet49)");
check(validateConsent({ method: 'click', purposes: ['analytics'], withdrawable: true, freelyGiven: false, informed: true }).reasons.includes("not freely given"), true, "bundled consent flagged — freely given is a separate condition");
check(validateConsent({ method: 'click', purposes: ['analytics'], withdrawable: true, freelyGiven: true, informed: false }).reasons.includes("not informed"), true, "uninformed choice flagged");
check(validateConsent({ method: 'click', purposes: [], withdrawable: true, freelyGiven: true, informed: true }).reasons.includes("not specific"), true, "empty purposes invalid");
check(validateConsent({ method: 'click', purposes: [''], withdrawable: true, freelyGiven: true, informed: true }).reasons.includes("not specific"), true, "blank purpose name is not specific consent");
check(validateConsent({ method: 'click', purposes: ['analytics'], withdrawable: false, freelyGiven: true, informed: true }).valid, false, "not withdrawable invalid");
check(validateConsent({ method: 'scroll', purposes: ['x'], withdrawable: true, freelyGiven: true, informed: true }).reasons.includes("no affirmative action"), true, "reason surfaced for scroll");
const bad = validateConsent({ method: 'pre-ticked', purposes: [], withdrawable: false, freelyGiven: false, informed: false });
check(bad.valid, false, "all-bad invalid");
check(bad.reasons.length, 5, "all five reasons collected, not just the first");
@@hint
Tier 1 — concept: validity is a five-condition checklist from Art. 4(11) and Art. 7(3) — method, freely given, informed, specific, withdrawable — and one failure invalidates the whole record.
Tier 2 — approach: test each condition independently and append a reason per failure, in a fixed order; validity is "no reasons", never an early return, so the learner sees every defect.
Tier 3 — code: push `"no affirmative action"`, `"not freely given"`, `"not informed"`, `"not specific"`, `"not withdrawable"` in that order; specificity needs an array check plus an `every(p => typeof p === "string" && p.trim())` check.
@@solution
function validateConsent(interaction) {
  const reasons = [];
  if (interaction.method !== 'click') reasons.push('no affirmative action');
  if (interaction.freelyGiven !== true) reasons.push('not freely given');
  if (interaction.informed !== true) reasons.push('not informed');
  if (!Array.isArray(interaction.purposes) || interaction.purposes.length === 0 ||
      !interaction.purposes.every((p) => typeof p === 'string' && p.trim().length > 0)) {
    reasons.push('not specific');
  }
  if (interaction.withdrawable !== true) reasons.push('not withdrawable');
  return { valid: reasons.length === 0, reasons };
}

@@text
## Try it, then Lab 2
Next: **Lab 2 — Anti-Dark-Pattern UI & Choice Symmetry** builds the banner this lesson judged — Accept and Reject on equal footing, exactly the Art. 7(3)/reject-parity symmetry above.

Sandbox check (exploratory, not credited): set the region to **EU**, leave consent unset, and open DevTools → Network. Expected: non-essential trackers do not fire before a decision. Then use the banner's Accept-all and Reject-all paths and confirm both are one click deep from the first layer. If Reject needs more clicks than Accept, you have reproduced the enforcement pattern.

## Sources & check date

Checked **2026-12-21**. ePrivacy Directive Art. 5(3) (national implementations) and GDPR Arts. 4(11) and 7; CJEU Planet49 (C-673/17, 2019). The CNIL/EDPB reject-parity and cookie-wall specifics were **UNVERIFIED** in the 2026-12-21 G1 re-check (DPA/EDPB pages returned 404) — re-check current EDPB consent guidelines and national DPA guidance before relying on them.
