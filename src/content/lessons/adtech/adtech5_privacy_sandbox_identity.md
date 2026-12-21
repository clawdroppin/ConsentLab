@@lesson adtech5 Privacy Sandbox & the Post-Cookie Identity Landscape
@@concepts privacy-sandbox, identity, post-cookie

@@objectives
- Classify the deprecated Privacy Sandbox APIs (Protected Audience, Attribution Reporting, and peers) and the 2026-12-21 status verdict for each.
- Rank identity alternatives without cookies by consent, freshness, and browser support, and run the audience-eligibility check.
- State plainly that the Sandbox is not consent-free and that third-party cookies remain alive-but-gated in Chrome.

@@text
For five years the ad industry planned around a deadline: Chrome would kill third-party cookies. The deadline came, went, and was abandoned — Google dropped deprecation in 2024 and confirmed in 2025 that third-party cookies stay in Chrome, with user-choice controls. *The Sandbox-API status below was verified 2026-12-21; the Chrome deprecation-abandonment timeline itself was not individually re-fetched in that check — treat it as reported background, not a verified verdict.* Meanwhile Safari and Firefox killed them by default years ago. The result is the messiest possible status quo: **cookies are dead in two major browsers, alive-but-gated in Chrome, and regulated to death everywhere else.**

The industry's attempted answer was two-fold: *Privacy Sandbox* (privacy-preserving measurement APIs) and *consent-based identity* (UID2.0, ID5, hashed email). A CMP engineer needs to know both — the Sandbox APIs are now **deprecated/removed history** (see status note below), and consent-based identity still processes personal data, so neither was ever a consent exemption.

## Privacy Sandbox (deprecated history): three APIs, one philosophy

The philosophy, while the APIs existed: do the computation **on the user's device** or **in aggregate**, and never hand out cross-site identifiers.

```javascript
// What each (now deprecated/removed) API did — and what left the device
const apis = {
  "topics":               "on-device-only",            // interests inferred locally; a site saw <=5 topics/week
  "protected-audience":   "on-device-execution",       // auction ran IN the browser; bids never left
  "attribution-reporting": "aggregated-reports",       // conversions reported in aggregate + noise, not per-user
};
for (const [api, level] of Object.entries(apis)) console.log(api.padEnd(22), "->", level);
// None of these exposed a cross-site user ID. All of them still processed browsing-derived data.
```

- **Protected Audience** (ex-FLEDGE, deprecated/removed): retargeting auctions executed *inside the browser*. The seller's and buyer's worklets ran on-device; interest groups never left the machine.
- **Attribution Reporting** (deprecated/removed): the browser recorded impressions/clicks locally and reported conversions **aggregated with noise** — no report identified a single user.
- **Topics** (deprecated/removed): the browser inferred up to ~350 interest topics from recent browsing history on-device, and a visiting site could receive at most 5 per week, rotating weekly. No identifiers, no cross-site signal.

## Status: deprecated/removed — checked 2026-12-21

Do not plan around these APIs as shipping features. [privacysandbox.com](https://privacysandbox.com/) is now a **historical archive** (page updated 2026-12-17): deprecated Chrome Privacy Sandbox APIs have been removed, and Android Privacy Sandbox APIs are deprecated and scheduled for removal. Topics, Protected Audience, and Attribution Reporting belong in history lessons and post-mortems, not in new integrations.

A few related browser features — **CHIPS, the Storage Access API, FedCM, and Private State Tokens** — are named here only for orientation: they are documented at developer.chrome.com / web.dev rather than on privacysandbox.com. Their current status was **not individually re-verified** in the G1 check, so do not treat this lesson as evidence they ship in any particular form. Re-check vendor docs before building on any of them.

Sources / checked: privacysandbox.com (historical archive, updated 2026-12-17), checked 2026-12-21 (G1 verdict, task #7 F1).

## Sandbox ≠ consent-free

This is the trap — and it outlives the APIs. "Privacy-preserving by design" is an *architecture* claim, not a *lawful basis* claim. While these APIs ran, an API that inferred interests from a user's browsing history processed personal data tied to that user's device — consent rules applied just the same. The correct compliance posture is **default-deny**: every new API (Sandbox or otherwise) sits behind the CMP until a real legal analysis says otherwise.

```javascript
function sandboxPosture(api, hasConsent) {
  if (!hasConsent) return "blocked";           // default-deny, always first
  if (api === "topics") return "allowed";      // consent obtained -> on-device inference OK
  return "allowed";                            // protected-audience / attribution: consent obtained
}
console.log(sandboxPosture("topics", false));           // blocked
console.log(sandboxPosture("protected-audience", true)); // allowed
```

## Identity without cookies: the ranked menu

With third-party storage gone or partitioned, buyers and sellers resolve identity from *consented, logged-in, or vendor-graph* sources. The ranking matters because each rung is more durable and more regulated than the last:

```javascript
function bestIdentity(ctx) {
  if (ctx.firstPartyCookie) return "first-party-cookie"; // own domain, own consent — strongest
  if (ctx.uid20) return "uid20";                         // consent-based hashed email (prebid.org)
  if (ctx.id5) return "id5";                             // vendor identity graph
  if (ctx.fingerprint && ctx.consent) return "fingerprint"; // last resort — ONLY with explicit consent
  return "none";
}
console.log(bestIdentity({ firstPartyCookie: false, uid20: true, id5: true, fingerprint: true, consent: false }));
console.log(bestIdentity({ firstPartyCookie: false, uid20: false, id5: false, fingerprint: true, consent: true }));
```

On mobile, Apple's ATT (AppTrackingTransparency) made the IDFA opt-in since iOS 14.5 — its collapse is why aggregated measurement (SKAdNetwork-style) and server-side identity graphs became mainstream. Google's Android Privacy Sandbox is likewise deprecated and scheduled for removal (see status note above); the durable lesson is architectural, not political: **on-device computation and consented identity, not silent cross-site tracking.**

@@quiz
While the deprecated Protected Audience API existed, where did its ad auction execute?
* Inside the user's browser, on-device — bidding logic and interest groups never left the machine
- On Google's ad servers, with anonymized user segments
- On the publisher's ad server, before the page loads
- In a trusted execution environment owned by the buyer
? That's the entire design goal of Protected Audience (ex-FLEDGE): cross-site data stayed on the device. It changed who *computed*, not what data was *processed* — consent still applied. The API is now deprecated/removed (privacysandbox.com is a historical archive, updated 2026-12-17).

@@quiz
What did the (now deprecated/removed) Attribution Reporting API guarantee about its reports?
* Conversions were reported in aggregate with added noise — no report could identify an individual user's cross-site journey
- Reports identified users but were end-to-end encrypted
- Only first-party conversions were ever reported
- Reports required third-party cookies to attribute correctly
? Aggregation + noise was the privacy mechanism (a differential-privacy flavor). If a report could single out a user, the API would have failed its own design goal — and it still wouldn't have exempted you from consent.

@@quiz
As of 2025–2026, what is the status of third-party cookies in Chrome?
* Google abandoned deprecation — cookies remain, with user-choice controls; but Safari and Firefox block them by default
- Chrome deprecated them in 2024 and they are gone
- Chrome deprecated them on the original 2024 schedule and every browser followed
- They were banned globally by the DMA
? The deprecation saga ended without deprecation. The practical CMP reality: partitioned/first-party storage in Chrome, blocked-by-default in Safari/Firefox — consent engineering must work in all three worlds.

@@drill
Name the (now deprecated/removed) Chrome-led family of open-web APIs (Protected Audience, Attribution Reporting, Topics) designed to enable ad measurement without cross-site identifiers.
= privacy sandbox
= the privacy sandbox
= chrome privacy sandbox
= privacy sandbox apis
? The Privacy Sandbox — now deprecated/removed history: privacysandbox.com is a historical archive (updated 2026-12-17). Note the compliance trap: privacy-preserving architecture ≠ lawful basis — while they ran, these APIs still needed consent under ePrivacy when they processed user-derived data.

@@flashcards
Privacy Sandbox :: DEPRECATED/REMOVED — former Chrome-led suite of open-web APIs (Protected Audience, Attribution Reporting, Topics) for ad measurement without cross-site identifiers; privacysandbox.com is now a historical archive (updated 2026-12-17)
Protected Audience :: DEPRECATED/REMOVED — historically an on-device retargeting auction API: bidding worklets and interest groups ran in the browser; cross-site data never left
Attribution Reporting :: DEPRECATED/REMOVED — historically a conversion measurement API that reported only in aggregate, with noise — no user-level cross-site reports
Topics API :: DEPRECATED/REMOVED — historically on-device interest inference: a site received at most 5 topics per week from recent browsing, rotating weekly, no identifiers
Default-deny :: the compliance posture of keeping every new tracking API behind consent until a legal analysis proves otherwise — Sandbox included
UID2.0 :: prebid.org's consent-based identity standard built on hashed email — one of the main post-cookie identity attempts
ID5 :: vendor identity graph providing consent-based cross-device identifiers as a third-party-cookie alternative
ATT :: Apple's AppTrackingTransparency — iOS opt-in permission for the IDFA; its absence drove aggregated, SKAdNetwork-style measurement

@@exercise Warm-up: Classify the APIs
Write `classifyApi(api)` returning the historical architecture class of a (now deprecated/removed) Privacy Sandbox API: `"topics"` -> `"on-device-only"`, `"protected-audience"` -> `"on-device-execution"`, `"attribution-reporting"` -> `"aggregated-reports"`, and any unknown API -> `"unknown"`.
@@starter
function classifyApi(api) {
  throw new Error("TODO: implement classifyApi");
}
@@tests
check(classifyApi("topics"), "on-device-only", "topics run purely on-device");
check(classifyApi("protected-audience"), "on-device-execution", "auction executes on-device");
check(classifyApi("attribution-reporting"), "aggregated-reports", "reports leave in aggregate");
check(classifyApi("some-new-api"), "unknown", "unknown API -> unknown");
@@hint
A lookup object plus a fall-through is the cleanest shape: `const CLASSES = {...}; return CLASSES[api] ?? "unknown";` — `??` handles the unknown case in one line.
@@solution
function classifyApi(api) {
  const CLASSES = {
    "topics": "on-device-only",
    "protected-audience": "on-device-execution",
    "attribution-reporting": "aggregated-reports",
  };
  return CLASSES[api] ?? "unknown";
}
@@exercise Pick the best identity
Write `bestIdentity(ctx)` where ctx has booleans `firstPartyCookie`, `uid20`, `id5`, `fingerprint` and a `consent` flag. Return the strongest available identifier by priority: `"first-party-cookie"`, then `"uid20"`, then `"id5"`. The `"fingerprint"` identifier is returned ONLY when `ctx.consent === true`. If nothing qualifies, return `"none"`.
@@starter
function bestIdentity(ctx) {
  throw new Error("TODO: implement bestIdentity");
}
@@tests
check(bestIdentity({ firstPartyCookie: true, uid20: true, id5: true, fingerprint: true, consent: false }), "first-party-cookie", "own cookie wins");
check(bestIdentity({ firstPartyCookie: false, uid20: true, id5: true, fingerprint: true, consent: false }), "uid20", "uid20 beats id5");
check(bestIdentity({ firstPartyCookie: false, uid20: false, id5: true, fingerprint: true, consent: true }), "id5", "id5 beats fingerprint even with consent");
check(bestIdentity({ firstPartyCookie: false, uid20: false, id5: false, fingerprint: true, consent: true }), "fingerprint", "fingerprint only with consent");
check(bestIdentity({ firstPartyCookie: false, uid20: false, id5: false, fingerprint: true, consent: false }), "none", "fingerprint without consent = none");
@@hint
Four early returns in priority order. The fingerprint check is the only one with two conditions: `ctx.fingerprint && ctx.consent === true`. Everything after the last `if` is `return "none"`.
@@solution
function bestIdentity(ctx) {
  if (ctx.firstPartyCookie) return "first-party-cookie";
  if (ctx.uid20) return "uid20";
  if (ctx.id5) return "id5";
  if (ctx.fingerprint && ctx.consent === true) return "fingerprint";
  return "none";
}
@@exercise Audience eligibility check
Write `audienceEligibility({ browserSupport, consent, dataFreshnessDays, maxAgeDays })` returning `"ineligible"` when the browser lacks support or consent is missing; `"stale"` when the data is older than `maxAgeDays`; `"eligible"` otherwise (freshness exactly equal to `maxAgeDays` still counts as eligible).
@@starter
function audienceEligibility(ctx) {
  throw new Error("TODO: implement audienceEligibility");
}
@@tests
check(audienceEligibility({ browserSupport: false, consent: true, dataFreshnessDays: 1, maxAgeDays: 30 }), "ineligible", "no browser support");
check(audienceEligibility({ browserSupport: true, consent: false, dataFreshnessDays: 1, maxAgeDays: 30 }), "ineligible", "no consent");
check(audienceEligibility({ browserSupport: true, consent: true, dataFreshnessDays: 45, maxAgeDays: 30 }), "stale", "data older than max age");
check(audienceEligibility({ browserSupport: true, consent: true, dataFreshnessDays: 30, maxAgeDays: 30 }), "eligible", "boundary: exactly max age is eligible");
check(audienceEligibility({ browserSupport: true, consent: true, dataFreshnessDays: 3, maxAgeDays: 30 }), "eligible", "fresh data");
@@hint
Two guards first (`!browserSupport || !consent` -> "ineligible"), then one comparison (`dataFreshnessDays > maxAgeDays` -> "stale" — strict greater-than, so equality is eligible), then "eligible".
@@solution
function audienceEligibility(ctx) {
  if (!ctx.browserSupport || !ctx.consent) return "ineligible";
  if (ctx.dataFreshnessDays > ctx.maxAgeDays) return "stale";
  return "eligible";
}