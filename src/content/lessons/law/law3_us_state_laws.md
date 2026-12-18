@@lesson law3_us_state_laws CCPA/CPRA, GPC & the Opt-Out Patchwork
@@concepts ccpa, gpc, optout, us-law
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

**2. The 12-month no-re-ask rule** — opt-out preferences must be honored before you may re-prompt:

```javascript
function canReAsk(optOutAt, now) { return now - optOutAt >= 12 * 30 * 24 * 3600 * 1000; }
const t = Date.now();
console.log("re-ask after 1 month:", canReAsk(t, t + 30 * 24 * 3600 * 1000));
console.log("re-ask after 13 months:", canReAsk(t, t + 13 * 30 * 24 * 3600 * 1000));
```

**3. GPC is a valid opt-out request in California** — and it arrives on two channels:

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

**5. Minors change the regime.** Several states require opt-in for targeted ads to known minors even though adults are opt-out:

```javascript
function requiresOptIn(isMinor, targetedAds) { return isMinor && targetedAds; }
console.log("adult, targeted ads:", requiresOptIn(false, true));
console.log("minor, targeted ads:", requiresOptIn(true, true), "<- opt-in required (CT/DE/UT)");
```

## CCPA/CPRA (California) — the template others copy

The California Consumer Privacy Act (2018, amended by CPRA 2023) is **opt-out**: processing may proceed until the consumer says no. Key consumer rights: **Right to Know** (disclosure of categories collected), **Right to Delete**, **Right to Correct**, and the two signature opt-out rights: **Right to Opt-Out of Sale/Sharing** and **Right to Limit Use of Sensitive PI**.

Engineering-relevant definitions:
- **Sale** = transferring PI for *monetary* consideration; **Sharing** = cross-context behavioral advertising. CPRA merged "sell/share" into one concept and added **sharing for cross-context behavioral advertising** as an explicit opt-out target.
- **Sensitive PI** (SSN, precise geolocation, contents of communications, genetics, biometrics…) gets a *Limit* right — a stricter control than the general opt-out.
- **Do Not Sell or Share My Personal Information** link is mandatory for covered businesses that sell/share. It must honor opt-out preferences **for at least 12 months** (no re-asking inside that window — the origin of the 12-month rule you'll implement in Lab ).
- **GPC**: California law (AB 1222 via CPRA regs, effective 2023) requires businesses to **honor Global Privacy Control signals as valid opt-out requests**. By 2026 this is table stakes; ignoring GPC is an enforcement pattern.

## The other states (2026 snapshot)

Colorado (CPA), Connecticut (CTPA), Virginia (VCDPA), Utah (UCPA), Texas (TDPSA), Oregon, Montana, and ~15 more comprehensive statutes share a shape: **opt-out by default**, a universal opt-out mechanism requirement (most reference GPC or similar), data protection assessments for targeted advertising/sensitive data, and in several states **minor-specific rules** (CT/DE/UT: opt-in required for targeted ads to known minors; CA requires an opt-in registration for companies selling minors' data).

Two structural differences from GDPR that shape the CMP:
1. **No prior consent needed** — the banner is an *opt-out notice*, not a gate. Scripts may fire before any user action in US mode (this is why your sandbox shows COOKIELESS PING / FIRED states for US region).
2. **Business thresholds** — CCPA applies to for-profits meeting a threshold (gross revenue, 100k+ consumers/households, or 50%+ revenue from selling PI). A CMP engine should model "in scope?" as a first-class decision, like geo-regime.

## Opt-out mechanics that auditors check

- Opt-out preference must apply to **all** sharing/sale destinations, not just the one clicked.
- The preference must persist ≥12 months and be **respected without login** when tied to a device/browser (GPC-style).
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
? GPC is a browser signal (navigator.globalPrivacyControl / Sec-GPC header); CPRA regs require honoring it as a valid opt-out.

@@drill
Name the three core CCPA consumer rights beyond Know/Delete/Correct that a CMP must surface in the UI (hint: two are opt-out style, one concerns sensitive data).
= opt-out of sale/sharing, limit sensitive personal information, opt-out of targeted advertising
= do not sell or share, limit use of sensitive PI, opt out of profiling/targeted ads
? The signature controls: Do Not Sell/Share, Limit Sensitive PI, and (in many states) opt out of targeted advertising/profiling.

@@flashcards
CCPA/CPRA :: California's opt-out privacy law — Know, Delete, Correct, Opt-out, Limit sensitive PI
Sale vs Sharing :: sale = monetary consideration; sharing = cross-context behavioral advertising
Sensitive PI :: CPRA category with a stricter "Limit" right than general opt-out
12-month rule :: opt-out preferences honored ≥12 months before re-prompting
GPC in California :: AB 1222/CPRA regs — must treat GPC as valid opt-out
Minor opt-in :: several states require opt-in for targeted ads to known minors
Universal opt-out :: state laws recognizing GPC-style signals as binding
In-scope decision :: thresholds (revenue, 100k consumers, 50% sale revenue) gate CCPA duties

@@exercise Warm-up: Which states have a comprehensive law?
The 2026 patchwork includes Colorado, Connecticut, Virginia, Utah, and Texas. Write `isComprehensiveState(state)` that returns `true` only when `state` is exactly one of `'CO'`, `'CT'`, `'VA'`, `'UT'`, `'TX'`.
@@starter
function isComprehensiveState(state) {
  throw new Error("TODO: implement isComprehensiveState");
}
@@tests
check(isComprehensiveState("CO"), true, "Colorado covered");
check(isComprehensiveState("TX"), true, "Texas covered");
check(isComprehensiveState("CA"), false, "CA is not in this list (it has CCPA)");
check(isComprehensiveState("NY"), false, "NY not covered yet in this model");
check(isComprehensiveState(""), false, "empty rejected");
@@hint
An allowlist array plus `.includes(state)`. The capstone uses this exact check inside a bigger resolver.
@@solution
function isComprehensiveState(state) {
  return ["CO", "CT", "VA", "UT", "TX"].includes(state);
}
@@exercise Warm-up: The minor opt-in override
Several states require opt-in (a real banner) for targeted ads to *known minors*. In this model, CT and UT do. Write `minorOptInRequired(state, isMinor)` that returns `true` only when `isMinor` is `true` AND `state` is `'CT'` or `'UT'`.
@@starter
function minorOptInRequired(state, isMinor) {
  throw new Error("TODO: implement minorOptInRequired");
}
@@tests
check(minorOptInRequired("CT", true), true, "CT minor = opt-in");
check(minorOptInRequired("UT", true), true, "UT minor = opt-in");
check(minorOptInRequired("CT", false), false, "CT adult = opt-out");
check(minorOptInRequired("CA", true), false, "CA minor still opt-out in this model");
check(minorOptInRequired("ZZ", true), false, "unknown state = no override");
@@hint
Two conditions ANDed: `isMinor && (state === "CT" || state === "UT")`. The capstone applies this override last.
@@solution
function minorOptInRequired(state, isMinor) {
  return isMinor && (state === "CT" || state === "UT");
}
@@exercise Write a US regime resolver
Write `resolveUsObligation(visitor)` returning an object `{ regime, mustShowBanner, mustHonorGPC, optOutLabel, reaskAfterMonths }`. Rules: if `visitor.state === 'CA'` → `{ regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 }`. If state is one of `'CO','CT','VA','UT','TX'` → `{ regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 }`. If `visitor.isMinor === true` AND state is `'CT'` or `'UT'` → override `mustShowBanner: true` (opt-in for minors). Any other state → `{ regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null }`.
@@starter
function resolveUsObligation(visitor) {
  throw new Error("TODO: resolveUsObligation");
}
@@tests
const ca = resolveUsObligation({ state: 'CA', isMinor: false });
check(ca.regime, 'ccpa', "CA regime");
check(ca.mustHonorGPC, true, "CA honors GPC");
check(ca.optOutLabel, 'Do Not Sell or Share My Personal Information', "CA label");
check(resolveUsObligation({ state: 'CO', isMinor: false }).regime, 'comprehensive', "CO regime");
check(resolveUsObligation({ state: 'ZZ', isMinor: false }).regime, 'none', "unknown state");
check(resolveUsObligation({ state: 'ZZ', isMinor: false }).optOutLabel, null, "unknown state null label");
const minorCT = resolveUsObligation({ state: 'CT', isMinor: true });
check(minorCT.mustShowBanner, true, "CT minor opt-in");
check(resolveUsObligation({ state: 'CA', isMinor: true }).mustShowBanner, false, "CA minor still opt-out banner");
@@hint
Start from a base object per state group, then apply the minor override for CT/UT last.
@@solution
function resolveUsObligation(visitor) {
  const state = (visitor.state || '').toUpperCase();
  const comprehensiveStates = ['CO', 'CT', 'VA', 'UT', 'TX'];
  let result;
  if (state === 'CA') {
    result = { regime: 'ccpa', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share My Personal Information', reaskAfterMonths: 12 };
  } else if (comprehensiveStates.includes(state)) {
    result = { regime: 'comprehensive', mustShowBanner: false, mustHonorGPC: true, optOutLabel: 'Do Not Sell or Share', reaskAfterMonths: 12 };
  } else {
    result = { regime: 'none', mustShowBanner: false, mustHonorGPC: false, optOutLabel: null, reaskAfterMonths: null };
  }
  if (visitor.isMinor && (state === 'CT' || state === 'UT')) {
    result = { ...result, mustShowBanner: true };
  }
  return result;
}