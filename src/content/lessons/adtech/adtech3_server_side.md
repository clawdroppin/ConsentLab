@@lesson adtech3_server_side Server-Side Tagging, CAPI & sGTM
@@concepts server-side, capi, sgtm, architecture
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

**3. First-party endpoints give durable identity.** Compare the cookie domains the browser sees:

```javascript
const browserVsServer = {
  browser: { domain: "metrics.thirdparty.com", firstParty: false, survivesITP: false },
  server: { domain: "metrics.yourdomain.com", firstParty: true, survivesITP: true },
};
console.log(browserVsServer.server.firstParty ? "first-party cookies survive" : "?");
```

**4. Dedupe by event ID.** Browser pixel + server CAPI both fire → one logical event:

```javascript
const seen = new Set();
function ingest(eventId, source) {
  if (seen.has(eventId)) return "deduped";
  seen.add(eventId); return `accepted from ${source}`;
}
console.log(ingest("evt-1", "browser"), "|", ingest("evt-1", "server"));
```

**5. Hash at the edge, log hashes.** Raw PII in access logs is an unregistered processing purpose:

```javascript
const hash = (s) => "h:" + [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) >>> 0, 5381);
const logLine = { user: hash("user@example.com"), event: "purchase" };
console.log(JSON.stringify(logLine), "<- safe to log");
```

**6. Strictest-wins regime merge.** Geo-IP says US, account says EU — the stricter regime governs:

```javascript
const STRICTNESS = { US: 1, EU: 2 };
function strictest(...regimes) { return regimes.reduce((a, b) => (STRICTNESS[b] > STRICTNESS[a] ? b : a)); }
console.log(strictest("US", "EU"), strictest("US", "US")); // VPN users get EU treatment
```

## Why move tracking server-side?

- **Consent enforcement moves to where you control it.** A server gate can refuse to forward data without ever touching the browser's trust model; blocked = truly blocked at the network edge.
- **Third-party cookie pressure**: server-side endpoints are first-party (`metrics.yourdomain.com`), so cookies they set are first-party — durable identity without browser restrictions.
- **Latency & reliability**: one origin, CDN-cached, no per-vendor script chains.
- **Ad-blocker resistance**: first-party paths bypass most blocker lists (until they're listed — cat-and-mouse continues).

## The server-side stack

1. **sGTM (server-side Google Tag Manager)**: a GTM container running on a server (Cloud Run, App Engine, or self-hosted). Browser tags fire *into* sGTM as first-party requests; sGTM then fans out to GA4, Google Ads, etc. Consent Mode signals travel with the request and sGTM enforces them server-side.
2. **CAPI (Conversions API)**: Meta/Google/TikTok server-to-server conversion endpoints. The browser sends (or your server sends) **hashed PII** (email, phone) + event data; the platform matches it to accounts server-side. Consent for this transmission is the `ad_user_data` switch (eng3) — sending hashed email without it is a policy violation, not just a privacy one.
3. **Event transformation**: sGTM can dedupe, enrich (geo-IP → region for your regime logic!), and filter events *before* they reach vendors. This is where "block marketing pixels before consent" becomes a server-side invariant.

## Consent at the edge

The production pattern:
- Browser CMP decides consent → sends a minimal receipt (consentId + category hashes) with every tracked request.
- Edge/server verifies the receipt (signature/hash chain, eng2) → decides what to forward.
- Geo-IP at the edge assigns the regime (law4) → the server, not the browser, is authoritative about "is this EU traffic."
- Audit log (server-side) records every decision — tamper-evident by construction (the client can't edit it).

## What this changes about the banner

The banner's job *shrinks* to UX: collect choices, emit signals. The *enforcement* lives server-side. Engineers who only build client banners can't debug this layer; engineers who only build server pipelines can't design the consent UX. The capstone project forces you to do both.

## Failure modes

- **Double counting**: browser pixel + server CAPI both firing → dedupe by event ID at sGTM.
- **PII leakage**: logging raw emails in server access logs = a processing purpose you didn't register (ROPA, law2). Hash at the edge, log hashes.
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
* Cookies set by your own domain are first-party and not subject to third-party blocking
- They encrypt cookies
- They bypass GDPR
- They use HTTP/3
? First-party cookies survive third-party cookie phaseouts; that's the durable-identity argument for sGTM.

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
First-party endpoint :: metrics.yourdomain.com — durable identity, blocker-resistant
PII hashing :: SHA-256 email/phone at the edge — log hashes, never raw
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