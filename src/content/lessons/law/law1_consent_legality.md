@@lesson law1_consent_legality ePrivacy, GDPR Consent & DPA Enforcement
@@concepts eprivacy, gdpr, consent, dpas

@@objectives
- State the ePrivacy Article 5(3) storage/access rule and the GDPR Articles 4(11) and 7 validity conditions for consent.
- Apply Planet49 (C-673/17): pre-ticked boxes and 'continue browsing' are not consent, and withdrawal must be as easy as giving consent.
- Encode a consent-validity checklist (affirmative action, specificity, withdrawability) and explain DPA enforcement in practice.

@@text
Before you write a line of CMP code you must be able to state, precisely, *what the law requires*. This lesson covers the two legal instruments that shape every cookie banner you will ever build: the ePrivacy Directive (as national implementations) and the GDPR consent standard.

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

**4. Withdrawal parity (Art. 7(3)).** If accepting is one click, withdrawing must be ≤ one click deep:

```javascript
function withdrawalParity(acceptDepth, withdrawDepth) { return withdrawDepth <= acceptDepth; }
console.log("accept 1 click, withdraw 1 click:", withdrawalParity(1, 1));
console.log("accept 1 click, withdraw 3 clicks:", withdrawalParity(1, 3), "<- violation");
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
? The strictly-necessary exemption is narrow: transmission of a communication or a service explicitly requested. Analytics/pixels never qualify.

@@quiz
Per Planet49 (C-673/17), which practice is explicitly invalid consent?
* Pre-ticked checkboxes
- A toggle defaulting to OFF
- A banner with separate purpose toggles
- A logged consent receipt
? Planet49 held pre-ticked boxes are not affirmative action. Default-OFF toggles are fine — inactivity must mean refusal.

@@quiz
GDPR Art. 7(3) requires that withdrawing consent is:
* As easy as giving it
- Always faster than giving it
- Possible only via email to the DPO
- Not required if the site is small
? Art. 7(3): "It shall be as easy to withdraw as to give consent." This is why a persistent preferences trigger (floating icon) is a compliance feature, not decoration.

@@drill
List the five conditions for valid consent under GDPR Art. 4(11), in the order the article lists them (freely given, specific, informed, unambiguous affirmative action, plus the withdrawal condition from Art. 7(3)).
= freely given, specific, informed, unambiguous, withdrawable
= freely given, specific, informed, unambiguous affirmative action, as easy to withdraw
? The five: freely given / specific / informed / unambiguous by clear affirmative action / withdrawal as easy as giving.

@@flashcards
ePrivacy Art 5(3) :: the cookie rule — prior consent for any non-essential storage/access
Planet49 :: CJEU C-673/17 — pre-ticked boxes invalid; IP + time data can be personal
Cookie wall :: CNIL guidance (reported 2021, UNVERIFIED in 2026-12-21 G1 re-check) — reject must be one click, same layer as accept
Art 4(11) GDPR :: definition of consent — freely given, specific, informed, unambiguous
Art 7(3) GDPR :: withdrawal as easy as giving consent — drives persistent revoke UI
Art 7(1) GDPR :: controller must DEMONSTRATE consent — receipts, logs, versions
One-stop-shop :: GDPR Art. 56 — lead DPA = main establishment for GDPR supervision only; it does NOT select the ePrivacy cookie rule
Strictly necessary :: the only ePrivacy exemption — transmission or requested service

@@exercise Warm-up: Which methods are affirmative?
Planet49 killed pre-ticked boxes and "continue browsing". Write `isAffirmativeAction(method)` that returns `true` only when `method` is exactly `'click'` — every other value (`'pre-ticked'`, `'silence'`, `'scroll'`, `'continue'`) is invalid.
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
@@hint
One strict equality check. The capstone folds this into a multi-rule validator — same idea, more rules.
@@solution
function isAffirmativeAction(method) {
  return method === "click";
}
@@exercise Warm-up: Withdrawal parity
GDPR Art. 7(3): withdrawing consent must be *as easy as* giving it. Write `withdrawalParity(giveClicks, withdrawClicks)` that returns `true` when `withdrawClicks <= giveClicks` (withdrawal is no harder than giving), `false` otherwise.
@@starter
function withdrawalParity(giveClicks, withdrawClicks) {
  throw new Error("TODO: implement withdrawalParity");
}
@@tests
check(withdrawalParity(1, 1), true, "1 click to give, 1 to withdraw = parity");
check(withdrawalParity(2, 1), true, "easier withdrawal is fine");
check(withdrawalParity(1, 2), false, "harder withdrawal violates Art. 7(3)");
check(withdrawalParity(1, 0), true, "no withdraw needed = parity");
@@hint
A single comparison: `withdrawClicks <= giveClicks`.
@@solution
function withdrawalParity(giveClicks, withdrawClicks) {
  return withdrawClicks <= giveClicks;
}
@@exercise Encode the consent-validity checklist
Write `validateConsent(interaction)` that returns `{ valid: boolean, reasons: string[] }` for an object describing how consent was obtained: `{ method: 'click'|'pre-ticked'|'silence'|'scroll'|'continue', purposes: string[], withdrawable: boolean }`. Rules: `method` must be `'click'` (anything else → invalid, reason `"no affirmative action"`); `purposes` must contain at least one entry (else reason `"not specific"`); `withdrawable` must be `true` (else reason `"withdrawal harder than giving"`). Return `valid: true` with empty reasons only when all pass.
@@starter
function validateConsent(interaction) {
  throw new Error("TODO: implement validateConsent");
}
@@tests
check(validateConsent({ method: 'click', purposes: ['analytics'], withdrawable: true }), { valid: true, reasons: [] }, "valid click consent");
check(validateConsent({ method: 'pre-ticked', purposes: ['analytics'], withdrawable: true }).valid, false, "pre-ticked invalid");
check(validateConsent({ method: 'click', purposes: [], withdrawable: true }).valid, false, "no purposes invalid");
check(validateConsent({ method: 'click', purposes: ['analytics'], withdrawable: false }).valid, false, "not withdrawable invalid");
check(validateConsent({ method: 'scroll', purposes: ['x'], withdrawable: true }).reasons.includes("no affirmative action"), true, "reason surfaced");
const bad = validateConsent({ method: 'pre-ticked', purposes: [], withdrawable: false });
check(bad.valid, false, "all-bad invalid");
check(bad.reasons.length, 3, "all three reasons");
@@hint
Collect reasons into an array; valid = reasons.length === 0. Check method first, then purposes.length, then withdrawable.
@@solution
function validateConsent(interaction) {
  const reasons = [];
  if (interaction.method !== 'click') reasons.push('no affirmative action');
  if (!interaction.purposes || interaction.purposes.length === 0) reasons.push('not specific');
  if (!interaction.withdrawable) reasons.push('withdrawal harder than giving');
  return { valid: reasons.length === 0, reasons };
}

@@text
## Sources & check date

Checked **2026-12-21**. ePrivacy Directive Art. 5(3) (national implementations) and GDPR Arts. 4(11) and 7; CJEU Planet49 (C-673/17, 2019). The CNIL/EDPB reject-parity and cookie-wall specifics were **UNVERIFIED** in the 2026-12-21 G1 re-check (DPA/EDPB pages returned 404) — re-check current EDPB consent guidelines and national DPA guidance before relying on them.
