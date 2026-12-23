@@lesson adtech4_browser_signals GPC, Permissions-Policy & Privacy Sandbox
@@concepts gpc, signals, privacy-sandbox, headers

@@objectives
- Resolve the GPC signal from both channels (Sec-GPC header and navigator globalPrivacyControl) and honour it as an opt-out in applicable states only.
- Read Permissions-Policy and the ITP/ETP browser rules, and distinguish 'browser blocked it' from 'CMP blocked it' in an audit.
- Treat Privacy Sandbox APIs as deprecated history, not a live adapter to plan around.

@@text
## Prerequisites

- Required: **adtech1** (GPC is a browser signal, not a GPP section; state applicability comes before the signal) and **law3** (US state opt-out laws and phased recognition of universal opt-out mechanisms).
- Optional: **web4** (CSP/headers as a server-side constraint layer) and **eng2** (consent state shape — `consentState` may be `null` on first visit).
- Lab 6 follows this lesson and drills `shouldHonorGPC(nav)` on the navigator channel only; this lesson adds the header channel, the state gate, and the audit distinction Lab 6 does not test.

## Why it matters

`Sec-GPC: 1` arrives on a request from a visitor in France, and your global resolver blocks every marketing tracker. The visitor consented in the EU; the block is now a false positive that costs you revenue and, in the audit, a "why did we block?" you cannot answer. The reverse failure is worse: a California visitor sends GPC and your resolver, which only reads `navigator.globalPrivacyControl`, never sees it because JavaScript was blocked — the header was the channel that survived. GPC must be read on both channels, gated on state applicability first, and proven as *your* block in the audit log. This lesson makes each step executable.

## Worked example: both channels, state first, allowlists not substrings

Run each block, then read the prose — the code is the concept.

**1. Read the signal on both channels; strict equality only.**

```javascript
const gpcFromNavigator = (nav) => nav?.globalPrivacyControl === true; // undefined must not pass
const gpcFromHeaders = (headers) => headers["sec-gpc"] === "1";
console.log("JS channel:", gpcFromNavigator({ globalPrivacyControl: true }));
console.log("header channel:", gpcFromHeaders({ "sec-gpc": "1" }), "| string 'true' counts?", gpcFromNavigator({ globalPrivacyControl: "true" }));
// Honor the union: gpc = jsSignal || headerSignal — then check state applicability.
```

**2. GPC is a floor, not a ceiling — and only in applicable states.**

```javascript
const APPLICABLE_STATES = new Set(["CA", "CO", "CT", "VA", "UT", "TX"]); // teaching model — recognition is phased per state; re-check current law
function applyGpc(consent, gpcActive, state) {
  if (!gpcActive || !APPLICABLE_STATES.has(state)) return consent; // inert outside applicable states
  return { ...consent, marketing: false, sale: false };
}
const base = { analytics: true, marketing: true, sale: true };
console.log("CA + GPC:", applyGpc(base, true, "CA"));   // marketing/sale forced off; analytics untouched
console.log("FR + GPC:", applyGpc(base, true, "FR"));   // unchanged — no opt-out force in France
```

**3. Permissions-Policy is an allowlist, not a substring.**

```javascript
function parsePermissionsPolicy(header) {
  const out = {};
  for (const part of header.split(",")) {
    const [feature, raw] = part.trim().split("=");
    if (!feature || raw === undefined) continue;
    const list = raw.trim().replace(/^\(/, "").replace(/\)$/, "").trim();
    out[feature.trim()] = list === "" ? [] : list.split(/\s+/).map((s) => s.replace(/"/g, ""));
  }
  return out;
}
const policy = parsePermissionsPolicy("geolocation=(), camera=(), interest-cohort=(), microphone=(self)");
console.log(policy); // { geolocation: [], camera: [], "interest-cohort": [], microphone: ["self"] } — () is an empty allowlist, not "mentioned"
console.log("microphone allowed for self?", policy.microphone.includes("self"));
```

**4. Who blocked what? The audit log must say.**

```javascript
function auditBlock(source) { return source === "cmp-gate" ? "PROOF: our gate blocked" : "NOT DEFENSIBLE: browser blocked"; }
console.log(auditBlock("cmp-gate"));
console.log(auditBlock("firefox-etp"));
```

**5. ITP is a cap on age, decided by navigation type.**

```javascript
function itpCapDays({ persistent, crossSiteTrackerNav, hasQueryOrFragment }) {
  if (!persistent) return 0; // session cookies are not persistent — no cap applies
  return crossSiteTrackerNav && hasQueryOrFragment ? 1 : 7; // ITP 2.2 tightens; ITP 2.1 is the 7-day ceiling
}
console.log("ordinary persistent cookie:", itpCapDays({ persistent: true, crossSiteTrackerNav: false, hasQueryOrFragment: false })); // 7
console.log("after cross-site tracker nav with query:", itpCapDays({ persistent: true, crossSiteTrackerNav: true, hasQueryOrFragment: true })); // 1
```

## Global Privacy Control (GPC)

GPC is a browser-set signal (Firefox, Safari, Brave, Chrome via extension; toggled in browser settings) expressing "do not sell/share my personal information." Two delivery channels:
- **JavaScript**: `navigator.globalPrivacyControl === true` (readable by same-origin scripts; cross-origin scripts see it only if the page opts in via Permissions-Policy... in practice, read it on your origin).
- **HTTP header**: `Sec-GPC: 1` on every navigation request — server-side readable, survives JS blocking.

Legal weight: California (CPRA regs) **requires** treating GPC as a valid opt-out request. Other states (CO, CT, VA, UT, TX) recognize universal opt-out mechanisms in various forms; recognition is phased in on state-specific schedules, so "applicable states" is a dated, per-state question, not a universal constant — the exercise uses a labelled teaching set. The EU has no GPC mandate. Engineering rule: **check state applicability first, then the signal** — a bare `gpc === true` must never veto every regime. GPC is a *signal*, not a consent: it says "opt out of sale/sharing," not "I consent to analytics." Treat it as a floor, not a ceiling — it can only tighten, never loosen, your consent state. A visible "GPC Signal Honored" badge is a **house convention / best practice, not a verified California requirement**: the 2026-12-21 G1 re-check found no visible-confirmation duty in the OAG/CPPA pages fetched, so do not assert one until the current Title 11 CCR text is checked. (Lab 6's sandbox wires a badge as its house convention; this lesson grades the state gate, and makes the badge opt-in via an explicit flag for the same reason.)

## Permissions-Policy (formerly Feature-Policy)

The HTTP header `Permissions-Policy: geolocation=(), camera=(), interest-cohort=()` lets the *server* deny browser features site-wide. Read it as an allowlist: `()` is an empty allowlist (denied), `(*)` allows all origins, `("self")` allows only your origin. A substring check like `header.includes(feature + "=()")` is fragile — it misses `geolocation=(*)` overrides, quoted origins, and ordering — so parse the header into a feature → allowlist map and test membership. Relevance to CMPs:
- `interest-cohort=()` disables FLoC/Topics — a defunct, historical Privacy Sandbox API (FLoC was abandoned; Topics is deprecated/removed — see below).
- A CMP can't set this for third parties, but it teaches the pattern: **the server can constrain the browser more than JS can** — the same logic as CSP (web4).
- Paired with `Referrer-Policy: strict-origin` and `Cross-Origin-Opener-Policy`, headers form a defense-in-depth layer around tracking.

## Privacy Sandbox: deprecated history, not a live adapter

Google's Privacy Sandbox (Topics, FLEDGE/Protected Audience, Attribution Reporting, Private State Tokens, Protected App Signals...) proposed replacing third-party cookies with browser-mediated APIs. Timeline reality check for 2026: Google **rolled back** the third-party cookie phase-out (2024-25) after regulatory pressure, and the ad-measurement APIs themselves are now **deprecated/removed**. Checked 2026-12-21: [privacysandbox.com](https://privacysandbox.com/) is a historical archive (updated 2026-12-17) — deprecated Chrome Privacy Sandbox APIs have been removed, and Android Privacy Sandbox APIs are deprecated and scheduled for removal. Do not plan around Topics, Protected Audience, or Attribution Reporting as shipping APIs; Protected App Signals' status was not individually re-checked.

A few related browser features — **CHIPS, the Storage Access API, FedCM, and Private State Tokens** — survive outside that archive at developer.chrome.com / web.dev. They are named here only for orientation: their current status was **not individually re-verified** in the G1 check, so treat them as "re-check before use," not as verified shipping APIs. adtech5 covers the identity landscape that replaced them; this lesson only needs the verdict: deprecated history, and peers whose status you must re-check before building on them.

The lesson: **browser-vendor tracking policy is volatile; law is the durable constraint.** Build consent logic on legal requirements (opt-in/opt-out regimes), treat vendor APIs as pluggable adapters, and re-check their status before building on any of them.

## Safari ITP & Firefox ETP

- **Safari ITP** (per WebKit's ITP announcements): **ITP 1.0** (2017) had no general 7-day cap — classified tracking domains were purged after 30 days without interaction and HTML5 storage was partitioned. **ITP 2.1** (2019) caps *all* persistent `document.cookie` at 7 days, first-party **and** third-party. **ITP 2.2** tightens that to a 1-day cap for persistent cookies set after a cross-site-tracker navigation carrying a query string or fragment. Do not assume a persistent first-party consent cookie survives longer than 7 days in Safari.
- **Firefox ETP**: Enhanced Tracking Protection blocks known trackers by default (strict mode: all social trackers). "Blocked by browser" ≠ "blocked by your CMP" — audit logs must distinguish who blocked what (your sandbox's BLOCKED vs COOKIELESS PING states model this).

## The signal matrix a CMP reads

| Signal | Source | Meaning | Action |
|---|---|---|---|
| `navigator.globalPrivacyControl` | browser | opt-out of sale/share | check state applicability, then block marketing pre-banner |
| `Sec-GPC: 1` header | browser→server | same, server-visible | edge gate, same state check |
| `Permissions-Policy` | server | feature denial | parse as allowlist, respect, don't fight |
| IP geo | network | regime | law4 classifier |
| `Accept-Language` | browser | locale hint | tiebreaker only |
| Storage availability | browser | persistence risk | graceful degradation |

## Misconceptions, named

- **"GPC true blocks marketing everywhere."** Correction: applicability first. In France (or any non-applicable state) GPC changes nothing legally; in California it blocks sale/sharing marketing. A state-blind resolver is the exact bug the capstone removes.
- **"If JS is blocked, GPC is unreadable."** Correction: the `Sec-GPC: 1` header survives JS blocking. Reading only the navigator property misses the server-visible channel.
- **"A feature denied by Permissions-Policy is one whose name appears in the header."** Correction: presence is not denial — `camera=(*)` allows it. Parse the allowlist and test membership.
- **"First-party consent cookies survive ITP."** Correction: ITP 2.1 caps *all* persistent cookies at 7 days, first-party included, and ITP 2.2 tightens to 1 day after a cross-site-tracker navigation with a query or fragment.
- **"The 'GPC Signal Honored' badge is a California legal requirement."** Correction: it is a house convention. The 2026-12-21 re-check found no visible-confirmation duty in the OAG/CPPA pages fetched.
- **"CHIPS and FedCM are shipping Privacy Sandbox APIs."** Correction: their status was not individually re-verified in the G1 check. Topics, Protected Audience, and Attribution Reporting are deprecated/removed — different verdicts, do not merge them.

## Decision scenario — work it before the quizzes

A request carries `Sec-GPC: 1` only (JS blocked), `Permissions-Policy: geolocation=(), microphone=(self)`, and geo-IP says **Colorado**. Consent state: marketing true, analytics true. A teammate blocks marketing (correct) and also blocks microphone for your own origin (incorrect). Which two gates did they get right and wrong, and what does the audit log need to show about the marketing block? The quizzes use the same shape with France, with `geolocation=(*)`, and with a cross-site-tracker navigation.

@@quiz
A visitor in **France** sends `Sec-GPC: 1` and has granted marketing consent. What does the resolver do?
* Marketing follows consent — GPC has no opt-out force outside applicable US states
- Block marketing, because the header is present
- Block marketing, because GPC is a GPP section
- Grant analytics, because GPC confirms the visitor
? Applicability is checked before the signal: France is not an applicable state, so the consent state governs. The header-only option is the state-blind bug; the GPP-section option confuses a browser signal with a container; and GPC never grants consent — it can only tighten.
@@quiz
JavaScript is blocked on the page, but the request carries `Sec-GPC: 1` from a California visitor. `navigator.globalPrivacyControl` is never read. What does the resolver do?
* Block marketing — the header channel survives JS blocking, and California is applicable
- Do nothing, because the JS property is the only authoritative channel
- Block all tracking including essential cookies, because GPC is a global veto
- Do nothing, because GPC only matters after the banner renders
? The header is a first-class channel, readable server-side, and California is an applicable state. The JS-only option misses the surviving channel; the global-veto option overstates GPC's scope (essential storage is not a sale/share); and pre-banner suppression is the whole point of reading it early.
@@quiz
`Permissions-Policy: geolocation=(), camera=(*), interest-cohort=()` — which features are denied, and how do you know?
* Geolocation and interest-cohort only — `()` is an empty allowlist, `(*)` allows all origins
- All three, because all three names appear in the header
- Camera only, because `(*)` is a wildcard denial
- Geolocation only, because the others are historical APIs
? Denial is an empty allowlist, not presence. The all-three option is the substring-check bug; the camera option inverts `(*)`; and interest-cohort's historical status does not change how this header parses — both `()` entries are denied.
@@quiz
A persistent first-party consent cookie is set after a cross-site-tracker navigation whose URL carries a query string. In Safari, what cap applies?
* 1 day — ITP 2.2 tightens persistent cookies set after such a navigation
- 7 days — ITP 2.1 is the only cap, and first-party cookies are exempt from it
- 30 days — ITP 1.0's classified-domain purge
- No cap — consent cookies are exempt from ITP
? ITP 2.2's 1-day rule applies to persistent cookies after a cross-site-tracker navigation with a query string or fragment, first-party included. The 7-day option states ITP 2.1's ceiling but misses the 2.2 tightening; the 30-day figure belongs to ITP 1.0's classified-domain purge; and consent cookies get no exemption.
@@quiz
A colleague proposes building a new integration on CHIPS, citing this track as evidence it ships. What is the correct response?
* Re-check vendor docs first — CHIPS's status was not individually re-verified in the 2026-12-21 check
- Build it — CHIPS is a live Privacy Sandbox API like Topics was
- Build it — CHIPS replaced Protected Audience
- Drop it — CHIPS is deprecated/removed, same as Topics
? The lesson gives three different verdicts: Topics/Protected Audience/Attribution Reporting are deprecated/removed; CHIPS, Storage Access API, FedCM, and Private State Tokens are unverified peers named only for orientation. Treating unverified as either shipping or dead is the error.
@@quiz
The Audit Log shows a tracker as BLOCKED. In an audit, what must you be able to show to call this a compliance control?
* That *your* consent gate blocked it, with evidence — browser or blocker action is not your control
- That the tracker was blocked, whoever blocked it
- That Firefox ETP blocked it, because ETP is stronger than a CMP
- Nothing — auditors ignore block state
? Compliance evidence must show your gate's behaviour. Browser/ETP blocking can disappear with a browser update and proves nothing about your consent logic. The tracker-was-blocked option accepts any cause; the ETP option mistakes a browser default for a control.
@@drill
Given `Sec-GPC: 1` only (no JS), state **Colorado**, consent `{ marketing: true, analytics: true }`, and a house badge enabled: decide `gpcActive`, `marketingAllowed`, `analyticsAllowed`, and `badge`. Then state what changes if the state were France.
= gpcActive true, marketingAllowed false, analyticsAllowed true, badge 'GPC Signal Honored' — in France marketingAllowed follows consent (true) and badge is ''
= active, marketing blocked, analytics allowed, badge shown — France: marketing follows consent, no badge
? Colorado is applicable, so the header channel blocks marketing while analytics (not a sale/share) follows consent; the badge appears only because the house convention is enabled, not because the law verified requires it. In France the same header is legally inert — a resolver that answers identically for both states is state-blind.
@@flashcards
A visitor's browser signals an opt-out in both JavaScript and an HTTP header. Which signal is that, and what are its two forms? :: Global Privacy Control (GPC), in two forms: navigator.globalPrivacyControl in JavaScript and the Sec-GPC HTTP header. Read both — a JS-only check misses visitors whose script access is blocked.
JavaScript is blocked, but the server still sees an opt-out header. Which header form of GPC is that, and why does it survive JS blocking? :: The Sec-GPC HTTP header form of GPC: it is server-readable, so it survives JavaScript being blocked. A JS-only GPC implementation would silently ignore every visitor with scripts disabled.
GPC arrives while another signal suggests granting marketing. Can GPC ever loosen consent state? :: No — GPC can only tighten consent state, never loosen it. A GPC signal must force marketing/sale-share categories to denied even where another signal or stored consent suggests granted; tightening-only is the safe composition rule.
GPC should be honored in California but ignored in the EU and Japan. What two checks do you apply before acting on it? :: Applicability first (California and other states on phased recognition schedules), then the signal itself. GPC is inert in the EU and Japan — honoring it there as if it were consent, or ignoring it in a recognising state, both fail.
You show a 'GPC Signal Honored' badge after the signal. Is that a verified California legal requirement, and what should you say about it? :: No — it is a house convention, NOT a verified California requirement. The 2026-12-21 G1 re-check found no such duty in the OAG/CPPA pages fetched, so label the badge as a house convention and do not present it as a legal mandate.
You want a server header to deny browser features site-wide, parsed as allowlists. Which header, and what do (), (*) and ('self') mean? :: Permissions-Policy: a server header denying browser features site-wide, parsed as allowlists — () denies all, (*) allows all, ('self') allows only the own origin. Denying by default with explicit allowlists is the fail-closed reading.
An old Permissions-Policy header disables the historical FLoC/Topics APIs. Which value did that, and is it still a live API to support? :: The defunct Permissions-Policy values that disabled the historical FLoC/Topics APIs. They are dead — do not build support for APIs that no longer exist; keep the header for live features only.
A vendor pitches Privacy Sandbox APIs as the live cookie replacement. What is their current status, and how should you teach them? :: DEPRECATED/REMOVED: a former Google cookie-replacement API suite, and privacysandbox.com is now a historical archive (updated 2026-12-17). Teach them as history, not as a live adapter to integrate.
A first-party persistent document.cookie vanishes after a week in Safari. Which versioned rule caps it, and when does it tighten to one day? :: Safari's Intelligent Tracking Prevention: ITP 2.1 caps ALL persistent document.cookie (first and third party) at 7 days; ITP 2.2 tightens to 1 day after a cross-site-tracker navigation with a query string or fragment. Plan consent storage assuming the cap.
A vendor relies on CHIPS or FedCM, but neither was individually re-verified in the last check. What do you do before building on them? :: Treat them as unverified peers: their status was not individually re-verified in the 2026-12-21 G1 check. Re-check vendor and browser documentation before building on them — do not ship a consent path on an assumed API status.

@@exercise Warm-up: Is GPC active?
GPC arrives on two channels: the JS property and the HTTP header. Write `isGpcActive(navGPC, secGPCHeader)` that returns `true` when `navGPC === true` OR `secGPCHeader === '1'`, `false` otherwise (note: `navGPC` may be `undefined`, and the header may be `undefined` or any other string).
@@starter
function isGpcActive(navGPC, secGPCHeader) {
  throw new Error("TODO: implement isGpcActive");
}
@@tests
check(isGpcActive(true, undefined), true, "nav property active");
check(isGpcActive(false, "1"), true, "header active — survives JS blocking");
check(isGpcActive(true, "1"), true, "both channels");
check(isGpcActive(false, undefined), false, "nothing set");
check(isGpcActive(undefined, undefined), false, "undefined nav fails closed");
check(isGpcActive(false, "0"), false, "header '0' is not active");
check(isGpcActive("true", undefined), false, "string 'true' is not the boolean — strict equality only");
@@hint
Tier 1 — concept: two channels, strict equality on each — truthy values are not the signal.
Tier 2 — approach: test each channel separately and combine them.
Tier 3 — code: `navGPC === true || secGPCHeader === "1"`.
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
check(consentFlag(undefined, "marketing"), false, "undefined state fails closed");
@@hint
Tier 1 — concept: a missing state and a denied flag must look identical to the gate — fail closed.
Tier 2 — approach: guard the state itself, then test the flag with strict equality.
Tier 3 — code: `consentState ? consentState[key] === true : false`.
@@solution
function consentFlag(consentState, key) {
  return consentState ? consentState[key] === true : false;
}
@@exercise Write a state-gated GPC signal resolver
Write `resolveGpcSignals(navGPC, secGPCHeader, consentState, state, showBadge)` returning `{ gpcActive: boolean, applicable: boolean, marketingAllowed: boolean, analyticsAllowed: boolean, badge: string }`. Rules: `gpcActive` is true if EITHER `navGPC === true` OR `secGPCHeader === '1'`. `applicable` is true only when `state` is one of the teaching set `CA, CO, CT, VA, UT, TX` (labelled as a phased-in simplification — re-check current law per state). When `gpcActive && applicable`: `marketingAllowed` must be `false` regardless of `consentState`, `analyticsAllowed` follows `consentState.analytics`, and `badge` is `'GPC Signal Honored'` only when `showBadge === true`, else `''`. When GPC is inactive OR not applicable: `marketingAllowed` and `analyticsAllowed` follow `consentState` (booleans, null-safe), and `badge` is `''`. `consentState` may be null (treat as all-false).
@@starter
function resolveGpcSignals(navGPC, secGPCHeader, consentState, state, showBadge) {
  throw new Error("TODO: resolveGpcSignals");
}
@@tests
const on = resolveGpcSignals(true, undefined, { marketing: true, analytics: true }, "CA", true);
check(on.gpcActive, true, "nav GPC active");
check(on.applicable, true, "CA is applicable");
check(on.marketingAllowed, false, "GPC blocks marketing in CA even with marketing granted");
check(on.analyticsAllowed, true, "GPC does not touch analytics — it is a sale/share opt-out, not an analytics veto");
check(on.badge, 'GPC Signal Honored', "badge shown only because the house convention is enabled");
const hdr = resolveGpcSignals(false, '1', { marketing: true, analytics: false }, "CO", true);
check(hdr.gpcActive, true, "header GPC active when JS is blocked");
check(hdr.marketingAllowed, false, "header blocks marketing in an applicable state");
const fr = resolveGpcSignals(true, '1', { marketing: true, analytics: true }, "FR", true);
check(fr.gpcActive, true, "signal is active — the state gate, not the channel, decides its force");
check(fr.applicable, false, "France is not an applicable state");
check(fr.marketingAllowed, true, "France + GPC: marketing follows consent — GPC is legally inert in the EU");
check(fr.badge, '', "no badge in a non-applicable state");
const noBadge = resolveGpcSignals(true, undefined, { marketing: true, analytics: true }, "CA", false);
check(noBadge.marketingAllowed, false, "marketing still blocks in CA without the badge — the badge is a house convention, not the control");
check(noBadge.badge, '', "badge suppressed when showBadge is false");
const off = resolveGpcSignals(false, undefined, { marketing: true, analytics: true }, "CA", true);
check(off.gpcActive, false, "GPC off");
check(off.marketingAllowed, true, "marketing follows consent when GPC is inactive");
check(off.badge, '', "no badge when GPC is inactive");
const nullState = resolveGpcSignals(false, undefined, null, "CA", false);
check(nullState.marketingAllowed, false, "null consent -> false");
check(nullState.analyticsAllowed, false, "null consent -> false analytics");
@@hint
Tier 1 — concept: applicability is checked before the signal's force, and the badge is a separate house choice, not part of the legal decision.
Tier 2 — approach: compute the active flag, then the applicable flag, then branch on both together; read consent null-safely in every other branch.
Tier 3 — code: `const APPLICABLE = new Set(["CA", "CO", "CT", "VA", "UT", "TX"]);` then `if (gpcActive && APPLICABLE.has(state)) { ... }`
@@solution
function resolveGpcSignals(navGPC, secGPCHeader, consentState, state, showBadge) {
  const gpcActive = navGPC === true || secGPCHeader === '1';
  const applicable = ["CA", "CO", "CT", "VA", "UT", "TX"].includes(state);
  if (gpcActive && applicable) {
    return {
      gpcActive: true,
      applicable: true,
      marketingAllowed: false,
      analyticsAllowed: consentState ? consentState.analytics === true : false,
      badge: showBadge === true ? 'GPC Signal Honored' : '',
    };
  }
  return {
    gpcActive,
    applicable,
    marketingAllowed: consentState ? consentState.marketing === true : false,
    analyticsAllowed: consentState ? consentState.analytics === true : false,
    badge: '',
  };
}
@@exercise Parse a Permissions-Policy header as allowlists
Write `parsePermissionsPolicy(header)` returning an object mapping each feature name to its allowlist array: `()` → `[]`, `(*)` → `["*"]`, `("self")` → `["self"]`, `("self" https://partner.example)` → `["self", "https://partner.example"]`. Tolerate spaces around `=`, commas between entries, and quoted origins. Write `isFeatureAllowed(policy, feature)` returning `true` only when the parsed allowlist for `feature` includes `"*"` or `"self"` — i.e. the feature is usable by at least your own origin; a missing feature or an empty allowlist returns `false`. This replaces substring checks: presence in the header is not denial.
@@starter
function parsePermissionsPolicy(header) {
  throw new Error("TODO: implement parsePermissionsPolicy");
}
function isFeatureAllowed(policy, feature) {
  throw new Error("TODO: implement isFeatureAllowed");
}
@@tests
const p = parsePermissionsPolicy("geolocation=(), camera=(), interest-cohort=()");
check(JSON.stringify(p.geolocation), JSON.stringify([]), "() is an empty allowlist — denied, not merely mentioned");
check(JSON.stringify(p.camera), JSON.stringify([]), "() denied for camera too");
check(JSON.stringify(p["interest-cohort"]), JSON.stringify([]), "hyphenated feature name parses as one key");
check(isFeatureAllowed(p, "geolocation"), false, "empty allowlist is not allowed");
check(isFeatureAllowed(p, "microphone"), false, "missing feature fails closed, not allowed by default");
const p2 = parsePermissionsPolicy('camera=(*), microphone=(self), payment= ("self" https://partner.example)');
check(JSON.stringify(p2.camera), JSON.stringify(["*"]), "(*) parses to a wildcard allowlist");
check(JSON.stringify(p2.microphone), JSON.stringify(["self"]), "quoted self parses without quotes");
check(JSON.stringify(p2.payment), JSON.stringify(["self", "https://partner.example"]), "multi-origin allowlist preserves order");
check(isFeatureAllowed(p2, "camera"), true, "wildcard allows");
check(isFeatureAllowed(p2, "microphone"), true, "self allows your own origin");
check(isFeatureAllowed(p2, "geolocation"), false, "feature absent from the second header still fails closed");
@@hint
Tier 1 — concept: a Permissions-Policy value is a list of origins; `()` means nobody, not "mentioned".
Tier 2 — approach: split the header into entries, then split each entry into feature and parenthesised list, stripping quotes and empties.
Tier 3 — code: `const list = raw.trim().replace(/^\(/, "").replace(/\)$/, "").trim();` then `list === "" ? [] : list.split(/\s+/).map((s) => s.replace(/"/g, ""))`.
@@solution
function parsePermissionsPolicy(header) {
  const out = {};
  for (const part of header.split(",")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const feature = part.slice(0, eq).trim();
    if (!feature) continue;
    const list = part.slice(eq + 1).trim().replace(/^\(/, "").replace(/\)$/, "").trim();
    out[feature] = list === "" ? [] : list.split(/\s+/).map((s) => s.replace(/"/g, ""));
  }
  return out;
}
function isFeatureAllowed(policy, feature) {
  const allow = policy?.[feature];
  return Array.isArray(allow) && (allow.includes("*") || allow.includes("self"));
}
@@exercise Decide an ITP cookie cap
Write `itpCapDays(facts)` returning the Safari ITP persistent-cookie cap in days for `facts` = `{ persistent, crossSiteTrackerNav, hasQueryOrFragment }`. Rules: a non-persistent (session) cookie has no persistent cap — return `0`. A persistent cookie set after a cross-site-tracker navigation carrying a query string or fragment is capped at **1 day** (ITP 2.2). Every other persistent cookie is capped at **7 days** (ITP 2.1, first-party and third-party alike). The cap is on cookie *age*, not on whether the cookie is a consent cookie — there is no consent-cookie exemption.
@@starter
function itpCapDays(facts) {
  throw new Error("TODO: implement itpCapDays");
}
@@tests
check(itpCapDays({ persistent: true, crossSiteTrackerNav: true, hasQueryOrFragment: true }), 1, "ITP 2.2: cross-site tracker nav with query/fragment tightens the cap to 1 day");
check(itpCapDays({ persistent: true, crossSiteTrackerNav: true, hasQueryOrFragment: false }), 7, "cross-site nav without query/fragment stays at the ITP 2.1 7-day cap");
check(itpCapDays({ persistent: true, crossSiteTrackerNav: false, hasQueryOrFragment: true }), 7, "query alone, without a cross-site tracker nav, is not the ITP 2.2 trigger");
check(itpCapDays({ persistent: true, crossSiteTrackerNav: false, hasQueryOrFragment: false }), 7, "ordinary persistent cookie: ITP 2.1 7-day cap, first-party included");
check(itpCapDays({ persistent: false, crossSiteTrackerNav: true, hasQueryOrFragment: true }), 0, "session cookies are not persistent — no persistent cap applies");
@@hint
Tier 1 — concept: ITP 2.2 needs both conditions together; either one alone leaves the 7-day ceiling.
Tier 2 — approach: handle the non-persistent case first, then test the conjunction for the tighter cap.
Tier 3 — code: `if (!facts.persistent) return 0; return facts.crossSiteTrackerNav && facts.hasQueryOrFragment ? 1 : 7;`
@@solution
function itpCapDays(facts) {
  if (!facts.persistent) return 0;
  return facts.crossSiteTrackerNav && facts.hasQueryOrFragment ? 1 : 7;
}

@@text
## Try it, then Lab 6

Next: **Lab 6 — Universal Opt-Out Signals (GPC)** grades `shouldHonorGPC(nav)` on the navigator channel and wires the sandbox's GPC switch, where the Meta pixel flips to BLOCKED and the house-convention badge appears. Sandbox check (exploratory, not credited): set the region to **US**, toggle **GPC = true**, and open DevTools → Network / the Audit Log. Expected: marketing trackers BLOCKED and the "GPC Signal Honored" badge shown (house convention in this build, not a verified legal requirement). Then toggle the region to **EU** with GPC still on: the state gate in this lesson is what should change your reasoning — Lab 6 grades the navigator channel; the state gate is graded here.

@@text
## Sources & check date

Checked **2026-12-21**. GPC per California CPRA regulations and the Sec-GPC / navigator signal; Permissions-Policy per the W3C specification; Privacy Sandbox status per privacysandbox.com (historical archive, updated 2026-12-17). A visible 'GPC honored' badge is a house convention — no visible-confirmation duty was verified in the 2026-12-21 re-check.
