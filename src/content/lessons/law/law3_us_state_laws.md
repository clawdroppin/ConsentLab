@@lesson law3_us_state_laws CCPA/CPRA, GPC & the Opt-Out Patchwork
@@concepts ccpa, gpc, optout, us-law

@@objectives
- Distinguish sale from sharing, and sensitive personal information (Right to Limit under CPRA) from a general opt-out, in US state law.
- Resolve a US visitor's regime: state coverage, GPC as an applicable-state opt-out, minor opt-in ages (CA under 16 / under 13 parental, DE/CT/UT under 18), and re-ask windows.
- Distinguish the CCPA/CPRA sale/share opt-out from Colorado-type targeted-advertising opt-outs.

@@text
The US has no single privacy law — it has a growing patchwork of state statutes, and the differences change your banner's *behavior*, not just its copy. This is the lesson where "opt-in vs opt-out" stops being a slogan and becomes a state machine.

## Prerequisites
- Required: **law1_consent_legality** (opt-in vs opt-out, withdrawal parity) and **law2_gdpr_principles** (why the EU gate differs). GPC is introduced here; Lab 6 later drills the signal itself.
- Optional: web1–web5 for seeing tracker requests fire before any choice in US mode.
- Nothing is locked: continue without law1/law2, but do not apply EU prior-consent logic to a US visitor — that is the central error this lesson exists to prevent.

## Why it matters
In the EU, a marketing pixel firing before consent is a violation. In California, the same firing is the default — processing proceeds until the consumer opts out. A CMP that hard-codes one behaviour for both regions is wrong in one of them by construction. Watch it: in the sandbox, set the region to **US** and leave consent unset — trackers show FIRED / COOKIELESS PING states. Switch to **EU** and the same trackers are BLOCKED until a decision. The region lever, not the banner copy, is what changes the legal behaviour.

## Which rule applies, where, and to whom — scope first
US privacy law is scoped by three facts, in this order:

1. **State.** The visitor's state decides which statute (if any) applies. CA = CCPA/CPRA; CO/CT/VA/UT/TX/DE = comprehensive laws in this lesson's model; many other states have no comprehensive law in this model.
2. **Business scope.** Comprehensive laws apply only to businesses meeting thresholds (revenue, consumer counts, share of revenue from sale). An out-of-scope business has no duties under that statute even for a covered state.
3. **Person and purpose.** Minors and sensitive data change the rule *within* a state: CA under-16 sale/share needs prior authorization; CT/DE/UT under-18 targeted advertising needs opt-in; sensitive PI in CA gets a Limit right, not an opt-out. Age alone, without purpose, never decides.

A resolver that answers from state alone — or that honours GPC everywhere a comprehensive law exists — has skipped two of the three scope questions. The capstone exercise below takes all three.

## Named misconceptions (corrected here, probed below)
- **"Consent is a universal basis."** US comprehensive laws are opt-out for adults: no prior consent is needed for the processing the statute permits. Consent (opt-in) appears only where a specific rule requires it — e.g. minors, or sensitive-data rules in some states.
- **"GPC is a global override."** GPC is a browser opt-out signal honoured only where a state's law recognises universal opt-out mechanisms — California (AB 1222 / CPRA regs) and, on phased-in state-specific schedules, others. It is inert in the EU/UK and Japan, and assuming every comprehensive state honours it on the same date is false.
- **"Strictest-wins is the law."** No statute says that. US applicability follows state law and thresholds; "serve the strictest ruleset" is a geo-logic heuristic (law4), not a rule a visitor's rights turn on.
- **"Sale requires money."** Sale = monetary *or other valuable* consideration; sharing needs no consideration at all — only cross-context behavioral advertising.
- **"Sensitive PI = general opt-in."** California gives a Right to Limit (separate control). Some other states require consent for certain sensitive-data processing. Neither rule exports across state lines.
- **"Minor protection is one age."** CA <16 for sale/share (<13 parental); CT/DE/UT <18 for targeted advertising (CT also sale/profiling). One threshold fits none of them.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Opt-out means processing proceeds until the consumer says no.** This is the whole behavioral difference from the EU:

```javascript
function mayProcess(consumerAction) { return consumerAction !== "optout"; }
console.log("default (no action):", mayProcess(null));
console.log("after clicking 'Do Not Sell':", mayProcess("optout"));
```

**2. The 12-month no-re-ask rule (US opt-out re-ask only)** — opt-out preferences must be honored before you may re-prompt. This is an opt-out re-ask window, not consent expiry:

```javascript
function canReAsk(optOutAt, now) { return now - optOutAt >= 12 * 30 * 24 * 3600 * 1000; }
const t = Date.now();
console.log("re-ask after 1 month:", canReAsk(t, t + 30 * 24 * 3600 * 1000));
console.log("re-ask after 13 months:", canReAsk(t, t + 13 * 30 * 24 * 3600 * 1000));
```

**3. GPC is a valid opt-out request in California** (and, where a state's law recognizes universal opt-out mechanisms, in that state — recognition is phased in and differs by state, so gate on applicability, not on the bare signal) — and it arrives on two channels:

```javascript
function honorGPC(navGPC, secGPC, recognised) { return recognised === true && (navGPC === true || secGPC === "1"); }
console.log("CA, GPC honored as opt-out:", honorGPC(true, undefined, true));
console.log("header channel:", honorGPC(false, "1", true));
console.log("signal present, state not yet recognising:", honorGPC(true, undefined, false), "<- do not honour on the bare signal");
```

**4. Sensitive PI gets a separate control.** "Limit" is stricter than the general opt-out — model it as its own switch:

```javascript
const controls = { generalOptOut: false, limitSensitive: true };
console.log("two separate controls:", Object.keys(controls).length === 2);
```

**5. Minors change the regime — and the age and trigger differ by state.** California requires prior affirmative authorization for *sale/share* of a minor's PI under 16 (parental consent under 13); Connecticut, Delaware, and Utah require opt-in for *targeted advertising* to known minors under 18 (Connecticut also covers sale/profiling). Adults are opt-out in these models:

```javascript
function minorOptIn(state, age, purpose) {
  if (state === "CA") return age < 16 && (purpose === "sale" || purpose === "share");
  if (state === "CT" || state === "DE" || state === "UT") return age < 18 && purpose === "targeted";
  return false;
}
console.log("CA, 15, sale:", minorOptIn("CA", 15, "sale"), "<- prior authorization required");
console.log("DE, 17, targeted ads:", minorOptIn("DE", 17, "targeted"), "<- opt-in required");
console.log("adult, targeted ads:", minorOptIn("UT", 19, "targeted"));
```

## CCPA/CPRA (California) — the template others copy

The California Consumer Privacy Act (2018, amended by CPRA 2023) is **opt-out** for adults: processing may proceed until the consumer says no. Key consumer rights: **Right to Know** (disclosure of categories collected), **Right to Delete**, **Right to Correct**, **Right to Opt-Out of Sale/Sharing**, and **Right to Limit Use of Sensitive PI** — the last is a *limit* right, not an opt-out of sale/sharing and not a general opt-in. California has no standalone targeted-advertising opt-out as a core right; targeted advertising enters the CCPA mainly through the *sharing* definition below. (A targeted-advertising opt-out is a Colorado-type right — see the other states.)

Engineering-relevant definitions — **sale and sharing are distinct**:
- **Sale ("sell")** = disclosing PI to a third party for *monetary or other valuable* consideration (money, goods, or services — payment is not required to be cash).
- **Sharing** = disclosing PI to a third party for *cross-context behavioral advertising*, *whether or not* for monetary or other valuable consideration. No payment is needed for a transfer to be sharing.
- They have **separate opt-outs** (the legacy 4-character USP string carries separate sale and share flags: char 1 = opt-out offered, char 2 = sale opt-out, char 3 = share opt-out — so `1YNN` means offered, opted out of neither). In GPP the USP is the deprecated section 6 (`uspv1`); current US signals live in the versioned USNat (section 7, MSPA) and per-state (sections 8–27) sections. "Do Not Sell or Share" is one link covering both, not a merger of the two definitions: a transfer can be a sale, sharing, both, or neither. CPRA added *sharing* as an explicit opt-out target alongside sale; it did not collapse them into one concept.
- **Sensitive PI** (SSN, precise geolocation, contents of communications, genetics, biometrics…) is governed under CPRA by the **Right to Limit Use of Sensitive PI**: a consumer may limit a business's use of sensitive PI to what is reasonably necessary to carry out the consumer's request or a business purpose the consumer would expect. That is **not a general opt-in / consent-to-collect rule** for sensitive PI in California — model Limit as its own control, separate from the sale/share opt-out. Other states use different sensitive-data mechanisms (several require consent for certain sensitive-data processing), so do not export California's Limit rule as a universal US opt-in.
- **Do Not Sell or Share My Personal Information** link is mandatory for covered businesses that sell/share. It must honor opt-out preferences **for at least 12 months** (no re-asking inside that window — a US opt-out re-ask window only, not consent expiry; it does not set evidence retention, which is purpose-specific, or the TCF 13-month TC-string cap).
- **GPC**: California law (AB 1222 via CPRA regs, effective 2023) requires businesses to **honor Global Privacy Control signals as valid opt-out requests of sale/sharing**. By 2026 this is table stakes in California; ignoring GPC is an enforcement pattern. GPC is an **applicable-state opt-out, not a global override** — it does not void consent under EU/UK or Japanese law, and other states recognize universal opt-out mechanisms on phased-in, state-specific schedules (see the patchwork paragraph below).

## The other states (2026 snapshot)

Colorado (CPA, effective 2021), Connecticut (CTPA, 2023), Virginia (VCDPA, 2023), Utah (UCPA, 2022), Texas (TDPSA, 2024), Delaware (DPDP A, effective 1 Jan 2024), Oregon, Montana, and more comprehensive statutes share a shape: **opt-out by default** for adults, data protection assessments for targeted advertising/sensitive data, and — in Colorado, Connecticut, Virginia, and other states — a **targeted-advertising opt-out**, which is a Colorado-type right, *not* a CCPA core right. Universal-opt-out-mechanism recognition (GPC-style signals) is **phased in and differs by state** — do not assume every state honors GPC on the same date. **Minor rules are age- and trigger-specific, not a single "minor opt-in" rule:** CA requires prior affirmative authorization for sale/share of a minor's PI under 16, with parental consent under 13; CT, DE, and UT require opt-in for targeted advertising to known minors under 18 (CT also for sale and profiling in furtherance of decisions). Do not teach minor protection as CT/UT-only, and do not flatten the different ages (CA <16 for sale/share, <13 parental; CT/DE/UT <18 for targeted advertising) into one threshold.

Two structural differences from GDPR that shape the CMP:
1. **No prior consent needed** — the banner is an *opt-out notice*, not a gate. Scripts may fire before any user action in US mode (this is why your sandbox shows COOKIELESS PING / FIRED states for US region).
2. **Business thresholds** — CCPA applies to for-profits meeting a threshold (gross revenue, 100k+ consumers/households, or 50%+ revenue from selling PI). A CMP engine should model "in scope?" as a first-class decision, like geo-regime.

## Opt-out mechanics that auditors check

- Opt-out preference must apply to **all** sharing/sale destinations, not just the one clicked.
- The opt-out preference must persist ≥12 months before re-asking (opt-out re-ask window only, not consent expiry) and be **respected without login** when tied to a device/browser (GPC-style).
- **Dark patterns are expressly banned** (Regulations §7060 etc.): you may not use misleading UI to manipulate an opt-out. Symmetry rules from Lab 2 apply with legal force.
- Sensitive PI Limit must be a *separate* control from the general opt-out.

@@quiz
Under CCPA/CPRA, a visitor lands on a site and marketing pixels fire immediately, before any user action. This is:
* Generally permissible — California is opt-out, so processing may proceed until the consumer opts out
- A GDPR violation only
- Always illegal in every US state
- Allowed only if pixels are first-party
? US state law is opt-out by default; prior blocking is an EU/ePrivacy requirement, not a US one. "A GDPR violation only" mislabels the governing law — California law, not GDPR, decides this flow. "Always illegal in every US state" overstates: several comprehensive laws are opt-out for adults, though minor-specific opt-ins and non-comprehensive states differ. First-party status is irrelevant to the opt-out default.

@@quiz
A California resident clicks "Do Not Sell or Share." How long must the business honor that preference before it may re-prompt?
* At least 12 months
- 30 days
- Until the browser session ends
- Forever, with no re-prompt allowed
? CPRA requires honoring opt-out preferences for ≥12 months — the source of the 12-month no-re-ask rule in consent state design. 30 days and session-end would let a business re-prompt inside the protected window; "forever" overstates the duty, which is a minimum window, not a permanent ban on re-asking. And 12 months here is a US opt-out re-ask window, not consent expiry.

@@quiz
GPC (Global Privacy Control) sends which signal, and what must a covered business do with it in California?
* A browser-set opt-out signal that must be treated as a valid request to opt out of sale/sharing
- A geo-location header; used only for analytics
- A cookie the business sets itself
- An HTTP 402 response
? GPC is a browser signal (navigator.globalPrivacyControl / Sec-GPC header); CPRA regs require honoring it as a valid opt-out of sale/sharing in California — an applicable-state opt-out, not a global override. It is not a geo header (IP geolocation is a separate signal), not a business-set cookie, and not an HTTP status. Honouring it in California does not make it binding in France or Japan.

@@quiz
A business discloses PI to an ad platform for cross-context behavioral advertising, and the platform pays nothing. Under CCPA/CPRA, this is:
* Sharing — sharing requires cross-context behavioral advertising, not monetary or other valuable consideration
- A sale, because every disclosure to an ad platform is a sale
- Neither, because no money changed hands
- Essential processing, exempt from opt-out
? Sale needs monetary or other valuable consideration; sharing needs only cross-context behavioral advertising purpose. The two definitions — and their opt-outs — are distinct, even though one link covers both. "Every disclosure to an ad platform is a sale" collapses the two; "neither, because no money" applies the sale test to sharing; and disclosure for behavioral advertising is not strictly necessary processing.

@@quiz
A California consumer asks about sensitive PI (for example, precise geolocation). What does CPRA give them?
* The Right to Limit Use of Sensitive PI — limit its use to what is reasonably necessary, as a separate control from the sale/share opt-out
- A general opt-in: no sensitive PI may be collected without prior affirmative consent
- Only the general sale/share opt-out, with no sensitive-data control
- Automatic deletion of all sensitive PI on request
? California's sensitive-PI mechanism is Right to Limit, not a general opt-in. (Some other states use consent for certain sensitive-data processing — do not generalize either rule across all US states.) The general sale/share opt-out does not cover sensitive-PI use, and Limit is a use restriction, not deletion.

@@quiz
Which state-law right is a targeted-advertising opt-out, as distinct from CCPA/CPRA's core sale/share opt-out?
* Colorado-type laws (e.g. Colorado CPA, also Connecticut/Virginia) — a targeted-advertising opt-out
- CCPA/CPRA — a core targeted-advertising opt-out right
- COPPA — a parental opt-out for all targeted advertising
- GDPR — no such right exists in any US law
? Targeted-advertising opt-out is a Colorado-type right in several state laws. CCPA/CPRA's core opt-outs are sale and sharing; targeted advertising enters CCPA mainly through sharing. COPPA is a parental-consent regime for children under 13, not a targeted-advertising opt-out, and GDPR has no such US-style right — but the question is which US law creates it.

@@quiz
Jurisdiction selection: a 15-year-old in **California** clicks a video that triggers a **targeted-advertising** disclosure to a platform, while a 17-year-old in **Delaware** triggers the same disclosure. Who needs prior opt-in, and under what trigger?
* Neither on targeted advertising alone in CA; the Delaware 17-year-old needs opt-in for targeted advertising (under 18). California's minor rule is sale/share under 16, not targeted advertising.
- Both — every minor under 18 needs opt-in for targeted advertising in every state
- The California 15-year-old only — CA has the strictest minor age
- Neither — minors are opt-out in all US states
? Minor rules are state × age × purpose. CA's minor trigger is sale/share under 16 (parental under 13); a targeted-advertising disclosure alone does not trigger it. DE's trigger is targeted advertising under 18, so the 17-year-old needs opt-in. The "every minor under 18, every state" answer flattens both ages and triggers; "neither" ignores the state-specific minor opt-ins entirely.

@@drill
Name the CCPA/CPRA rights beyond Know/Delete/Correct that a CMP must surface, keeping sale and sharing distinct and sensitive PI as a limit (not opt-in). Then name one right that is Colorado-type, not CCPA core.
= opt-out of sale, opt-out of sharing, and Right to Limit Use of Sensitive PI; targeted-advertising opt-out is Colorado-type, not a CCPA core right
= Do Not Sell, Do Not Share, Limit Sensitive PI; targeted-advertising opt-out belongs to Colorado-type state laws, not CCPA/CPRA core rights
? CCPA/CPRA core: separate opt-outs of sale (monetary or other valuable consideration) and sharing (cross-context behavioral advertising, with or without consideration), plus Right to Limit for sensitive PI. A targeted-advertising opt-out is a Colorado-type state right, not a CCPA core right. A list that merges sale and sharing into one right, or calls Limit an opt-in, has missed exactly the distinctions this lesson tests; a list that adds targeted advertising to CCPA core has imported another state's right.

@@flashcards
A California visitor asks what rights they have. Which opt-out law bundles Know, Delete, Correct, opt-out of sale/sharing and limiting sensitive PI? :: California's CCPA/CPRA opt-out law bundles exactly those rights: Know, Delete, Correct, opt-out of sale/sharing, and Limit use of sensitive PI. It is an opt-out model — trackers may run by default — not EU-style prior consent.
A disclosure to an ad platform for cross-context behavioral advertising involves no payment. Is it a sale, sharing, or both? :: Sharing, not sale. Sale requires monetary or other valuable consideration; sharing is disclosure for cross-context behavioral advertising whether or not consideration exists. The definitions differ, but both trigger opt-outs — one 'Do Not Sell or Share' link covers both.
A California site uses precise geolocation beyond what is reasonably necessary. Which right applies, and is it a general opt-in? :: The CPRA Right to Limit Use of Sensitive PI: limit sensitive-PI use to what is reasonably necessary. It is not a general opt-in for sensitive data and is separate from the sale/share opt-out — some other states do use consent for certain sensitive data, so do not generalise either rule.
Colorado, Connecticut and Virginia give a targeted-advertising opt-out right. Is that a CCPA/CPRA core right? :: No. Targeted-advertising opt-out is a Colorado-type state right (CO/CT/VA and others), not a CCPA/CPRA core right. California's core bundle is Know/Delete/Correct/opt-out of sale-sharing/Limit — state maps must be checked state by state.
You honour a US opt-out for six months and re-ask. What window governs re-asking, and is that consent expiry? :: US opt-out re-ask windows run at least 12 months before re-prompting. That is an opt-out preference window, not consent expiry — importing it as an EU consent lifetime conflates two different regimes.
A California browser sends GPC. Which authority's rules require treating it as a valid sale/share opt-out, and is it a global override? :: AB 1222 / CPRA regulations require treating GPC as a valid opt-out of sale/share in applicable states. It is state/regime-gated, not a global override: it is inert in the EU and Japan, where different rules apply.
A legacy four-character US string arrives as 1YNN. What does each character encode, and what has the user done? :: The deprecated GPP section 6 (uspv1) string encodes: version, offered, sale opt-out, share opt-out. 1YNN means version 1, opt-out offered, opted out of neither sale nor share — not an opt-out.
A 15-year-old is targeted by ads and their data is sold. Which state rules require prior authorization or opt-in for minors, and at what ages? :: California requires prior authorization for sale/share under 16 (parental consent under 13); Connecticut, Delaware and Utah require opt-in for targeted advertising to known minors under 18 (Connecticut also for sale/profiling). Age and right differ by state — check the state before the banner.
State laws recognise GPC-style signals as binding, phased in state by state. What pattern is that, and what does it mean for the engine? :: Recognition is phased in, state by state. The engine must gate GPC handling by applicable state and recognition status, not treat GPC as universally binding or universally ignorable — a state-blind GPC flag fails both directions.
A small site wonders whether CCPA duties apply. Which revenue, consumer-count and sale-revenue thresholds gate them? :: CCPA duties are gated by thresholds — revenue, 100,000 consumers, and 50% of annual revenue from selling/sharing PI. Below all thresholds the CCPA core duties do not apply, though other state laws may — thresholds are a gate, not an exemption from everything.

@@text
## Worked example — classify two vendor transfers, then run one minor case
Trace these by hand; the capstone exercise changes the facts (it adds GPC recognition and business scope). A California retailer discloses visitor PI to two vendors:

1. **Vendor A** (analytics): receives event data, stores it, and **pays the retailer $0.50 per identified visitor**. Consideration exists → **sale**, even though the payment is small and per-visitor. The sale opt-out applies.
2. **Vendor B** (ad platform): receives the same visitor data **for free**, to show cross-context behavioral ads. No consideration → not a sale, but the cross-context advertising purpose makes it **sharing**. The share opt-out applies.

```javascript
function classifyTransfer({ consideration, crossContextAds }) {
  if (crossContextAds) return consideration ? "both" : "sharing";
  return consideration ? "sale" : "neither";
}
console.log("Vendor A (paid, no ads):", classifyTransfer({ consideration: true, crossContextAds: false }));
console.log("Vendor B (free, cross-context ads):", classifyTransfer({ consideration: false, crossContextAds: true }));
// -> "sale", "sharing" — one link ("Do Not Sell or Share") covers both, but the definitions stay distinct.
```

Then the minor case: a **15-year-old in CA** triggers a *sale* to Vendor A. Age <16 + purpose sale → prior authorization required, not the adult opt-out. The same 15-year-old triggering only Vendor B's targeted advertising does **not** hit CA's minor trigger (CA's is sale/share). Change one fact — make the visitor **17 in DE, targeted advertising** — and opt-in *is* required, because DE's trigger is targeted advertising under 18. State × age × purpose: drop any one dimension and the answer flips.

@@exercise Warm-up: Which states have a comprehensive law?
The patchwork in this model includes Colorado, Connecticut, Virginia, Utah, Texas, and Delaware. Write `isComprehensiveState(state)` that returns `true` only when `state` is exactly one of `'CO'`, `'CT'`, `'VA'`, `'UT'`, `'TX'`, `'DE'`.
@@starter
function isComprehensiveState(state) {
  throw new Error("TODO: implement isComprehensiveState");
}
@@tests
check(isComprehensiveState("CO"), true, "Colorado covered");
check(isComprehensiveState("TX"), true, "Texas covered");
check(isComprehensiveState("DE"), true, "Delaware covered");
check(isComprehensiveState("CA"), false, "CA is not in this list (it has CCPA)");
check(isComprehensiveState("ZZ"), false, "unknown state rejected");
check(isComprehensiveState(""), false, "empty rejected");
check(isComprehensiveState("co"), false, "exact codes only — case matters in this register");
@@hint
Tier 1 — concept: comprehensive-state coverage is a closed list for this model; CA is a different (CCPA) regime, not a member.
Tier 2 — approach: membership-test the input against the six exact codes, with no case folding.
Tier 3 — code: an array `["CO","CT","VA","UT","TX","DE"]` plus `.includes(state)`.
@@solution
function isComprehensiveState(state) {
  return ["CO", "CT", "VA", "UT", "TX", "DE"].includes(state);
}
@@exercise Warm-up: The minor opt-in override
Minor opt-in depends on *state, age, and purpose* — there is no single minor age. In this model: **CA** requires prior authorization for sale/share under 16 (parental consent under 13); **CT** requires opt-in for sale, sharing, targeted advertising, or profiling under 18; **DE** and **UT** require opt-in for targeted advertising under 18. Adults are opt-out in these models. Write `minorOptInRequired(state, age, purpose)` where `purpose` is `'sale'`, `'share'`, `'targeted'`, or `'profiling'`, returning `true` only when the state/age/purpose combination above requires opt-in.
@@starter
function minorOptInRequired(state, age, purpose) {
  throw new Error("TODO: implement minorOptInRequired");
}
@@tests
check(minorOptInRequired("CA", 15, "sale"), true, "CA 15 sale = prior authorization");
check(minorOptInRequired("CA", 12, "share"), true, "CA 12 share = parental consent");
check(minorOptInRequired("CA", 16, "sale"), false, "CA 16 sale = adult opt-out");
check(minorOptInRequired("CA", 15, "targeted"), false, "CA targeted alone is not the CA minor trigger");
check(minorOptInRequired("CT", 17, "targeted"), true, "CT 17 targeted = opt-in");
check(minorOptInRequired("CT", 17, "sale"), true, "CT 17 sale = opt-in");
check(minorOptInRequired("CT", 18, "targeted"), false, "CT 18 targeted = adult opt-out");
check(minorOptInRequired("DE", 17, "targeted"), true, "DE 17 targeted = opt-in");
check(minorOptInRequired("DE", 17, "sale"), false, "DE sale alone is not the DE minor trigger in this model");
check(minorOptInRequired("UT", 17, "targeted"), true, "UT 17 targeted = opt-in");
check(minorOptInRequired("UT", 18, "targeted"), false, "UT 18 targeted = adult opt-out");
check(minorOptInRequired("ZZ", 10, "sale"), false, "unknown state = no override");
check(minorOptInRequired("CA", "15", "sale"), false, "non-numeric age rejected — do not coerce a string age");
@@hint
Tier 1 — concept: the minor rule is a three-way combination (state, age, purpose) — no single age or purpose-only rule fits all states.
Tier 2 — approach: branch on state first, then apply that state's age threshold and its purpose set; guard against a non-numeric age before comparing.
Tier 3 — code: CA `age < 16 && (purpose === "sale" || purpose === "share")`; CT `age < 18 && ["sale","share","targeted","profiling"].includes(purpose)`; DE/UT `age < 18 && purpose === "targeted"`.
@@solution
function minorOptInRequired(state, age, purpose) {
  if (typeof age !== "number") return false;
  const s = (state || "").toUpperCase();
  if (s === "CA") return age < 16 && (purpose === "sale" || purpose === "share");
  if (s === "CT") return age < 18 && ["sale", "share", "targeted", "profiling"].includes(purpose);
  if (s === "DE" || s === "UT") return age < 18 && purpose === "targeted";
  return false;
}
@@exercise Classify a vendor transfer: sale, sharing, both, or neither
Use the worked-example decision, but make it handle the combined case too. Write `classifyTransfer(transfer)` where `transfer` is `{ consideration: boolean, crossContextAds: boolean }`, returning `"both"` when both are true, `"sharing"` when only `crossContextAds` is true, `"sale"` when only `consideration` is true, and `"neither"` when both are false. A transfer can be a sale, sharing, both, or neither — one link covers both opt-outs, but the classification must stay distinct.
@@starter
function classifyTransfer(transfer) {
  throw new Error("TODO: implement classifyTransfer");
}
@@tests
check(classifyTransfer({ consideration: true, crossContextAds: false }), "sale", "paid disclosure without ads = sale only");
check(classifyTransfer({ consideration: false, crossContextAds: true }), "sharing", "free cross-context ads = sharing only (Vendor B)");
check(classifyTransfer({ consideration: true, crossContextAds: true }), "both", "paid cross-context ads = both sale and sharing");
check(classifyTransfer({ consideration: false, crossContextAds: false }), "neither", "free, non-ad disclosure = neither");
check(classifyTransfer({ consideration: true, crossContextAds: false }), "sale", "Vendor A: $0.50 per visitor is still consideration — small payment is still a sale");
@@hint
Tier 1 — concept: sale turns on consideration, sharing turns on cross-context advertising purpose; the two tests are independent, so four outcomes exist.
Tier 2 — approach: check the combined case first, then each single test; fall through to "neither".
Tier 3 — code: `if (transfer.crossContextAds && transfer.consideration) return "both";` then the two single returns, else `"neither"`.
@@solution
function classifyTransfer(transfer) {
  if (transfer.crossContextAds && transfer.consideration) return "both";
  if (transfer.crossContextAds) return "sharing";
  if (transfer.consideration) return "sale";
  return "neither";
}
@@exercise Write a US regime resolver
Write `resolveUsObligation(visitor)` returning `{ regime, mustShowBanner, mustHonorGPC, optOutLabel, reaskAfterMonths }`. `visitor` has `state`, a numeric `age`, `purpose` (`'sale'`, `'share'`, `'targeted'`, or `'profiling'`), `gpcRecognised` (boolean: whether this state's law recognises universal opt-out signals), and `inScope` (boolean: whether the business meets the statute's thresholds; default `true` when omitted). Rules:

- If `inScope === false` → `{ regime: 'out-of-scope', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null }` — thresholds gate everything.
- Else if `state === 'CA'` → `{ regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 }` (California honours GPC by law).
- Else if state is one of `'CO','CT','VA','UT','TX','DE'` → `{ regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: gpcRecognised === true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 }` — GPC is honoured only where the state recognises it.
- Any other state → `{ regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null }`.
- Minor override (purpose-specific, using the minorOptInRequired rules): when the minor rule fires for the visitor's state/age/purpose, set `mustShowBanner: true` — prior authorization/opt-in, not the adult opt-out. Age alone never triggers it.
@@starter
function resolveUsObligation(visitor) {
  throw new Error("TODO: resolveUsObligation");
}
@@tests
const ca = resolveUsObligation({ state: 'CA', age: 30, purpose: 'sale', gpcRecognised: false, inScope: true });
check(ca.regime, 'ccpa', "CA regime");
check(ca.mustHonorGPC, true, "CA honours GPC by law, regardless of the gpcRecognised flag");
check(ca.optOutLabel, 'Do Not Sell or Share My Personal Information', "CA label");
check(ca.mustShowBanner, false, "CA adult = opt-out, no opt-in banner");
check(resolveUsObligation({ state: 'CO', age: 30, purpose: 'sale', gpcRecognised: true, inScope: true }).regime, 'comprehensive', "CO regime");
check(resolveUsObligation({ state: 'CO', age: 30, purpose: 'sale', gpcRecognised: true, inScope: true }).mustHonorGPC, true, "CO honours GPC where recognised");
check(resolveUsObligation({ state: 'TX', age: 30, purpose: 'sale', gpcRecognised: false, inScope: true }).mustHonorGPC, false, "TX before recognition: GPC not yet honoured — phased in, state by state");
check(resolveUsObligation({ state: 'DE', age: 30, purpose: 'targeted', gpcRecognised: false, inScope: true }).mustHonorGPC, false, "DE not yet recognising GPC: bare signal must not be honoured");
check(resolveUsObligation({ state: 'ZZ', age: 30, purpose: 'sale', gpcRecognised: true, inScope: true }).regime, 'none', "unknown state");
check(resolveUsObligation({ state: 'ZZ', age: 30, purpose: 'sale', gpcRecognised: true, inScope: true }).optOutLabel, null, "unknown state null label");
check(resolveUsObligation({ state: 'CA', age: 15, purpose: 'sale', gpcRecognised: true, inScope: true }).mustShowBanner, true, "CA 15 sale = prior authorization");
check(resolveUsObligation({ state: 'CA', age: 15, purpose: 'targeted', gpcRecognised: true, inScope: true }).mustShowBanner, false, "CA 15 targeted alone is not the CA minor trigger — purpose matters");
check(resolveUsObligation({ state: 'CA', age: 16, purpose: 'sale', gpcRecognised: true, inScope: true }).mustShowBanner, false, "CA 16 sale = adult opt-out");
check(resolveUsObligation({ state: 'CT', age: 17, purpose: 'targeted', gpcRecognised: true, inScope: true }).mustShowBanner, true, "CT 17 targeted = opt-in");
check(resolveUsObligation({ state: 'DE', age: 17, purpose: 'targeted', gpcRecognised: true, inScope: true }).mustShowBanner, true, "DE 17 targeted = opt-in");
check(resolveUsObligation({ state: 'UT', age: 18, purpose: 'targeted', gpcRecognised: true, inScope: true }).mustShowBanner, false, "UT 18 targeted = adult opt-out");
check(resolveUsObligation({ state: 'CA', age: 15, purpose: 'sale', gpcRecognised: true, inScope: false }).regime, 'out-of-scope', "out-of-scope business: thresholds gate even a minor case");
check(resolveUsObligation({ state: 'CA', age: 15, purpose: 'sale', gpcRecognised: true, inScope: false }).mustShowBanner, false, "out-of-scope = no banner duty under this statute");
check(resolveUsObligation({ state: 'CA', age: 30, purpose: 'sale' }).mustHonorGPC, true, "omitted inScope defaults to in-scope");
@@hint
Tier 1 — concept: three scope questions decide the answer — business thresholds first, then state, then person × purpose for minors; GPC honours only where a state's law recognises it.
Tier 2 — approach: handle out-of-scope first, then build a base object per state group (CA always honours GPC; comprehensive states honour it only when `gpcRecognised === true`), then apply the purpose-specific minor override last.
Tier 3 — code: inline the minor rules — CA `age < 16 && (purpose === "sale" || purpose === "share")`, CT `age < 18 && ["sale","share","targeted","profiling"].includes(purpose)`, DE/UT `age < 18 && purpose === "targeted"` — and spread the base with `{ ...result, mustShowBanner: true }` when one fires.
@@solution
function resolveUsObligation(visitor) {
  const state = (visitor.state || '').toUpperCase();
  const comprehensiveStates = ['CO', 'CT', 'VA', 'UT', 'TX', 'DE'];
  const inScope = visitor.inScope !== false;
  if (!inScope) {
    return { regime: 'out-of-scope', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null };
  }
  let result;
  if (state === 'CA') {
    result = { regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 };
  } else if (comprehensiveStates.includes(state)) {
    result = { regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: visitor.gpcRecognised === true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 };
  } else {
    result = { regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null };
  }
  const age = typeof visitor.age === 'number' ? visitor.age : null;
  const purpose = visitor.purpose;
  let minorOverride = false;
  if (age !== null) {
    if (state === 'CA') minorOverride = age < 16 && (purpose === 'sale' || purpose === 'share');
    else if (state === 'CT') minorOverride = age < 18 && ['sale', 'share', 'targeted', 'profiling'].includes(purpose);
    else if (state === 'DE' || state === 'UT') minorOverride = age < 18 && purpose === 'targeted';
  }
  if (minorOverride) {
    result = { ...result, mustShowBanner: true };
  }
  return result;
}

@@text
## Try it, then Lab 5 and Lab 6
Next: **law4_global_map** places these US rules in the world map, and after it **Lab 5 — Regional Geo-Logic: Opt-In vs Opt-Out** builds the region switch this lesson reasoned about. **Lab 6 — Universal Opt-Out Signals (GPC)** then drills the signal on both channels.

Sandbox check (exploratory, not credited): set the region to **US** and leave consent unset — expected: trackers show FIRED / COOKIELESS PING. Switch the region to **EU** with the same consent state — expected: trackers are BLOCKED. If US and EU look identical, the region lever (not the banner) is doing the legal work in this build.

## Sources & check date

Checked **2026-12-21** (2026 snapshot). CCPA/CPRA and state comprehensive laws as enacted; GPC treatment per California CPRA regulations (Title 11 CCR). State coverage, minor ages, and re-ask windows change by amendment — re-check the current state statutes and CPPA guidance before asserting a figure.
