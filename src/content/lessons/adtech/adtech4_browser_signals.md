@@lesson adtech4_browser_signals GPC, Permissions-Policy & Privacy Sandbox
@@concepts gpc, signals, privacy-sandbox, headers

@@objectives
- Resolve the GPC signal from both channels (Sec-GPC header and navigator globalPrivacyControl) and honour it as an opt-out in applicable states only.
- Read Permissions-Policy and the ITP/ETP browser rules, and distinguish 'browser blocked it' from 'CMP blocked it' in an audit.
- Treat Privacy Sandbox APIs as deprecated history, not a live adapter to plan around.

@@text
Beyond cookies, the browser itself is becoming a consent instrument. This lesson covers the signals a 2026 CMP must read and honor — and the ones coming that will reshape tracking again.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Read the signal.** GPC is a plain boolean on the navigator object — read it on your origin:

```javascript
const fakeNavigator = { globalPrivacyControl: true };
const gpc = fakeNavigator.globalPrivacyControl === true; // strict compare: undefined must not pass
console.log("GPC active:", gpc);
```

**2. GPC is a floor, not a ceiling.** It can only tighten consent — never loosen it:

```javascript
function applyGpc(consent, gpcActive) {
  if (!gpcActive) return consent;
  return { ...consent, marketing: false, sale: false };
}
const base = { analytics: true, marketing: true, sale: true };
console.log("GPC off:", applyGpc(base, false));
console.log("GPC on:", applyGpc(base, true)); // marketing/sale forced off; analytics untouched
```

**3. Two channels, two audiences.** JS reads the property; the server reads the header — the header survives JS being blocked:

```javascript
function gpcFromHeaders(headers) { return headers["sec-gpc"] === "1"; }
console.log("browser channel:", true, "| server channel:", gpcFromHeaders({ "sec-gpc": "1" }));
// honor the union: gpc = jsSignal || headerSignal
```

**4. The server constrains more than JS can.** Permissions-Policy denies features site-wide, before any script runs:

```javascript
const policy = "geolocation=(), camera=(), interest-cohort=()";
const allows = (feature) => !policy.includes(feature + "=()");
console.log("geolocation allowed?", allows("geolocation"), "| interest-cohort allowed?", allows("interest-cohort"));
```

**5. Who blocked what? The audit log must say.** Browser blocking is not your compliance control:

```javascript
function auditBlock(source) { return source === "cmp-gate" ? "PROOF: our gate blocked" : "NOT DEFENSIBLE: browser blocked"; }
console.log(auditBlock("cmp-gate"));
console.log(auditBlock("firefox-etp"));
```

**6. The signal matrix as a decision table.** Every signal maps to exactly one action:

```javascript
const matrix = [
  { signal: "gpc", action: "block marketing pre-banner" },
  { signal: "sec-gpc header", action: "edge gate" },
  { signal: "geo-ip", action: "regime classifier" },
  { signal: "storage blocked", action: "graceful degradation" },
];
console.table(matrix);
```

## Global Privacy Control (GPC)

GPC is a browser-set signal (Firefox, Safari, Brave, Chrome via extension; toggled in browser settings) expressing "do not sell/share my personal information." Two delivery channels:
- **JavaScript**: `navigator.globalPrivacyControl === true` (readable by same-origin scripts; cross-origin scripts see it only if the page opts in via Permissions-Policy... in practice, read it on your origin).
- **HTTP header**: `Sec-GPC: 1` on every navigation request — server-side readable, survives JS blocking.

Legal weight: California (CPRA regs) **requires** treating GPC as a valid opt-out request. Other states (CO, CT, VA, UT, TX) recognize universal opt-out mechanisms in various forms; the EU has no GPC mandate but CMPs often honor it as a courtesy signal. Engineering rule from Lab : **GPC true → marketing/sale trackers blocked before any banner renders.** A visible "GPC Signal Honored" badge is a **house convention / best practice, not a verified California requirement**: the 2026-12-21 G1 re-check found no visible-confirmation duty in the OAG/CPPA pages fetched, so do not assert one until the current Title 11 CCR text is checked.

GPC is a *signal*, not a consent: it says "opt out of sale/sharing," not "I consent to analytics." Treat it as a floor, not a ceiling — it can only tighten, never loosen, your consent state.

## Permissions-Policy (formerly Feature-Policy)

The HTTP header `Permissions-Policy: geolocation=(), camera=(), interest-cohort=()` lets the *server* deny browser features site-wide. Relevance to CMPs:
- `interest-cohort=()` disables FLoC/Topics — a defunct, historical Privacy Sandbox API (FLoC was abandoned; Topics is deprecated/removed — see below).
- A CMP can't set this for third parties, but it teaches the pattern: **the server can constrain the browser more than JS can** — the same logic as CSP (web4).
- Paired with `Referrer-Policy: strict-origin` and `Cross-Origin-Opener-Policy`, headers form a defense-in-depth layer around tracking.

## Privacy Sandbox: deprecated history, not a live adapter

Google's Privacy Sandbox (Topics, FLEDGE/Protected Audience, Attribution Reporting, Private State Tokens, Protected App Signals...) proposed replacing third-party cookies with browser-mediated APIs. Timeline reality check for 2026: Google **rolled back** the third-party cookie phase-out (2024-25) after regulatory pressure, and the ad-measurement APIs themselves are now **deprecated/removed**. Checked 2026-12-21: [privacysandbox.com](https://privacysandbox.com/) is a historical archive (updated 2026-12-17) — deprecated Chrome Privacy Sandbox APIs have been removed, and Android Privacy Sandbox APIs are deprecated and scheduled for removal. Do not plan around Topics, Protected Audience, or Attribution Reporting as shipping APIs; Protected App Signals' status was not individually re-checked.

A few related browser features — **CHIPS, the Storage Access API, FedCM, and Private State Tokens** — survive outside that archive at developer.chrome.com / web.dev. They are named here only for orientation: their current status was **not individually re-verified** in the G1 check, so treat them as "re-check before use," not as verified shipping APIs.

The lesson: **browser-vendor tracking policy is volatile; law is the durable constraint.** Build consent logic on legal requirements (opt-in/opt-out regimes), treat vendor APIs as pluggable adapters, and re-check their status before building on any of them.

## Safari ITP & Firefox ETP

- **Safari ITP** (per WebKit's ITP announcements): **ITP 1.0** (2017) had no general 7-day cap — classified tracking domains were purged after 30 days without interaction and HTML5 storage was partitioned. **ITP 2.1** (2019) caps *all* persistent `document.cookie` at 7 days, first-party **and** third-party. **ITP 2.2** tightens that to a 1-day cap for persistent cookies set after a cross-site-tracker navigation carrying a query string or fragment. Do not assume a persistent first-party consent cookie survives longer than 7 days in Safari.
- **Firefox ETP**: Enhanced Tracking Protection blocks known trackers by default (strict mode: all social trackers). "Blocked by browser" ≠ "blocked by your CMP" — audit logs must distinguish who blocked what (your sandbox's BLOCKED vs COOKIELESS PING states model this).

## The signal matrix a CMP reads

| Signal | Source | Meaning | Action |
|---|---|---|---|
| `navigator.globalPrivacyControl` | browser | opt-out of sale/share | block marketing pre-banner |
| `Sec-GPC: 1` header | browser→server | same, server-visible | edge gate |
| `Permissions-Policy` | server | feature denial | respect, don't fight |
| IP geo | network | regime | law4 classifier |
| `Accept-Language` | browser | locale hint | tiebreaker only |
| Storage availability | browser | persistence risk | graceful degradation |

@@quiz
GPC arrives via which two channels?
* navigator.globalPrivacyControl in JS and the Sec-GPC: 1 HTTP header
- A cookie and localStorage
- The TCF string and GPP
- Permissions-Policy and CSP
? JS property + HTTP header. The header is server-readable and survives JS being blocked.

@@quiz
GPC true means, legally in California:
* The business must treat it as a valid request to opt out of sale/sharing
- All tracking must stop, including analytics
- The user consented to everything
- Nothing — it's advisory only
? CPRA regs require honoring GPC as a valid opt-out request. It tightens state; it never grants consent.

@@quiz
Why is "browser blocked the tracker" different from "CMP blocked the tracker" in an audit?
* Browser blocking (ETP/blockers) is not your compliance control — you must prove YOUR gate blocked it, with evidence
- They are identical
- Browser blocking is stronger
- Auditors ignore browser blocking
? Compliance evidence must show your consent gate's behavior. Relying on browser blockers is not a defensible control.

@@drill
Name the two headers (besides Permissions-Policy) mentioned in this lesson that constrain tracking at the HTTP layer.
= Referrer-Policy, Cross-Origin-Opener-Policy
= referrer-policy, cross-origin-opener-policy
? Referrer-Policy controls referrer leakage; COOP isolates the browsing context group. (Sec-GPC is a request header the browser sends, also HTTP-layer.)

@@flashcards
GPC :: Global Privacy Control — navigator.globalPrivacyControl + Sec-GPC header
Sec-GPC :: the HTTP header form of GPC — server-readable, survives JS blocking
GPC as floor :: GPC can only tighten consent state, never loosen it
Visible confirmation :: house convention (NOT a verified California requirement) — a visible "GPC Signal Honored" badge; G1 re-check 2026-12-21 found no such duty in OAG/CPPA pages fetched
Permissions-Policy :: server header denying browser features site-wide
interest-cohort=() :: the defunct Permissions-Policy value that disabled the historical FLoC/Topics APIs
Privacy Sandbox :: DEPRECATED/REMOVED former Google cookie-replacement API suite — privacysandbox.com is a historical archive (updated 2026-12-17); teach as history, not a live adapter
ITP :: Safari's Intelligent Tracking Prevention — ITP 2.1 caps ALL persistent document.cookie (first and third party) at 7 days; ITP 2.2 tightens to 1 day after cross-site-tracker navigation with a query/fragment — persistence risk

@@exercise Warm-up: Is GPC active?
GPC arrives on two channels: the JS property and the HTTP header. Write `isGpcActive(navGPC, secGPCHeader)` that returns `true` when `navGPC === true` OR `secGPCHeader === '1'`, `false` otherwise (note: `navGPC` may be `undefined`, and the header may be `undefined` or any other string).
@@starter
function isGpcActive(navGPC, secGPCHeader) {
  throw new Error("TODO: implement isGpcActive");
}
@@tests
check(isGpcActive(true, undefined), true, "nav property active");
check(isGpcActive(false, "1"), true, "header active");
check(isGpcActive(true, "1"), true, "both channels");
check(isGpcActive(false, undefined), false, "nothing set");
check(isGpcActive(undefined, undefined), false, "undefined nav");
check(isGpcActive(false, "0"), false, "header '0' is not active");
check(isGpcActive("true", undefined), false, "string 'true' is not the boolean");
@@hint
Two strict-equality checks ORed together. Strict `=== true` matters: the string `"true"` must NOT count.
@@solution
function isGpcActive(navGPC, secGPCHeader) {
  return navGPC === true || secGPCHeader === "1";
}
@@exercise Warm-up: Read a consent flag safely
Consent state may be `null` (first visit, storage blocked). Write `consentFlag(consentState, key)` that returns `true` only when `consentState` exists AND `consentState[key] === true` — otherwise `false` (fail-closed).
@@starter
function consentFlag(consentState, key) {
  throw new Error("TODO: implement consentFlag");
}
@@tests
check(consentFlag({ marketing: true }, "marketing"), true, "granted flag");
check(consentFlag({ marketing: false }, "marketing"), false, "denied flag");
check(consentFlag(null, "marketing"), false, "null state fails closed");
check(consentFlag({}, "marketing"), false, "missing key fails closed");
check(consentFlag({ marketing: "yes" }, "marketing"), false, "truthy string fails closed");
@@hint
`consentState ? consentState[key] === true : false`. The capstone uses this for both marketing and analytics.
@@solution
function consentFlag(consentState, key) {
  return consentState ? consentState[key] === true : false;
}
@@exercise Write a GPC signal resolver
Write `resolveGpcSignals(navGPC, secGPCHeader, consentState)` returning `{ gpcActive: boolean, marketingAllowed: boolean, analyticsAllowed: boolean, badge: string }`. Rules: `gpcActive` is true if EITHER `navGPC === true` OR `secGPCHeader === '1'`. When `gpcActive`: `marketingAllowed` must be `false` regardless of `consentState`, and `badge` must be `'GPC Signal Honored'`. When not active: `marketingAllowed` and `analyticsAllowed` follow `consentState.marketing` / `consentState.analytics` (booleans), and `badge` is `''`. `consentState` may be null (treat as all-false when GPC inactive? no — when GPC inactive and consentState is null, allowed flags are false).
@@starter
function resolveGpcSignals(navGPC, secGPCHeader, consentState) {
  throw new Error("TODO: resolveGpcSignals");
}
@@tests
const on = resolveGpcSignals(true, undefined, { marketing: true, analytics: true });
check(on.gpcActive, true, "nav GPC active");
check(on.marketingAllowed, false, "GPC blocks marketing");
check(on.badge, 'GPC Signal Honored', "badge shown");
const hdr = resolveGpcSignals(false, '1', { marketing: true, analytics: false });
check(hdr.gpcActive, true, "header GPC active");
check(hdr.marketingAllowed, false, "header blocks marketing");
const off = resolveGpcSignals(false, undefined, { marketing: true, analytics: true });
check(off.gpcActive, false, "GPC off");
check(off.marketingAllowed, true, "marketing follows consent");
check(off.badge, '', "no badge");
const nullState = resolveGpcSignals(false, undefined, null);
check(nullState.marketingAllowed, false, "null consent -> false");
check(nullState.analyticsAllowed, false, "null consent -> false analytics");
@@hint
gpcActive = navGPC === true || secGPCHeader === '1'. If active, force marketing false + badge. Else read consentState with null-safety.
@@solution
function resolveGpcSignals(navGPC, secGPCHeader, consentState) {
  const gpcActive = navGPC === true || secGPCHeader === '1';
  if (gpcActive) {
    return { gpcActive: true, marketingAllowed: false, analyticsAllowed: consentState ? consentState.analytics === true : false, badge: 'GPC Signal Honored' };
  }
  return {
    gpcActive: false,
    marketingAllowed: consentState ? consentState.marketing === true : false,
    analyticsAllowed: consentState ? consentState.analytics === true : false,
    badge: '',
  };
}

@@text
## Sources & check date

Checked **2026-12-21**. GPC per California CPRA regulations and the Sec-GPC / navigator signal; Permissions-Policy per the W3C specification; Privacy Sandbox status per privacysandbox.com (historical archive, updated 2026-12-17). A visible 'GPC honored' badge is a house convention — no visible-confirmation duty was verified in the 2026-12-21 re-check.
