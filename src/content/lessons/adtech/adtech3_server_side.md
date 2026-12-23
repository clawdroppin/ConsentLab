@@lesson adtech3_server_side Server-Side Tagging, CAPI & sGTM
@@concepts server-side, capi, sgtm, architecture

@@objectives
- Explain sGTM and Conversions API (CAPI) and enforce consent at the edge, with ad_user_data governing hashed-PII transmission.
- State what server-side tagging does not do: it is not a lawful basis, not a browser-tracking exemption, and does not make a non-cryptographic hash anonymous.
- Dedupe events by id and fail closed on an invalid receipt.

@@text
## Prerequisites

- Required: **adtech2** (per-gate filtering — the edge gate below is the same gates enforced server-side) and **eng3** (Consent Mode `ad_user_data` — the hashed-PII transmission switch).
- Optional: **eng2** (receipts and signature verification — the edge checks a receipt's validity before trusting its categories) and **law2** (ROPA — raw PII in logs is an unregistered purpose).
- The US/EU regime split comes from **law3/law4**; if you have not done them, read the edge gate as "EU = per-category grants decide, US = opt-out regime" and confirm the law later.

## Why it matters

A browser pixel and a server CAPI call both fire for one purchase. The platform counts two conversions, the revenue report is wrong, and the only way to find out is the event id — if both calls carried the same one and your dedupe kept the first. Meanwhile the edge gate, if it forwards on *any* granted category, ships a marketing event for a visitor who granted only analytics: the receipt said no to marketing, the server said "something was granted, forward". Moving tracking server-side gives you one place to enforce consent correctly — and one place to get it wrong for every vendor at once. This lesson makes the edge decide per category, dedupe by id with stated precedence, and fail closed on a receipt whose signature does not verify.

## Worked example: per-category edge decision and dedupe

Run each block, then read the prose — the code is the concept. Note the edge gate returns a decision **per category**, never a single forward/block for the whole request.

**1. The edge gate decides per category, from the receipt — not from the request.**

```javascript
function categoryDecision(requestCategoryGranted, receiptCategoryGranted, validReceipt, region) {
  if (!validReceipt) return "block";                                   // no verified proof — nothing forwards
  if (region === "US") return "forward";                               // opt-out regime (receipt validity still checked first)
  return receiptCategoryGranted === true ? "forward" : "contextual";   // EU: only the receipt's grant counts
}
const receipt = { categories: { analytics: true, marketing: false, userData: false } };
console.log("analytics:", categoryDecision(true, receipt.categories.analytics, true, "EU"));   // forward
console.log("marketing:", categoryDecision(true, receipt.categories.marketing, true, "EU"));   // contextual — the request asked, the receipt denied
console.log("userData:", categoryDecision(true, receipt.categories.userData, true, "EU"));     // contextual — ad_user_data gate
console.log("forged receipt:", categoryDecision(true, true, false, "EU"));                     // block — signature check is first
```

**2. Dedupe by event id — first arrival wins, and the loser is discarded whole.**

```javascript
function dedupe(events) {
  const seen = new Set(); const out = [];
  for (const e of events) {
    if (!seen.has(e.id)) { seen.add(e.id); out.push(e); }
  }
  return out;
}
const browserEvt = { id: "evt_8f2c", source: "browser", payload: { value: 42 } };
const serverEvt  = { id: "evt_8f2c", source: "server",  payload: { value: 42, enriched: true } };
console.log(dedupe([browserEvt, serverEvt]).length, "event kept"); // 1 — the browser copy arrived first
```

**3. First-party endpoints avoid third-party blocking — nothing more.**

```javascript
const browserVsServer = {
  browser: { domain: "metrics.thirdparty.com", firstParty: false, itpExempt: false },
  server: { domain: "metrics.yourdomain.com", firstParty: true, itpExempt: false },
};
console.log(browserVsServer.server.firstParty ? "first-party, but still subject to browser limits and consent law" : "?");
```

First-party does not mean exempt: browser first-party controls (ITP limits, partitioning, user clearing) still apply, and non-essential first-party cookies still need consent under ePrivacy/GDPR. Server-side routing is not a browser-tracking exemption and not a lawful basis.

**4. Hashing is pseudonymization, not anonymization.**

```javascript
// Demo-only, non-cryptographic hash (djb2-style). Weak AND reversible by dictionary attack on low-entropy values like email addresses.
const weakHash = (s) => "h:" + [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) >>> 0, 5381);
const logLine = { user: weakHash("user@example.com"), event: "purchase" };
console.log(JSON.stringify(logLine), "<- still pseudonymous personal data, not anonymous");
```

A hashed email/phone remains pseudonymous personal data unless anonymization is proven — it can be re-linked to a person with a dictionary or the original dataset. It still needs a stated purpose, access controls, a retention limit, and security controls. In production use a keyed hash (e.g. HMAC with a secret held separately from the logs), minimize what is logged, and never treat a hash as anonymous by default.

**5. Strictest-wins regime merge.** Geo-IP says US, account says EU — the stricter regime governs:

```javascript
const STRICTNESS = { US: 1, EU: 2 };
function strictest(...regimes) { return regimes.reduce((a, b) => (STRICTNESS[b] > STRICTNESS[a] ? b : a)); }
console.log(strictest("US", "EU"), strictest("US", "US")); // VPN users get EU treatment
```

## Why move tracking server-side?

- **Consent enforcement moves to where you control it.** A server gate can refuse to forward data without ever touching the browser's trust model; blocked = truly blocked at the network edge.
- **Third-party cookie pressure**: server-side endpoints are first-party (`metrics.yourdomain.com`), so cookies they set are first-party and not subject to third-party-cookie blocking. That is the limit of the benefit: first-party storage is still subject to browser first-party controls (ITP, partitioning, user clearing), and non-essential first-party cookies still need consent. Server-side is a routing/trust decision, not a lawful basis and not a browser-tracking exemption.
- **Latency & reliability**: one origin, CDN-cached, no per-vendor script chains.
- **Ad-blocker resistance**: first-party paths bypass most blocker lists (until they're listed — cat-and-mouse continues).

## The server-side stack

1. **sGTM (server-side Google Tag Manager)**: a GTM container running on a server (Cloud Run, App Engine, or self-hosted). Browser tags fire *into* sGTM as first-party requests; sGTM then fans out to GA4, Google Ads, etc. Consent Mode signals travel with the request and sGTM enforces them server-side.
2. **CAPI (Conversions API)**: Meta/Google/TikTok server-to-server conversion endpoints. The browser sends (or your server sends) **hashed PII** (email, phone) + event data; the platform matches it to accounts server-side. Hashed PII is still pseudonymous personal data — hashing does not make it anonymous, so purpose, access, retention, and security controls still apply, and a keyed hash with the secret held separately is the production default. Consent for this transmission is the `ad_user_data` switch (eng3) — sending hashed email without it is a policy violation, not just a privacy one.
3. **Event transformation**: sGTM can dedupe, enrich (geo-IP → region for your regime logic!), and filter events *before* they reach vendors. This is where "block marketing pixels before consent" becomes a server-side invariant.

## Consent at the edge

The production pattern:
- Browser CMP decides consent → sends a minimal receipt (consentId + category grants) with every tracked request.
- Edge/server verifies the receipt (signature/hash chain, eng2) → decides what to forward, **per category**. An invalid or unverifiable receipt blocks everything, including US traffic: signature validity is checked before any regime rule.
- Geo-IP at the edge assigns the regime (law4) → the server, not the browser, is authoritative about "is this EU traffic."
- Audit log (server-side) records every decision — tamper-evident by construction (the client can't edit it).

## What server-side does not do

- **It is not a lawful basis.** Moving a tracker behind your domain does not create consent, legitimate interests, or any other GDPR/ePrivacy basis. The same consent gate applies — it is just enforced at the edge instead of in the browser.
- **It is not a browser-tracking exemption.** First-party server-side cookies and storage remain subject to browser controls (ITP, partitioning, user clearing) and to ePrivacy consent for non-essential storage. First-party ≠ exempt.
- **Hashing is not anonymization.** Hashed identifiers (including non-cryptographic hashes and plain SHA-256 of low-entropy values like email) are pseudonymous personal data unless anonymization is actually proven. Pseudonymous data still needs a stated purpose, restricted access, a retention limit, and security controls — and it stays in scope for DSARs and erasure. Only truly anonymized data falls outside personal-data law.

## What this changes about the banner

The banner's job *shrinks* to UX: collect choices, emit signals. The *enforcement* lives server-side. Engineers who only build client banners can't debug this layer; engineers who only build server pipelines can't design the consent UX. The capstone project forces you to do both.

## Failure modes

- **Double counting**: browser pixel + server CAPI both firing → dedupe by event ID at sGTM. Precedence is first arrival; the duplicate is discarded whole, even if its payload is richer — enrich before dedupe if richness matters, do not merge after.
- **PII leakage**: logging raw emails in server access logs = a processing purpose you didn't register (ROPA, law2). Hashing at the edge does not fix this by itself — a hash is still pseudonymous personal data. Minimize log fields, use a keyed hash with the secret stored separately, restrict log access, and set a retention limit.
- **Region misclassification**: geo-IP says US, user is on VPN with EU account → strictest-wins (law4) must be implemented at the edge, not just client-side.
- **sGTM container drift**: same as GTM client drift — marketers edit containers; consent rules must be enforced outside the container (your edge gate).

## Misconceptions, named

- **"Any grant forwards everything."** Correction: the receipt's grant is per category. Analytics granted, marketing denied means analytics forwards and marketing goes contextual — a scalar "any granted" gate is the bug the edge-gate exercise removes.
- **"A valid-looking receipt object is a verified receipt."** Correction: the edge checks the signature first. A receipt with the right shape and a forged id blocks everything; validity is a verification result, not a property of the JSON.
- **"First-party server-side cookies escape ITP."** Correction: first-party status avoids third-party blocking only; first-party controls (ITP caps, partitioning, clearing) and ePrivacy consent still apply.
- **"Dedupe keeps the server copy because it is richer."** Correction: first arrival wins and the duplicate is discarded whole. If enrichment matters, enrich before dedupe.
- **"Hashing the email before CAPI removes the consent question."** Correction: `ad_user_data` governs hashed-PII transmission. The hash is pseudonymous data, and the switch is separate from `ad_storage`.

## Decision scenario — work it before the quizzes

Receipt (signature verified): `{ analytics: true, marketing: false, userData: false }`. Request from EU: analytics, marketing, and a CAPI event carrying `user_data` (hashed email). The request asks for all three. What forwards, what goes contextual, and what stays home — and what changes if the same request arrives with `validReceipt: false`? The edge-gate exercise encodes this exact shape with new category combinations; the CAPI exercise then strips `user_data` by the same gate.

@@quiz
An EU request asks for analytics and marketing. The verified receipt grants analytics only. What does the edge do?
* Forward analytics, send marketing contextual (no identifiers) — the receipt's per-category grant decides
- Forward both, because at least one category was granted
- Block both, because marketing was denied
- Forward marketing and send analytics contextual, because the request listed marketing first
? The gate is per category and reads the receipt, not the request. The any-grant option is the scalar bug; the block-both option punishes a granted category for another category's denial; and request order is not a consent rule. Contextual means the marketing event may flow without user identifiers.

@@quiz
A CAPI event carries `user_data` with a hashed email, and the visitor's `ad_user_data` switch is denied while `ad_storage` is granted. What may the server send?
* The event without `user_data` — hashed-PII transmission is governed by `ad_user_data`, not `ad_storage`
- The full event, because `ad_storage` is granted
- The full event, because hashing anonymizes the email
- Nothing at all, because one denied switch blocks every event field
? `ad_user_data` is the distinct switch for user-provided data sent to a platform. The `ad_storage` option substitutes a storage grant for a transmission grant; the anonymization option mistakes a hash for de-identification; and the nothing-at-all option over-strips fields the other switches govern.

@@quiz
A receipt arrives with the right shape — consentId, categories, timestamps — but its signature does not verify. The request is from the US. What does the edge do?
* Block everything — signature validity is checked before any regime rule, including the US opt-out branch
- Forward everything, because the US is an opt-out regime
- Forward only the categories marked granted in the unverified receipt
- Send everything contextual, because the receipt shape is plausible
? A plausible shape is not verification. The US branch assumes a verified receipt; without one there is no proof of the visitor's choices at all, so the gate fails closed. Trusting the unverified categories reintroduces exactly the forgery the signature exists to stop.

@@quiz
A browser pixel and a server CAPI call both report purchase `evt_8f2c`, with different payloads (the server copy is enriched). What does dedupe keep?
* The first arrival, discarded duplicate whole — precedence is first arrival, not richness
- The server copy, because server data is authoritative
- Both, because the payloads differ
- The browser copy only when its payload is newer
? Dedupe is by event id with first-arrival precedence. Merging or preferring the richer copy reintroduces double counting the moment both fire, and payload difference does not make two reports for one purchase.

@@quiz
Why does a first-party sGTM endpoint (`metrics.yourdomain.com`) help with third-party cookie restrictions?
* Its cookies are first-party, so third-party blocking does not apply — but first-party browser limits and consent law still do
- It bypasses ITP and all browser tracking protections entirely
- It bypasses GDPR for first-party data
- It uses HTTP/3, which browsers exempt from cookie rules
? First-party status removes exactly one problem: third-party blocking. ITP caps, partitioning, user clearing, and ePrivacy consent for non-essential storage all remain, and server-side routing creates no lawful basis.

@@drill
Name, in order, the three checks the edge gate must make before forwarding an EU event, and say what happens if the first fails.
= verify receipt signature, then decide per category from the receipt's grants, then apply the regime rule — a failed signature blocks everything
= signature first, per-category grants second, regime third — invalid receipt blocks all
? Signature first, because an unverified receipt's categories are untrusted; per-category grants second, because the receipt — not the request — decides; regime third, because the US opt-out branch presupposes a verified receipt. Listing "region first" or "request categories first" reverses a load-bearing check.

@@flashcards
Browser tags fire into a container on your own server, which fans events out to vendors. What is that server-side GTM setup? :: A server-side GTM container: browser tags fire into your own server, which fans events out to vendors. The architecture changes where tags run, not whether consent gates them — the server becomes the enforcement point.
Conversions move server-to-server with hashed PII instead of relying only on the browser pixel. What is that Meta-style API? :: The Conversions API (CAPI): server-to-server conversion events with hashed PII. Server-to-server removes browser limits, not consent duties — the send still needs the hashed-PII switch and a basis.
A server-side tag arrives before any consent check. Where must consent be verified, and what must be checked first? :: Verify consent server-side, before any vendor forwarding — per category, with the consent signature checked first. A server that trusts a client claim without signature verification forwards unconsented events at scale.
Regime assignment must be authoritative and consistent, not left to a client-side guess. Where does it happen in a server-side setup? :: Authoritative regime assignment happens server-side. The client may guess from IP, but the server decides the regime once and consistently — otherwise two tabs or two events get different legal treatment.
The same conversion fires from the browser and from the server. How do you keep one event, not two? :: Event-ID based dedupe: browser and server both fire, the first arrival wins and the duplicate is discarded whole. Without dedupe, conversions double-count and the measurement the consent was given for is inflated.
You move analytics to metrics.yourdomain.com. Does first-party hosting remove consent and browser limits? :: No. First-party hosting (metrics.yourdomain.com) avoids third-party blocking, but first-party cookies still face consent law and first-party browser limits. The domain change is a technical improvement, not an exemption.
You hash email and phone at the edge before forwarding them. What kind of hash, where does the secret live, and why is the result still personal data? :: A keyed hash (e.g. HMAC) computed at the edge, with the secret held separately from the data. The result is still pseudonymous personal data — reversible with the key — so it needs purpose, access control, retention and security controls, and raw PII must never be logged.
A CAPI send needs to transmit hashed PII, but ad_storage alone does not authorize it. Which Consent Mode switch governs hashed-PII transmission, and how does it differ? :: A distinct Consent Mode switch governing hashed-PII transmission in CAPI, separate from ad_storage. Ad storage allows ad cookies; it does not authorize sending hashed identifiers — the two decisions must stay independent.
Marketers keep editing the GTM container and reintroducing unconsented tags. Where must consent be enforced to survive drift? :: Enforce consent outside the container: a server-side consent check that every forwarding decision passes through. Container-level triggers drift with every edit; a server gate survives marketing self-service because it is not editable from the container.

@@exercise Warm-up: Does any category have a grant?
This helper answers only the narrow question "is at least one value exactly `true`?" — it is **not** a forwarding decision. The edge gate below decides per category; a scalar any-grant check would ship denied categories. Write `anyGranted(categories)` returning `true` when at least one value in the `categories` object is exactly `true` — and `false` for `{}`, all-false objects, and `null` input (never throw).
@@starter
function anyGranted(categories) {
  throw new Error("TODO: implement anyGranted");
}
@@tests
check(anyGranted({ analytics: true, marketing: false }), true, "one grant");
check(anyGranted({ analytics: false, marketing: false }), false, "all false");
check(anyGranted({}), false, "empty object");
check(anyGranted(null), false, "null input fails closed, does not throw");
check(anyGranted({ analytics: "yes" }), false, "truthy string is not a grant — strict true only");
@@hint
Tier 1 — concept: a grant is the exact boolean `true`; truthiness is not consent.
Tier 2 — approach: guard the null case first, then ask whether any value is exactly `true`.
Tier 3 — code: `categories ? Object.values(categories).some((v) => v === true) : false`.
@@solution
function anyGranted(categories) {
  return categories ? Object.values(categories).some((v) => v === true) : false;
}
@@exercise Warm-up: Dedupe by event id
Server-side stacks must dedupe when the browser pixel AND the server CAPI both fire the same event. Write `dedupe(events)` taking an array of `{ id, payload }` and returning a new array keeping only the FIRST occurrence of each `id` (order preserved). Precedence is first arrival: a later duplicate is discarded whole, even if its payload is richer. The input array must not be mutated.
@@starter
function dedupe(events) {
  throw new Error("TODO: implement dedupe");
}
@@tests
const evts = [{ id: "a", payload: 1 }, { id: "a", payload: 2 }, { id: "b", payload: 3 }];
check(dedupe(evts).length, 2, "duplicate removed");
check(dedupe(evts)[0].payload, 1, "first occurrence kept — precedence is first arrival, not payload richness");
check(dedupe([]).length, 0, "empty input");
check(dedupe([{ id: "x" }, { id: "x" }, { id: "x" }]).length, 1, "all duplicates collapse");
check(evts.length, 3, "input not mutated");
@@hint
Tier 1 — concept: dedupe is identity by event id, not similarity by payload.
Tier 2 — approach: remember each id you have already emitted; emit an event only the first time its id appears.
Tier 3 — code: `const seen = new Set();` then `if (!seen.has(e.id)) { seen.add(e.id); out.push(e); }`
@@solution
function dedupe(events) {
  const seen = new Set();
  const out = [];
  for (const e of events) {
    if (!seen.has(e.id)) {
      seen.add(e.id);
      out.push(e);
    }
  }
  return out;
}
@@exercise Write an edge consent gate, per category
Write `edgeGate(request, receipt, validReceipt)` returning an object with one decision per requested category: `{ analytics: 'forward'|'block'|'contextual', marketing: ..., userData: ... }` — include only the categories present in `request.categories`. `request` = `{ region: 'EU'|'US', categories: { analytics?, marketing?, userData? } }` (booleans for what the request wants). `receipt` = `{ categories: { analytics?, marketing?, userData? } }` or `null`. Rules, in order: (1) if `!validReceipt`, every requested category is `'block'` — signature validity is checked before any regime rule, including US. (2) If region is `'US'`, every requested category is `'forward'` (opt-out regime) once validity passes. (3) If region is `'EU'`, a category is `'forward'` only when `receipt.categories[cat] === true`; otherwise `'contextual'` (no identifiers). A `null` receipt with `validReceipt === true` is not an exception: treat its categories as empty (fail closed for EU, never throw). The request's own booleans do not decide EU forwarding — the receipt's do.
@@starter
function edgeGate(request, receipt, validReceipt) {
  throw new Error("TODO: edgeGate");
}
@@tests
check(JSON.stringify(edgeGate({ region: 'EU', categories: { analytics: true, marketing: true } }, { categories: { analytics: true, marketing: false } }, true)), JSON.stringify({ analytics: 'forward', marketing: 'contextual' }), "EU partial grant: analytics forwards, marketing goes contextual — per category, not any-grant");
check(JSON.stringify(edgeGate({ region: 'EU', categories: { analytics: true, marketing: true, userData: true } }, { categories: { analytics: true, marketing: true, userData: false } }, true)), JSON.stringify({ analytics: 'forward', marketing: 'forward', userData: 'contextual' }), "EU userData denied in receipt goes contextual even when analytics and marketing are granted — ad_user_data is its own gate");
check(JSON.stringify(edgeGate({ region: 'EU', categories: { analytics: true, marketing: true } }, { categories: { analytics: false, marketing: false } }, true)), JSON.stringify({ analytics: 'contextual', marketing: 'contextual' }), "EU no grants -> all contextual");
check(JSON.stringify(edgeGate({ region: 'EU', categories: { analytics: true } }, null, true)), JSON.stringify({ analytics: 'contextual' }), "null receipt with validReceipt true fails closed for EU, does not throw on receipt.categories");
check(JSON.stringify(edgeGate({ region: 'US', categories: { marketing: true } }, null, true)), JSON.stringify({ marketing: 'forward' }), "US forwards once validity passes, receipt categories do not gate the opt-out regime");
check(JSON.stringify(edgeGate({ region: 'EU', categories: { analytics: true } }, { categories: { analytics: true } }, false)), JSON.stringify({ analytics: 'block' }), "invalid receipt blocks even a granted category — signature check is first");
check(JSON.stringify(edgeGate({ region: 'US', categories: { marketing: true } }, null, false)), JSON.stringify({ marketing: 'block' }), "invalid receipt blocks even US — validity precedes the regime branch");
@@hint
Tier 1 — concept: signature validity first, regime second, and in the EU the receipt's grants — not the request's wishes — decide each category.
Tier 2 — approach: build the result by walking the requested categories, applying the validity and regime branches in that order, and reading each category from the receipt separately.
Tier 3 — code: `if (!validReceipt) return Object.fromEntries(Object.keys(request.categories).map((k) => [k, 'block']));`
@@solution
function edgeGate(request, receipt, validReceipt) {
  const cats = Object.keys(request.categories || {});
  const out = {};
  if (!validReceipt) {
    for (const k of cats) out[k] = 'block';
    return out;
  }
  if (request.region === 'US') {
    for (const k of cats) out[k] = 'forward';
    return out;
  }
  const granted = receipt?.categories || {};
  for (const k of cats) out[k] = granted[k] === true ? 'forward' : 'contextual';
  return out;
}
@@exercise Strip user_data from a CAPI event by the ad_user_data gate
Write `buildCapiEvent(event, adUserData)` returning a new event object. `event` is CAPI-shaped: `{ event_name: 'Purchase', event_id: 'evt_8f2c', event_time: 1767000000, user_data: { em: '<hashed email>', ph: '<hashed phone>' }, custom_data: { value: 42, currency: 'EUR' } }`. When `adUserData === true`, return a copy with everything intact. When it is not `true`, return a copy with `user_data` removed entirely (not emptied — absent), keeping `event_id`, `event_name`, `event_time`, and `custom_data` so dedupe and measurement still work. Never mutate the input; a denied switch strips the field, it does not blank it.
@@starter
function buildCapiEvent(event, adUserData) {
  throw new Error("TODO: buildCapiEvent");
}
@@tests
const evt = { event_name: "Purchase", event_id: "evt_8f2c", event_time: 1767000000, user_data: { em: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08", ph: "2c26b46b68ffc68ff99b453c53d0c4e53cb28fd9b3683e6eacd786dd84f0a5ec" }, custom_data: { value: 42, currency: "EUR" } };
const kept = buildCapiEvent(evt, true);
check(kept.user_data.em !== undefined, true, "ad_user_data granted: user_data kept intact");
check(kept.event_id, "evt_8f2c", "event_id preserved when granted");
const stripped = buildCapiEvent(evt, false);
check("user_data" in stripped, false, "ad_user_data denied: user_data absent, not emptied — hashed PII stays home");
check(stripped.event_id, "evt_8f2c", "event_id preserved when denied, so dedupe still collapses browser + server copies");
check(stripped.custom_data.value, 42, "custom_data preserved when denied — the gate is about user_data, not the whole event");
check(evt.user_data.em !== undefined, true, "input not mutated");
check(stripped === evt, false, "new object returned");
@@hint
Tier 1 — concept: the gate removes the hashed-PII field, not the event — measurement survives, identification does not.
Tier 2 — approach: copy the event first, then conditionally remove exactly one field from the copy.
Tier 3 — code: `const out = { ...event }; if (adUserData !== true) delete out.user_data; return out;`
@@solution
function buildCapiEvent(event, adUserData) {
  const out = { ...event };
  if (adUserData !== true) delete out.user_data;
  return out;
}

@@text
## Try it, then Lab 10

Next: **Lab 10 — Server-side consent relay** grades `serverRoute` per vendor and per Consent Mode signal (security, analytics, marketing, first-party measurement) — the same lesson that a scalar gate teaches the wrong rule, now graded server-side. Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and open DevTools → Network. Expected: consent-linked trackers stay BLOCKED until you decide. Toggle the region to **US** and the same trackers fire under the opt-out model. The sandbox models the region gate, not sGTM/CAPI payloads — Lab 10 is where payload-level relay decisions are graded.

@@text
## Sources & check date

Checked **2026-12-21**. sGTM and Conversions API behaviour per current Google/Meta/TikTok documentation as cited in the lesson. Server-side endpoints, hashing guidance, and ad_user_data policy change with platform releases — re-check current platform documentation before relying on a detail.
