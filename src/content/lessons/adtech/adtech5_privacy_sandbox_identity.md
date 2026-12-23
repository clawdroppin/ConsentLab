@@lesson adtech5 Privacy Sandbox & the Post-Cookie Identity Landscape
@@concepts privacy-sandbox, identity, post-cookie

@@objectives
- Classify the deprecated Privacy Sandbox APIs (Protected Audience, Attribution Reporting, and peers) and the 2026-12-21 status verdict for each.
- Rank identity alternatives without cookies by consent, freshness, and browser support, and run the audience-eligibility check.
- State plainly that the Sandbox is not consent-free and that third-party cookies remain alive-but-gated in Chrome.

@@text
## Prerequisites

- Required: **adtech2** (hashed PII is pseudonymous, and identity resolution needs consent plus the `ad_user_data` transmission gate) and **adtech4** (Privacy Sandbox APIs are deprecated history; peers such as CHIPS/FedCM have unverified status).
- Optional: **adtech3** (server-side identity graphs and CAPI) and **law2** (why "privacy-preserving by design" is not a lawful basis).
- No lab follows this lesson in the curriculum spine — the next item is audit1. The eligibility and ranking decisions below are graded here; audit1 reuses them when you audit an identity vendor.

## Why it matters

A vendor pitches you a "consent-free identity" built on a deprecated API, with a stale hashed-email graph, in a browser that does not support the API at all. Each clause alone kills the pitch: deprecated means do not build on it, stale means the data is past its useful life, and unsupported means the fallback fires silently. If your ranking returns the strongest *available* identifier without checking consent, freshness, and browser support, you ship exactly that pitch — and the audit log will show a tracker firing on data the user never consented to. This lesson makes eligibility part of the ranking itself, and treats the Sandbox's privacy architecture as what it is: a design claim, never a lawful basis.

## Worked example: eligibility is part of the ranking

Run each block, then read the prose — the code is the concept. The ranking below checks consent, freshness, and support for **every** rung, including the strongest one; a stale or unconsented first-party cookie does not win by being first in the list.

**1. Rank only eligible candidates.**

```javascript
const PRIORITY = ["first-party-cookie", "uid20", "id5", "fingerprint"];
function chooseIdentity(candidates) {
  for (const kind of PRIORITY) {
    const c = candidates.find((x) => x.kind === kind);
    if (!c || !c.available || c.consent !== true || !c.browserSupport) continue; // consent and support gate every rung
    if (c.ageDays > c.maxAgeDays) continue;                                      // stale rungs fall through
    return kind;
  }
  return "none";
}
const candidates = [
  { kind: "first-party-cookie", available: true, consent: true, browserSupport: true, ageDays: 45, maxAgeDays: 30 }, // stale — falls through
  { kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 },               // eligible
  { kind: "fingerprint", available: true, consent: false, browserSupport: true, ageDays: 1, maxAgeDays: 30 },        // no consent — never
];
console.log("choice:", chooseIdentity(candidates)); // uid20, not the stale first-party cookie
```

**2. Status verdicts are three different answers, not one.**

```javascript
function sandboxStatus(api) {
  if (["topics", "protected-audience", "attribution-reporting"].includes(api)) return "deprecated-removed";
  if (["chips", "storage-access", "fedcm", "private-state-tokens"].includes(api)) return "unverified-recheck";
  return "unknown";
}
console.log(sandboxStatus("topics"), "|", sandboxStatus("chips"), "|", sandboxStatus("some-new-api"));
```

**3. The Sandbox is not consent-free — and deprecated is not "consent-gated".**

```javascript
function sandboxPosture(api, hasConsent) {
  if (["topics", "protected-audience", "attribution-reporting"].includes(api)) return "deprecated-do-not-build"; // consent cannot revive a removed API
  if (!hasConsent) return "blocked"; // default-deny for everything else
  return "unverified-recheck";       // consent is necessary, never sufficient for an unverified API
}
console.log(sandboxPosture("topics", true), "|", sandboxPosture("chips", true), "|", sandboxPosture("chips", false));
```

## Privacy Sandbox (deprecated history): three APIs, one philosophy

For five years the ad industry planned around a deadline: Chrome would kill third-party cookies. The deadline came, went, and was abandoned — Google dropped deprecation in 2024 and confirmed in 2025 that third-party cookies stay in Chrome, with user-choice controls. *The Sandbox-API status below was verified 2026-12-21; the Chrome deprecation-abandonment timeline itself was not individually re-fetched in that check — treat it as reported background, not a verified verdict.* Meanwhile Safari and Firefox killed them by default years ago. The result is the messiest possible status quo: **cookies are dead in two major browsers, alive-but-gated in Chrome, and regulated to death everywhere else.**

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

A few related browser features — **CHIPS, the Storage Access API, FedCM, and Private State Tokens** — are named here only for orientation: they are documented at developer.chrome.com / web.dev rather than on privacysandbox.com. Their current status was **not individually re-verified** in the G1 check, so do not treat this lesson as evidence they ship in any particular form. Re-check vendor docs before building on any of them. Protected App Signals' status was likewise not individually re-checked.

Sources / checked: privacysandbox.com (historical archive, updated 2026-12-17), checked 2026-12-21 (G1 verdict, task #7 F1).

## Sandbox ≠ consent-free

This is the trap — and it outlives the APIs. "Privacy-preserving by design" is an *architecture* claim, not a *lawful basis* claim. While these APIs ran, an API that inferred interests from a user's browsing history processed personal data tied to that user's device — consent rules applied just the same. The correct compliance posture is **default-deny**: every new API (Sandbox or otherwise) sits behind the CMP until a real legal analysis says otherwise. Consent is necessary for any of these; it is never sufficient to revive a deprecated API or to skip re-checking an unverified one (worked example, block 3).

## Identity without cookies: the ranked menu

With third-party storage gone or partitioned, buyers and sellers resolve identity from *consented, logged-in, or vendor-graph* sources. The ranking matters because each rung is more durable and more regulated than the last — but priority is only the *tie-breaker among eligible candidates*. Every rung must pass consent, freshness, and browser support first: a stale first-party cookie falls through to a fresh UID2.0, and an unconsented fingerprint never wins over anything (worked example, block 1).

- **First-party context** — own domain, own consent — strongest *when* consented and fresh. Server-side tagging (adtech3) moves syncs behind your domain.
- **UID2.0** — consent-based hashed email (prebid.org). Requires the identity purpose and the `ad_user_data` transmission switch (adtech2).
- **ID5** — vendor identity graph providing consent-based cross-device identifiers as a third-party-cookie alternative.
- **Fingerprinting** — last resort, explicit consent only.

On mobile, Apple's ATT (AppTrackingTransparency) made the IDFA opt-in since iOS 14.5 — its collapse is why aggregated measurement (SKAdNetwork-style) and server-side identity graphs became mainstream. Google's Android Privacy Sandbox is likewise deprecated and scheduled for removal (see status note above); the durable lesson is architectural, not political: **on-device computation and consented identity, not silent cross-site tracking.**

## Misconceptions, named

- **"Strongest available wins."** Correction: strongest *eligible* wins. Consent, freshness (`ageDays <= maxAgeDays`), and browser support gate every rung; a stale first-party cookie falls through.
- **"Consent makes the Sandbox usable."** Correction: consent is necessary, never sufficient. Deprecated APIs stay deprecated with consent; unverified peers stay "re-check" with consent.
- **"CHIPS/FedCM are live Sandbox APIs."** Correction: their status was not individually re-verified in the 2026-12-21 check. Only Topics, Protected Audience, and Attribution Reporting carry the verified deprecated/removed verdict.
- **"Third-party cookies are dead everywhere."** Correction: dead by default in Safari/Firefox, alive-but-gated in Chrome (deprecation abandoned, reported background — see the unverified-flag note above), and regulated in every regime.
- **"Fingerprinting is just another identity source."** Correction: it is last-resort and consent-only; in the ranking it never beats an eligible consented rung, and without consent it is not a fallback at all.

## Decision scenario — work it before the quizzes

Candidates for one visitor: first-party cookie (consented, 45 days old, max 30, browser supports it), UID2.0 (consented, 3 days, max 30, supported), ID5 (not consented, fresh, supported), fingerprint (consented, fresh, supported). Which identity may you use, and why does the strongest rung lose? The ranking exercise uses the same shape with the freshness and consent facts moved between rungs; the status exercise then asks whether consent would make the same decision safe for a Topics integration.

@@quiz
While the deprecated Protected Audience API existed, where did its ad auction execute?
* Inside the user's browser, on-device — bidding logic and interest groups never left the machine
- On Google's ad servers, with anonymized user segments
- On the publisher's ad server, before the page loads
- In a trusted execution environment owned by the buyer
? That's the entire design goal of Protected Audience (ex-FLEDGE): cross-site data stayed on the device. It changed who *computed*, not what data was *processed* — consent still applied. The API is now deprecated/removed (privacysandbox.com is a historical archive, updated 2026-12-17).

@@quiz
A vendor proposes a Topics integration and points at fresh consent from the user. What is the correct response?
* Do not build it — Topics is deprecated/removed, and consent cannot revive a removed API
- Build it — consent covers the privacy concern
- Build it, but only for users who consented to all purposes
- Pause it — Topics is unverified, like CHIPS
? The status verdict is the gate: Topics carries the verified deprecated/removed verdict, distinct from the unverified-peer verdict for CHIPS/FedCM. Consent addresses lawful basis, not whether an API still exists — the "consent covers it" and "all purposes" options treat a liveness question as a consent question, and the pause option merges two different verdicts.

@@quiz
What did the (now deprecated/removed) Attribution Reporting API guarantee about its reports?
* Conversions were reported in aggregate with added noise — no report could identify an individual user's cross-site journey
- Reports identified users but were end-to-end encrypted
- Only first-party conversions were ever reported
- Reports required third-party cookies to attribute correctly
? Aggregation + noise was the privacy mechanism (a differential-privacy flavor). If a report could single out a user, the API would have failed its own design goal — and it still wouldn't have exempted you from consent. Encryption (first option) protects in transit, not identifiability; the first-party-only and cookie-required options misdescribe the mechanism.

@@quiz
Candidates: first-party cookie (consented, 45 days old, max 30), UID2.0 (consented, 3 days, max 30, supported). Which identity may you use?
* UID2.0 — the first-party cookie is stale past its max age, so the next eligible rung wins
- The first-party cookie — it is the strongest rung, freshness is a reporting concern
- Neither — staleness in one rung contaminates the graph
- The first-party cookie, refreshed by the UID2.0 lookup
? Priority is the tie-breaker among *eligible* candidates. The stale cookie fails the freshness gate (`ageDays > maxAgeDays`), so the fresh, consented, supported UID2.0 wins. The strongest-rung option ignores freshness; the contamination option invents a rule; and "refreshed by lookup" confuses using a fresh key with renewing the stale cookie's age.

@@quiz
As of 2025–2026, what is the status of third-party cookies in Chrome?
* Google abandoned deprecation — cookies remain, with user-choice controls; but Safari and Firefox block them by default
- Chrome deprecated them in 2024 and they are gone
- Chrome deprecated them on the original 2024 schedule and every browser followed
- They were banned globally by the DMA
? The deprecation saga ended without deprecation. The practical CMP reality: partitioned/first-party storage in Chrome, blocked-by-default in Safari/Firefox — consent engineering must work in all three worlds. (The timeline itself was not individually re-fetched in the 2026-12-21 check — treat it as reported background, not a verified verdict.)

@@drill
Decide the status verdict for each, from the 2026-12-21 check: Topics, CHIPS, FedCM, and a brand-new API with no status in this lesson. Say what each verdict permits.
= Topics deprecated-removed (do not build); CHIPS unverified-recheck; FedCM unverified-recheck; new API unknown (default-deny, re-check)
= deprecated, unverified, unverified, unknown
? Three verdicts, not one: the deprecated trio is verified history, the peers are orientation-only with status not individually re-verified, and an unknown API is default-deny until checked. Calling CHIPS "deprecated" or "shipping" both overstate the evidence, and treating the new API as available by default inverts the posture.

@@flashcards
A vendor pitches Privacy Sandbox APIs as the live cookie replacement. What is their current status, and how should you teach them? :: DEPRECATED/REMOVED: the former Chrome-led suite (Protected Audience, Attribution Reporting, Topics) for ad measurement without cross-site identifiers, now a historical archive (privacysandbox.com, updated 2026-12-17). Teach it as history — a vendor pitching it as live is selling a dead API.
Bidding worklets and interest groups ran on-device so cross-site data never left the browser. Which deprecated API did that? :: DEPRECATED/REMOVED Protected Audience: historically an on-device retargeting auction API where bidding worklets and interest groups ran in the browser and cross-site data never left. The on-device design is history, not a current integration target.
Conversion measurement reported only in aggregate, with noise, and never at user level. Which deprecated API did that? :: DEPRECATED/REMOVED Attribution Reporting: historically a conversion measurement API reporting only in aggregate, with noise — no user-level cross-site reports. Its privacy design is instructive, but the API is removed.
A site received at most five rotating topics per week inferred on-device, with no identifiers. Which deprecated API did that? :: DEPRECATED/REMOVED Topics: historically on-device interest inference where a site received at most 5 topics per week from recent browsing, rotating weekly, with no identifiers. Do not present Topics as an available signal.
A vendor relies on CHIPS, FedCM or the Storage Access API, but none was individually re-verified in the last check. What do you do before building on them? :: Treat them as unverified peers: none was individually re-verified in the 2026-12-21 G1 check. Re-check vendor and browser documentation before building on any of them — an assumed API status is not a consent architecture.
A new tracking API ships and legal has not assessed it. What posture keeps it behind consent until analysis proves otherwise? :: Default-deny: keep every new tracking API behind consent until a legal analysis proves otherwise. Shipping first and assessing later inverts the burden — unassessed tracking is treated as unconsented tracking.
You need a consent-based identity standard built on hashed email from prebid.org. Which post-cookie identity attempt is that? :: prebid.org's consent-based identity standard built on hashed email — one of the main post-cookie identity attempts. The consent basis is the distinguishing feature: identity built on hashed email without consent repeats the cookie problem.
A vendor offers a consent-based cross-device identity graph as a third-party-cookie alternative. Which standard is that? :: A vendor identity graph providing consent-based cross-device identifiers as a third-party-cookie alternative (the UID2.0/ID5 family). The consent gate is what makes it different from open cookie syncing — without it, it is the same practice under a new name.
Your iOS app cannot read the IDFA without an OS prompt. Which Apple permission gates it, and what did its absence push measurement toward? :: Apple's App Tracking Transparency (ATT): an iOS opt-in permission for the IDFA. Its absence drove measurement toward aggregated, SKAdNetwork-style signals — campaign-level credit without individual identification.
Several identity candidates exist, but only some pass consent, freshness and browser support. What makes a candidate an eligible rung, and what breaks ties? :: Eligibility requires all three: consent AND freshness (ageDays <= maxAgeDays) AND browser support. Priority breaks ties only among eligible rungs — a fresh, supported candidate without consent is not a fallback, it is a violation.

@@exercise Classify an API's architecture and status
Two functions, one verdict discipline. (1) `classifyApi(api)` returning the historical architecture class of a (now deprecated/removed) Privacy Sandbox API: `"topics"` → `"on-device-only"`, `"protected-audience"` → `"on-device-execution"`, `"attribution-reporting"` → `"aggregated-reports"`, any other string → `"unknown"`. (2) `sandboxStatus(api)` returning the 2026-12-21 verdict: the three deprecated names → `"deprecated-removed"`; the unverified peers `"chips"`, `"storage-access"`, `"fedcm"`, `"private-state-tokens"` → `"unverified-recheck"`; anything else → `"unknown"`. Do not merge the two verdicts: unverified is not deprecated, and unknown is not unverified.
@@starter
function classifyApi(api) {
  throw new Error("TODO: implement classifyApi");
}
function sandboxStatus(api) {
  throw new Error("TODO: implement sandboxStatus");
}
@@tests
check(classifyApi("topics"), "on-device-only", "topics run purely on-device");
check(classifyApi("protected-audience"), "on-device-execution", "auction executes on-device");
check(classifyApi("attribution-reporting"), "aggregated-reports", "reports leave in aggregate");
check(classifyApi("chips"), "unknown", "CHIPS is not a deprecated Sandbox API — architecture class unknown, do not guess from its name");
check(classifyApi("some-new-api"), "unknown", "unknown API -> unknown");
check(sandboxStatus("topics"), "deprecated-removed", "verified deprecated verdict for Topics");
check(sandboxStatus("protected-audience"), "deprecated-removed", "verified deprecated verdict for Protected Audience");
check(sandboxStatus("chips"), "unverified-recheck", "CHIPS: status not individually re-verified — unverified is not deprecated");
check(sandboxStatus("fedcm"), "unverified-recheck", "FedCM: unverified peer, re-check vendor docs");
check(sandboxStatus("some-new-api"), "unknown", "no verdict in this lesson -> unknown, default-deny");
@@hint
Tier 1 — concept: architecture class and status verdict answer different questions, and unverified is a distinct verdict from deprecated.
Tier 2 — approach: keep two separate lookups; the status lookup needs three outcomes, not a default of "available".
Tier 3 — code: `const DEPRECATED = new Set(["topics", "protected-audience", "attribution-reporting"]);` then check the peer set before falling through to `"unknown"`.
@@solution
function classifyApi(api) {
  const CLASSES = {
    "topics": "on-device-only",
    "protected-audience": "on-device-execution",
    "attribution-reporting": "aggregated-reports",
  };
  return CLASSES[api] ?? "unknown";
}
function sandboxStatus(api) {
  if (["topics", "protected-audience", "attribution-reporting"].includes(api)) return "deprecated-removed";
  if (["chips", "storage-access", "fedcm", "private-state-tokens"].includes(api)) return "unverified-recheck";
  return "unknown";
}
@@exercise Pick the best eligible identity
Write `chooseIdentity(candidates)` where each candidate is `{ kind, available, consent, browserSupport, ageDays, maxAgeDays }` and `kind` is one of `"first-party-cookie"`, `"uid20"`, `"id5"`, `"fingerprint"`. Priority order: first-party-cookie, then uid20, then id5, then fingerprint. A candidate is eligible only when `available === true`, `consent === true`, `browserSupport === true`, and `ageDays <= maxAgeDays` (exactly at the max age is still eligible). Return the highest-priority eligible kind, or `"none"` when nothing qualifies. Consent, freshness, and support gate **every** rung — there is no consent-free top rung, and a stale strongest rung falls through to the next eligible one.
@@starter
function chooseIdentity(candidates) {
  throw new Error("TODO: implement chooseIdentity");
}
@@tests
check(chooseIdentity([{ kind: "first-party-cookie", available: true, consent: true, browserSupport: true, ageDays: 45, maxAgeDays: 30 }, { kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 }]), "uid20", "stale first-party cookie falls through to the fresh uid20 — priority is among eligible candidates only");
check(chooseIdentity([{ kind: "first-party-cookie", available: true, consent: false, browserSupport: true, ageDays: 3, maxAgeDays: 30 }, { kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 }]), "uid20", "unconsented first-party cookie never wins — consent gates the top rung too");
check(chooseIdentity([{ kind: "first-party-cookie", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 }, { kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 }]), "first-party-cookie", "all eligible: highest priority wins");
check(chooseIdentity([{ kind: "id5", available: true, consent: true, browserSupport: false, ageDays: 3, maxAgeDays: 30 }, { kind: "fingerprint", available: true, consent: true, browserSupport: true, ageDays: 3, maxAgeDays: 30 }]), "fingerprint", "unsupported id5 falls through; consented fingerprint is the last resort");
check(chooseIdentity([{ kind: "fingerprint", available: true, consent: false, browserSupport: true, ageDays: 3, maxAgeDays: 30 }]), "none", "fingerprint without consent is not a fallback");
check(chooseIdentity([{ kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 30, maxAgeDays: 30 }]), "uid20", "boundary: exactly max age is still eligible");
check(chooseIdentity([{ kind: "uid20", available: true, consent: true, browserSupport: true, ageDays: 31, maxAgeDays: 30 }]), "none", "one day past max age is stale");
check(chooseIdentity([]), "none", "no candidates -> none, does not throw");
@@hint
Tier 1 — concept: eligibility is a gate, priority is a tie-breaker — check the gate before you consider the rank.
Tier 2 — approach: walk the kinds in priority order and take the first one that passes every eligibility check.
Tier 3 — code: `if (!c || !c.available || c.consent !== true || !c.browserSupport || c.ageDays > c.maxAgeDays) continue;`
@@solution
function chooseIdentity(candidates) {
  const PRIORITY = ["first-party-cookie", "uid20", "id5", "fingerprint"];
  for (const kind of PRIORITY) {
    const c = candidates.find((x) => x.kind === kind);
    if (!c || !c.available || c.consent !== true || !c.browserSupport) continue;
    if (c.ageDays > c.maxAgeDays) continue;
    return kind;
  }
  return "none";
}
@@exercise Audience eligibility check
Write `audienceEligibility({ browserSupport, consent, dataFreshnessDays, maxAgeDays })` returning `"ineligible"` when the browser lacks support or consent is missing; `"stale"` when the data is older than `maxAgeDays`; `"eligible"` otherwise (freshness exactly equal to `maxAgeDays` still counts as eligible). This is the single-candidate version of the ranking gate above: eligibility first, freshness second.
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
check(audienceEligibility({ browserSupport: false, consent: false, dataFreshnessDays: 99, maxAgeDays: 30 }), "ineligible", "ineligible takes precedence over stale — support/consent are checked before freshness");
@@hint
Tier 1 — concept: support and consent are hard gates; freshness is a second, separate check.
Tier 2 — approach: test support and consent together first, then compare freshness against the cap.
Tier 3 — code: `if (!ctx.browserSupport || !ctx.consent) return "ineligible";` then `if (ctx.dataFreshnessDays > ctx.maxAgeDays) return "stale";`
@@solution
function audienceEligibility(ctx) {
  if (!ctx.browserSupport || !ctx.consent) return "ineligible";
  if (ctx.dataFreshnessDays > ctx.maxAgeDays) return "stale";
  return "eligible";
}

@@text
## Try it, then audit1

There is no lab after this lesson — the next item is **audit1 (Audit Methodology)**, which reuses the eligibility and status verdicts above when you audit an identity vendor's claims. Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and open DevTools → Network. Expected: consent-linked trackers stay BLOCKED until you decide. The sandbox does not model UID2.0, ID5, or Sandbox APIs — the eligibility decisions in this lesson are graded by the exercises above, and audit1 is where you practise applying them to a vendor's evidence pack.

@@text
## Sources & check date

Checked **2026-12-21**. Privacy Sandbox status per privacysandbox.com (historical archive, updated 2026-12-17). The Chrome third-party-cookie deprecation-abandonment timeline was not individually re-fetched in that check — treat it as reported background, not a verified verdict. CHIPS, Storage Access API, FedCM, and Private State Tokens were not individually re-verified; re-check vendor documentation before building on any of them.
