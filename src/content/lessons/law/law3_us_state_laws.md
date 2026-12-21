@@lesson law3_us_state_laws CCPA/CPRA, GPC & the Opt-Out Patchwork
@@concepts ccpa, gpc, optout, us-law

@@objectives
- Distinguish sale from sharing, and sensitive personal information (Right to Limit under CPRA) from a general opt-out, in US state law.
- Resolve a US visitor's regime: state coverage, GPC as an applicable-state opt-out, minor opt-in ages (CA under 16 / under 13 parental, DE/CT/UT under 18), and re-ask windows.
- Distinguish the CCPA/CPRA sale/share opt-out from Colorado-type targeted-advertising opt-outs.

@@text
The US has no single privacy law — it has a growing patchwork of state statutes, and the differences change your banner's *behavior*, not just its copy. This is the lesson where "opt-in vs opt-out" stops being a slogan and becomes a state machine.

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
function honorGPC(navGPC, secGPC) { return navGPC === true || secGPC === "1"; }
console.log("GPC honored as opt-out:", honorGPC(true, undefined));
console.log("header channel:", honorGPC(false, "1"));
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
- **Dark patterns are expressly banned** (Regulations §7060 etc.): you may not use misleading UI to manipulate an opt-out. Symmetry rules from Lab  apply with legal force.
- Sensitive PI Limit must be a *separate* control from the general opt-out.

@@quiz
Under CCPA/CPRA, a visitor lands on a site and marketing pixels fire immediately, before any user action. This is:
* Generally permissible — California is opt-out, so processing may proceed until the consumer opts out
- A GDPR violation only
- Always illegal in every US state
- Allowed only if pixels are first-party
? US state law is opt-out by default; prior blocking is an EU/ePrivacy requirement, not a US one. (Some states add minor-specific opt-ins.)

@@quiz
A California resident clicks "Do Not Sell or Share." How long must the business honor that preference before it may re-prompt?
* At least 12 months
- 30 days
- Until the browser session ends
- Forever, with no re-prompt allowed
? CPRA requires honoring opt-out preferences for ≥12 months — the source of the 12-month no-re-ask rule in consent state design.

@@quiz
GPC (Global Privacy Control) sends which signal, and what must a covered business do with it in California?
* A browser-set opt-out signal that must be treated as a valid request to opt out of sale/sharing
- A geo-location header; used only for analytics
- A cookie the business sets itself
- An HTTP 402 response
? GPC is a browser signal (navigator.globalPrivacyControl / Sec-GPC header); CPRA regs require honoring it as a valid opt-out of sale/sharing in California — an applicable-state opt-out, not a global override.

@@quiz
A business discloses PI to an ad platform for cross-context behavioral advertising, and the platform pays nothing. Under CCPA/CPRA, this is:
* Sharing — sharing requires cross-context behavioral advertising, not monetary or other valuable consideration
- A sale, because every disclosure to an ad platform is a sale
- Neither, because no money changed hands
- Essential processing, exempt from opt-out
? Sale needs monetary or other valuable consideration; sharing needs only cross-context behavioral advertising purpose. The two definitions — and their opt-outs — are distinct, even though one link covers both.

@@quiz
A California consumer asks about sensitive PI (for example, precise geolocation). What does CPRA give them?
* The Right to Limit Use of Sensitive PI — limit its use to what is reasonably necessary, as a separate control from the sale/share opt-out
- A general opt-in: no sensitive PI may be collected without prior affirmative consent
- Only the general sale/share opt-out, with no sensitive-data control
- Automatic deletion of all sensitive PI on request
? California's sensitive-PI mechanism is Right to Limit, not a general opt-in. (Some other states use consent for certain sensitive-data processing — do not generalize either rule across all US states.)

@@quiz
Which state-law right is a targeted-advertising opt-out, as distinct from CCPA/CPRA's core sale/share opt-out?
* Colorado-type laws (e.g. Colorado CPA, also Connecticut/Virginia) — a targeted-advertising opt-out
- CCPA/CPRA — a core targeted-advertising opt-out right
- COPPA — a parental opt-out for all targeted advertising
- GDPR — no such right exists in any US law
? Targeted-advertising opt-out is a Colorado-type right in several state laws. CCPA/CPRA's core opt-outs are sale and sharing; targeted advertising enters CCPA mainly through sharing.

@@drill
Name the CCPA/CPRA rights beyond Know/Delete/Correct that a CMP must surface, keeping sale and sharing distinct and sensitive PI as a limit (not opt-in). Then name one right that is Colorado-type, not CCPA core.
= opt-out of sale, opt-out of sharing, and Right to Limit Use of Sensitive PI; targeted-advertising opt-out is Colorado-type, not a CCPA core right
= Do Not Sell, Do Not Share, Limit Sensitive PI; targeted-advertising opt-out belongs to Colorado-type state laws, not CCPA/CPRA core rights
? CCPA/CPRA core: separate opt-outs of sale (monetary or other valuable consideration) and sharing (cross-context behavioral advertising, with or without consideration), plus Right to Limit for sensitive PI. A targeted-advertising opt-out is a Colorado-type state right, not a CCPA core right.

@@flashcards
CCPA/CPRA :: California's opt-out privacy law — Know, Delete, Correct, Opt-out of Sale/Sharing, Limit sensitive PI
Sale vs Sharing :: distinct: sale = monetary or other valuable consideration; sharing = cross-context behavioral advertising, with or without consideration
Sensitive PI :: CPRA Right to Limit Use of Sensitive PI — limit use to what is reasonably necessary; not a general opt-in, and separate from the sale/share opt-out
Targeted-advertising opt-out :: Colorado-type state right (CO/CT/VA...), not a CCPA/CPRA core right
12-month rule :: US opt-out re-ask window only — opt-out preferences honored ≥12 months before re-prompting; not consent expiry
GPC in California :: AB 1222/CPRA regs — must treat GPC as valid sale/share opt-out (applicable-state, not a global override)
USP :: legacy 4-char string (deprecated GPP section 6): version, offered, sale opt-out, share opt-out — 1YNN = offered, opted out of neither
Minor opt-in :: CA: prior authorization for sale/share under 16 (parental under 13); CT/DE/UT: targeted-advertising opt-in for known minors under 18 (CT also sale/profiling)
Universal opt-out :: state laws recognizing GPC-style signals as binding
In-scope decision :: thresholds (revenue, 100k consumers, 50% sale revenue) gate CCPA duties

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
@@hint
An allowlist array plus `.includes(state)`. The capstone uses this exact check inside a bigger resolver.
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
@@hint
Branch on state first: CA checks `age < 16` for sale/share; CT checks `age < 18` for sale/share/targeted/profiling; DE/UT check `age < 18` for targeted only. Guard against a non-numeric age.
@@solution
function minorOptInRequired(state, age, purpose) {
  if (typeof age !== "number") return false;
  const s = (state || "").toUpperCase();
  if (s === "CA") return age < 16 && (purpose === "sale" || purpose === "share");
  if (s === "CT") return age < 18 && ["sale", "share", "targeted", "profiling"].includes(purpose);
  if (s === "DE" || s === "UT") return age < 18 && purpose === "targeted";
  return false;
}
@@exercise Write a US regime resolver
Write `resolveUsObligation(visitor)` returning an object `{ regime, mustShowBanner, mustHonorGPC, optOutLabel, reaskAfterMonths }`. `visitor` has `state` and a numeric `age`. Rules: if `visitor.state === 'CA'` → `{ regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 }`. If state is one of `'CO','CT','VA','UT','TX','DE'` → `{ regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 }`. Minor override (this simplified model, by age only — the previous exercise adds purpose): a CA visitor under 16 or a CT/DE/UT visitor under 18 → override `mustShowBanner: true` (prior authorization/opt-in, not the adult opt-out banner). Any other state → `{ regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null }`.
@@starter
function resolveUsObligation(visitor) {
  throw new Error("TODO: resolveUsObligation");
}
@@tests
const ca = resolveUsObligation({ state: 'CA', age: 30 });
check(ca.regime, 'ccpa', "CA regime");
check(ca.mustHonorGPC, true, "CA honors GPC");
check(ca.optOutLabel, 'Do Not Sell or Share My Personal Information', "CA label");
check(ca.mustShowBanner, false, "CA adult = opt-out, no opt-in banner");
check(resolveUsObligation({ state: 'CO', age: 30 }).regime, 'comprehensive', "CO regime");
check(resolveUsObligation({ state: 'DE', age: 30 }).regime, 'comprehensive', "DE regime");
check(resolveUsObligation({ state: 'ZZ', age: 30 }).regime, 'none', "unknown state");
check(resolveUsObligation({ state: 'ZZ', age: 30 }).optOutLabel, null, "unknown state null label");
check(resolveUsObligation({ state: 'CA', age: 15 }).mustShowBanner, true, "CA under 16 = prior authorization");
check(resolveUsObligation({ state: 'CA', age: 16 }).mustShowBanner, false, "CA 16 = adult opt-out");
check(resolveUsObligation({ state: 'CT', age: 17 }).mustShowBanner, true, "CT under 18 = opt-in");
check(resolveUsObligation({ state: 'DE', age: 17 }).mustShowBanner, true, "DE under 18 = opt-in");
check(resolveUsObligation({ state: 'UT', age: 17 }).mustShowBanner, true, "UT under 18 = opt-in");
check(resolveUsObligation({ state: 'UT', age: 18 }).mustShowBanner, false, "UT 18 = adult opt-out");
@@hint
Start from a base object per state group, then apply the minor override last: CA `age < 16`, CT/DE/UT `age < 18`. Guard against a non-numeric age.
@@solution
function resolveUsObligation(visitor) {
  const state = (visitor.state || '').toUpperCase();
  const comprehensiveStates = ['CO', 'CT', 'VA', 'UT', 'TX', 'DE'];
  let result;
  if (state === 'CA') {
    result = { regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 };
  } else if (comprehensiveStates.includes(state)) {
    result = { regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 };
  } else {
    result = { regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null };
  }
  const age = typeof visitor.age === 'number' ? visitor.age : null;
  if (age !== null && ((state === 'CA' && age < 16) || ((state === 'CT' || state === 'DE' || state === 'UT') && age < 18))) {
    result = { ...result, mustShowBanner: true };
  }
  return result;
}

@@text
## Sources & check date

Checked **2026-12-21** (2026 snapshot). CCPA/CPRA and state comprehensive laws as enacted; GPC treatment per California CPRA regulations (Title 11 CCR). State coverage, minor ages, and re-ask windows change by amendment — re-check the current state statutes and CPPA guidance before asserting a figure.
