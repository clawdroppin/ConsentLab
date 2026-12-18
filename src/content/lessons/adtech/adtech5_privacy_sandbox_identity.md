@@lesson adtech5 Privacy Sandbox & the Post-Cookie Identity Landscape
@@concepts privacy-sandbox, identity, post-cookie
@@text
For five years the ad industry planned around a deadline: Chrome would kill third-party cookies. The deadline came, went, and was abandoned — Google dropped deprecation in 2024 and confirmed in 2025 that third-party cookies stay in Chrome, with user-choice controls. Meanwhile Safari and Firefox killed them by default years ago. The result is the messiest possible status quo: **cookies are dead in two major browsers, alive-but-gated in Chrome, and regulated to death everywhere else.**

The industry's answer to all of this is two-fold: *Privacy Sandbox* (privacy-preserving measurement APIs) and *consent-based identity* (UID2.0, ID5, hashed email). A CMP engineer needs to know both — because both still process personal data, and neither is a consent exemption.

## Privacy Sandbox: three APIs, one philosophy

The philosophy: do the computation **on the user's device** or **in aggregate**, and never hand out cross-site identifiers.

```javascript
// What each API actually does — and what leaves the device
const apis = {
  "topics":               "on-device-only",            // interests inferred locally; a site sees <=5 topics/week
  "protected-audience":   "on-device-execution",       // auction runs IN the browser; bids never leave
  "attribution-reporting": "aggregated-reports",       // conversions reported in aggregate + noise, not per-user
};
for (const [api, level] of Object.entries(apis)) console.log(api.padEnd(22), "->", level);
// None of these expose a cross-site user ID. All of them still process browsing-derived data.
```

- **Protected Audience** (ex-FLEDGE): retargeting auctions execute *inside the browser*. The seller's and buyer's worklets run on-device; interest groups never leave the machine.
- **Attribution Reporting**: the browser records impressions/clicks locally and reports conversions **aggregated with noise** — no report identifies a single user.
- **Topics**: the browser infers up to ~350 interest topics from recent browsing history on-device, and a visiting site may receive at most 5 per week, rotating weekly. No identifiers, no cross-site signal.

## Sandbox ≠ consent-free

This is the trap. "Privacy-preserving by design" is an *architecture* claim, not a *lawful basis* claim. Under ePrivacy Art. 5(3) and the EDPB's position, an API that infers interests from a user's browsing history processes personal data tied to that user's device — consent rules apply just the same. The correct compliance posture is **default-deny**: every new API (Sandbox or otherwise) sits behind the CMP until a real legal analysis says otherwise.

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

On mobile, Apple's ATT (AppTrackingTransparency) made the IDFA opt-in since iOS 14.5 — its collapse is why aggregated measurement (SKAdNetwork-style) and server-side identity graphs became mainstream. Google's Android Privacy Sandbox was scaled back in 2024; the durable lesson is architectural, not political: **the future is on-device computation and consented identity, not silent cross-site tracking.**

@@quiz
Where does a Protected Audience ad auction execute?
* Inside the user's browser, on-device — bidding logic and interest groups never leave the machine
- On Google's ad servers, with anonymized user segments
- On the publisher's ad server, before the page loads
- In a trusted execution environment owned by the buyer
? That's the entire design goal of Protected Audience (ex-FLEDGE): cross-site data stays on the device. It changes who *computes*, not what data is *processed* — consent still applies.

@@quiz
What does the Attribution Reporting API guarantee about its reports?
* Conversions are reported in aggregate with added noise — no report can identify an individual user's cross-site journey
- Reports identify users but are end-to-end encrypted
- Only first-party conversions are ever reported
- Reports require third-party cookies to attribute correctly
? Aggregation + noise is the privacy mechanism (a differential-privacy flavor). If a report could single out a user, the API would fail its own design goal — and still wouldn't exempt you from consent.

@@quiz
As of 2025–2026, what is the status of third-party cookies in Chrome?
* Google abandoned deprecation — cookies remain, with user-choice controls; but Safari and Firefox block them by default
- Chrome deprecated them in 2024 and they are gone
- Chrome deprecated them on the original 2024 schedule and every browser followed
- They were banned globally by the DMA
? The deprecation saga ended without deprecation. The practical CMP reality: partitioned/first-party storage in Chrome, blocked-by-default in Safari/Firefox — consent engineering must work in all three worlds.

@@drill
Name the Chrome-led family of open-web APIs (Protected Audience, Attribution Reporting, Topics) designed to enable ad measurement without cross-site identifiers.
= privacy sandbox
= the privacy sandbox
= chrome privacy sandbox
= privacy sandbox apis
? The Privacy Sandbox. Note the compliance trap: privacy-preserving architecture ≠ lawful basis — these APIs still need consent under ePrivacy when they process user-derived data.

@@flashcards
Privacy Sandbox :: Chrome-led suite of open-web APIs (Protected Audience, Attribution Reporting, Topics) for ad measurement without cross-site identifiers
Protected Audience :: on-device retargeting auction API — bidding worklets and interest groups run in the browser; cross-site data never leaves
Attribution Reporting :: conversion measurement API that reports only in aggregate, with noise — no user-level cross-site reports
Topics API :: on-device interest inference — a site receives at most 5 topics per week from recent browsing, rotating weekly, no identifiers
Default-deny :: the compliance posture of keeping every new tracking API behind consent until a legal analysis proves otherwise — Sandbox included
UID2.0 :: prebid.org's consent-based identity standard built on hashed email — one of the main post-cookie identity attempts
ID5 :: vendor identity graph providing consent-based cross-device identifiers as a third-party-cookie alternative
ATT :: Apple's AppTrackingTransparency — iOS opt-in permission for the IDFA; its absence drove aggregated, SKAdNetwork-style measurement

@@exercise Warm-up: Classify the APIs
Write `classifyApi(api)` returning the architecture class of a Privacy Sandbox API: `"topics"` -> `"on-device-only"`, `"protected-audience"` -> `"on-device-execution"`, `"attribution-reporting"` -> `"aggregated-reports"`, and any unknown API -> `"unknown"`.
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