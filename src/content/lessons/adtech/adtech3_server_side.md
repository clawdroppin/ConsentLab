@@lesson adtech3_server_side Server-Side Tagging, CAPI & sGTM
@@concepts server-side, capi, sgtm, architecture

@@objectives
- Explain sGTM and Conversions API (CAPI) and enforce consent at the edge, with ad_user_data governing hashed-PII transmission.
- State what server-side tagging does not do: it is not a lawful basis, not a browser-tracking exemption, and does not make a non-cryptographic hash anonymous.
- Dedupe events by id and fail closed on an invalid receipt.

@@text
The biggest architectural shift in adtech of the last decade: moving tracking from the browser to **your server**. Understanding server-side tagging is what separates a banner configurator from a platform engineer.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The edge gate predicate.** Forward only on an explicit grant — fail closed on null:

```javascript
function anyGranted(categories) {
  if (!categories) return false;
  return Object.values(categories).some((v) => v === true);
}
console.log(anyGranted({ analytics: true }), anyGranted({ analytics: false }), anyGranted(null));
```

**2. The edge gate decision.** Verify the receipt, then decide — the browser never gets a vote:

```javascript
const anyGranted = (categories) => !!categories && Object.values(categories).some((v) => v === true);
function edgeGate(receipt, validReceipts) {
  if (!receipt || !validReceipts.has(receipt.consentId)) return "DROP";
  return anyGranted(receipt.categories) ? "FORWARD" : "DROP";
}
const valid = new Set(["c-1"]);
console.log(edgeGate({ consentId: "c-1", categories: { analytics: true } }, valid));
console.log(edgeGate({ consentId: "c-1", categories: { analytics: false } }, valid));
console.log(edgeGate({ consentId: "forged", categories: { analytics: true } }, valid));
```

**3. First-party endpoints avoid third-party blocking — nothing more.** Compare the cookie domains the browser sees:

```javascript
const browserVsServer = {
  browser: { domain: "metrics.thirdparty.com", firstParty: false, itpExempt: false },
  server: { domain: "metrics.yourdomain.com", firstParty: true, itpExempt: false },
};
console.log(browserVsServer.server.firstParty ? "first-party, but still subject to browser limits and consent law" : "?");
```

First-party does not mean exempt: browser first-party controls (ITP limits, partitioning, user clearing) still apply, and non-essential first-party cookies still need consent under ePrivacy/GDPR. Server-side routing is not a browser-tracking exemption and not a lawful basis.

**4. Dedupe by event ID.** Browser pixel + server CAPI both fire → one logical event:

```javascript
const seen = new Set();
function ingest(eventId, source) {
  if (seen.has(eventId)) return "deduped";
  seen.add(eventId); return `accepted from ${source}`;
}
console.log(ingest("evt-1", "browser"), "|", ingest("evt-1", "server"));
```

**5. Hashing is pseudonymization, not anonymization.** Raw PII in access logs is an unregistered processing purpose — but a hash is not a safe harbour either:

```javascript
// Demo-only, non-cryptographic hash (djb2-style). Weak AND reversible by dictionary attack on low-entropy values like email addresses.
const weakHash = (s) => "h:" + [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) >>> 0, 5381);
const logLine = { user: weakHash("user@example.com"), event: "purchase" };
console.log(JSON.stringify(logLine), "<- still pseudonymous personal data, not anonymous");
```

A hashed email/phone remains pseudonymous personal data unless anonymization is proven — it can be re-linked to a person with a dictionary or the original dataset. It still needs a stated purpose, access controls, a retention limit, and security controls. In production use a keyed hash (e.g. HMAC with a secret held separately from the logs), minimize what is logged, and never treat a hash as anonymous by default.

**6. Strictest-wins regime merge.** Geo-IP says US, account says EU — the stricter regime governs:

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
- Browser CMP decides consent → sends a minimal receipt (consentId + category hashes) with every tracked request.
- Edge/server verifies the receipt (signature/hash chain, eng2) → decides what to forward.
- Geo-IP at the edge assigns the regime (law4) → the server, not the browser, is authoritative about "is this EU traffic."
- Audit log (server-side) records every decision — tamper-evident by construction (the client can't edit it).

## What server-side does not do

- **It is not a lawful basis.** Moving a tracker behind your domain does not create consent, legitimate interests, or any other GDPR/ePrivacy basis. The same consent gate applies — it is just enforced at the edge instead of in the browser.
- **It is not a browser-tracking exemption.** First-party server-side cookies and storage remain subject to browser controls (ITP, partitioning, user clearing) and to ePrivacy consent for non-essential storage. First-party ≠ exempt.
- **Hashing is not anonymization.** Hashed identifiers (including non-cryptographic hashes and plain SHA-256 of low-entropy values like email) are pseudonymous personal data unless anonymization is actually proven. Pseudonymous data still needs a stated purpose, restricted access, a retention limit, and security controls — and it stays in scope for DSARs and erasure. Only truly anonymized data falls outside personal-data law.

## What this changes about the banner

The banner's job *shrinks* to UX: collect choices, emit signals. The *enforcement* lives server-side. Engineers who only build client banners can't debug this layer; engineers who only build server pipelines can't design the consent UX. The capstone project forces you to do both.

## Failure modes

- **Double counting**: browser pixel + server CAPI both firing → dedupe by event ID at sGTM.
- **PII leakage**: logging raw emails in server access logs = a processing purpose you didn't register (ROPA, law2). Hashing at the edge does not fix this by itself — a hash is still pseudonymous personal data. Minimize log fields, use a keyed hash with the secret stored separately, restrict log access, and set a retention limit.
- **Region misclassification**: geo-IP says US, user is on VPN with EU account → strictest-wins (law4) must be implemented at the edge, not just client-side.
- **sGTM container drift**: same as GTM client drift — marketers edit containers; consent rules must be enforced outside the container (your edge gate).

@@quiz
What is the main consent-enforcement advantage of server-side tagging?
* Enforcement moves to infrastructure you control — blocking happens at the edge, independently of browser trust models
- It is faster for users
- It avoids all privacy laws
- It removes the need for a banner
? Server-side gates enforce invariants the browser can't guarantee (edited GTM containers, blocked scripts, VPN users).

@@quiz
CAPI sends hashed email server-to-server. Which consent switch governs that transmission?
* ad_user_data (Consent Mode v2) — user-provided data sent to the platform for ads
- analytics_storage
- ad_storage
- GPC only
? ad_user_data controls sending user-provided data (hashed PII) to Google for ads; sending it without consent is a policy violation.

@@quiz
Why do server-side first-party endpoints help with third-party cookie restrictions?
* Cookies set by your own domain are first-party and not subject to third-party blocking — but still subject to first-party browser limits and consent law
- They bypass browser tracking protections and ITP entirely
- They bypass GDPR
- They use HTTP/3
? First-party status avoids third-party blocking only. Browser first-party controls and ePrivacy consent for non-essential storage still apply, and server-side is not a lawful basis.

@@drill
Name the two main pieces of a server-side tracking stack described here (the server tag manager and the server-to-server conversion endpoint style).
= sGTM, CAPI
= server-side GTM, Conversions API
? sGTM (server-side Google Tag Manager) and CAPI (Conversions API) are the two pillars.

@@flashcards
sGTM :: server-side GTM container — browser tags fire into it, it fans out to vendors
CAPI :: Conversions API — server-to-server conversion events with hashed PII
Edge gate :: server-side consent verification before any vendor forwarding
Geo-IP at edge :: authoritative regime assignment (law4) happens server-side
Dedupe :: event-ID based dedupe when browser + server both fire
First-party endpoint :: metrics.yourdomain.com — first-party (not third-party-blocked), but still subject to first-party browser limits and consent law; not an exemption
PII hashing :: keyed hash (e.g. HMAC, secret held separately) of email/phone at the edge — pseudonymous personal data, not anonymous; needs purpose, access, retention, and security controls; never log raw PII
Container drift :: marketers edit containers — enforce consent outside them

@@exercise Warm-up: Does any category have a grant?
The EU branch of the edge gate forwards only when at least one category is explicitly granted. Write `anyGranted(categories)` that returns `true` when at least one value in the `categories` object is exactly `true` — and `false` for `{}`, all-false objects, and `null` input (never throw).
@@starter
function anyGranted(categories) {
  throw new Error("TODO: implement anyGranted");
}
@@tests
check(anyGranted({ analytics: true, marketing: false }), true, "one grant");
check(anyGranted({ analytics: false, marketing: false }), false, "all false");
check(anyGranted({}), false, "empty object");
check(anyGranted(null), false, "null input");
check(anyGranted({ analytics: "yes" }), false, "truthy string is not a grant");
@@hint
`categories ? Object.values(categories).some((v) => v === true) : false`. The capstone uses this exact predicate for the EU branch.
@@solution
function anyGranted(categories) {
  return categories ? Object.values(categories).some((v) => v === true) : false;
}
@@exercise Warm-up: Dedupe by event id
Server-side stacks must dedupe when the browser pixel AND the server CAPI both fire the same event. Write `dedupe(events)` that takes an array of `{ id, payload }` and returns a new array keeping only the FIRST occurrence of each `id` (order preserved).
@@starter
function dedupe(events) {
  throw new Error("TODO: implement dedupe");
}
@@tests
const evts = [{ id: "a", payload: 1 }, { id: "a", payload: 2 }, { id: "b", payload: 3 }];
check(dedupe(evts).length, 2, "duplicate removed");
check(dedupe(evts)[0].payload, 1, "first occurrence kept");
check(dedupe([]).length, 0, "empty input");
check(dedupe([{ id: "x" }, { id: "x" }, { id: "x" }]).length, 1, "all duplicates collapse");
check(evts.length, 3, "input not mutated");
@@hint
Keep a `Set` of seen ids; push an event only when its id is new, then add it to the set.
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
@@exercise Write an edge consent gate
Write `edgeGate(request, receipt, validReceipt)` returning `'forward'`, `'block'`, or `'contextual'`. `request` = `{ region: 'EU'|'US', categories: { analytics: boolean, marketing: boolean } }`. Rules: if `!validReceipt` → `'block'` (no proof of consent → nothing forwards). If region is `'EU'`: forward only categories explicitly granted in the receipt (`receipt.categories[cat] === true`); if none granted → `'contextual'` (allowed: no-identifier contextual bidding). If region is `'US'`: forward everything (`'forward'`) — opt-out regime. The receipt's own category grants decide EU forwarding; a request with marketing:true but receipt marketing:false must NOT forward marketing.
@@starter
function edgeGate(request, receipt, validReceipt) {
  throw new Error("TODO: edgeGate");
}
@@tests
check(edgeGate({ region: 'EU', categories: { analytics: true, marketing: false } }, { categories: { analytics: false, marketing: false } }, true), 'contextual', "EU no grants -> contextual");
check(edgeGate({ region: 'EU', categories: { analytics: true, marketing: true } }, { categories: { analytics: true, marketing: true } }, true), 'forward', "EU granted -> forward");
check(edgeGate({ region: 'EU', categories: { analytics: true } }, { categories: { analytics: false } }, true), 'contextual', "EU denied -> contextual");
check(edgeGate({ region: 'US', categories: { marketing: true } }, null, true), 'forward', "US forwards");
check(edgeGate({ region: 'EU', categories: {} }, { categories: {} }, false), 'block', "invalid receipt blocks");
check(edgeGate({ region: 'US', categories: {} }, null, false), 'block', "invalid receipt blocks even US");
@@hint
Check validReceipt first. EU: any granted category → forward, else contextual. US: forward.
@@solution
function edgeGate(request, receipt, validReceipt) {
  if (!validReceipt) return 'block';
  if (request.region === 'US') return 'forward';
  const granted = Object.values(receipt.categories || {}).some((v) => v === true);
  return granted ? 'forward' : 'contextual';
}

@@text
## Sources & check date

Checked **2026-12-21**. sGTM and Conversions API behaviour per current Google/Meta/TikTok documentation as cited in the lesson. Server-side endpoints, hashing guidance, and ad_user_data policy change with platform releases — re-check current platform documentation before relying on a detail.
