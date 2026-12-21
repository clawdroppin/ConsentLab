@@lesson web3 Tracking Techniques & Fingerprinting
@@concepts fingerprinting, trackers, detection

@@objectives
- Classify tracking techniques by mechanism (cookies, fingerprinting, CNAME cloaking, ETag/cache, server-side identifiers) and name the technique before blocking it.
- Explain why fingerprinting defeats 'block all cookies' and why CNAME cloaking defeats domain blocklists.
- Audit a page like an auditor: use network and storage evidence to spot analytics, marketing, and fingerprint-risk trackers.

@@text
A consent banner that only knows about "cookies" fails against half the tracking ecosystem. To audit or block anything, you must be able to **name the technique**. This lesson is the taxonomy of how visitors are actually identified.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Fingerprinting needs no storage.** The ID is derived from the environment itself — clearing cookies changes nothing:

```javascript
function fingerprint(env) {
  const s = `${env.canvas}|${env.fonts}|${env.screen}|${env.tz}`;
  let h = 0;
  for (const c of s) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  return Math.abs(h).toString(36);
}
console.log("stable ID:", fingerprint({ canvas: "abc", fonts: "arial", screen: "1920x1080", tz: "America/New_York" }));
console.log("same environment -> same ID, every visit, with zero cookies written.");
```

**2. A pixel is just a request.** Blocking a beacon means never issuing it — not deleting a cookie:

```javascript
function wouldFireBeacon(consent) { return consent.marketing !== true; }
console.log("pre-consent, beacon fires?", wouldFireBeacon({}));
console.log("post-consent, beacon fires?", wouldFireBeacon({ marketing: true }));
```

**3. State flushing:** a tracker mirrors an ID across stores; delete one copy and the others resurrect it. Rejection must clear *all* of them:

```javascript
const stores = { cookie: "uid-1", localStorage: "uid-1", indexedDB: "uid-1" };
delete stores.cookie;
console.log("after clearing cookies:", Object.keys(stores).length, "copies still identify the user");
```

**4. The scripted audit one-liner.** In a real browser console this lists every URL the page fetched:

```javascript
// performance.getEntriesByType("resource").map((e) => e.name)
const entries = ["https://analytics.example/lib.js", "https://connect.facebook.net/fbe.js", "/cart.js"];
const thirdParty = entries.filter((u) => !u.startsWith("/") && new URL(u, "https://shopdemo.example").host !== "shopdemo.example");
console.log("third-party requests:", thirdParty.length);
```

**5. CNAME cloaking** defeats domain blocklists — the name looks first-party, the DNS resolves elsewhere:

```javascript
const dns = { "pixels.shopdemo.example": "tracker.network" };
const looksFirstParty = (host) => host.endsWith(".shopdemo.example");
console.log("blocklist sees pixels.shopdemo.example as first-party?", looksFirstParty("pixels.shopdemo.example"));
console.log("...but DNS resolves it to:", dns["pixels.shopdemo.example"]);
```

**6. The golden rule:** block the *script*, not just the cookie. A fingerprinting SDK never writes anything you can clear — but it never runs if its `<script>` never executes:

```javascript
const tags = [{ type: "text/plain", category: "fingerprint" }, { type: "text/javascript", category: "essential" }];
const runs = (t) => t.type === "text/javascript";
console.log("tags that execute:", tags.filter(runs).length, "of", tags.length);
```

## The tracking technique taxonomy

1. **First-party cookies** — set by the site you're on; often functional (cart, session, language). Consent rules still apply under ePrivacy unless *strictly necessary*.
2. **Third-party cookies** — set by embedded domains (analytics, ad exchanges). The classic banner target; increasingly partitioned or blocked by default.
3. **LocalStorage / IndexedDB trackers** — same-origin JS storage; invisible in the Network tab, visible in Application panel. CMPs must clear these on rejection or they silently re-identify users.
4. **Pixels / beacon requests** — a 1×1 GIF or `fetch(..., {keepalive: true})` to a collector. The *request* is the tracker; no storage needed. Blocking = never issuing the request.
5. **Fingerprinting** — deriving a stable ID from the environment itself: canvas rendering hashes, WebGL vendor strings, installed fonts, screen geometry, timezone, language, UA headers, audio context. No storage at all — clearing cookies changes nothing.
6. **ETag / cache probing (cookie syncing via HTTP caches)** — a third-party script sets an HTTP cache entry keyed to a user ID, then "reads" it later to re-identify. Defeated by cache-busting; still seen in the wild.
7. **CNAME cloaking** — a tracker disguises a third-party domain as first-party via DNS CNAME (e.g. `pixels.shopdemo.example → tracker.network`), defeating banner domain blocklists.
8. **Server-side tracking** — the browser never sees the tracker; the *server* forwards events (CAPI-style). Client banners can't block it; only consent-gating the data sent server-side works.
9. **Supercookies / state flushing** — a tracker mirrors an ID across cookie + localStorage + IndexedDB + ETag + URL; deleting one copy, the others "restore" it. This is why rejection must clear *all* stores.

## Why fingerprinting is the hard case for banners

Fingerprinting needs **no storage**, so "block all storage until consent" doesn't stop it. The countermeasures are at a different layer: browser defenses (Firefox RFP randomizes canvas/fonts; Safari blocks canvas reads without permission), CSP, and — for CMPs — simply **not loading the script that computes the hash**. This is why the golden rule of consent engineering is *block the script, not just the cookie*: a fingerprinting SDK never writes anything you can clear, but it never runs if its `<script>` never executes.

## Detecting trackers like an auditor

In DevTools you can classify anything on the page:

- **Network tab** — filter by domain; look for requests to known collector domains, `collect`, `/pixel`, `/g/collect`, `facebook.com/tr`, `analytics` endpoints.
- **Application panel** — cookies (with HttpOnly flags), localStorage/sessionStorage/IndexedDB per origin, Cache storage, service workers.
- **Console** — `document.cookie`, `localStorage.length`, `performance.getEntriesByType("resource")` (lists every URL the page fetched — great for scripted audits).
- **Sources** — GTM containers, tag scripts with `data-category` attributes.

A tracker you can't name can't be consent-gated. Audits start with an inventory: *what runs, what it stores, what it sends, where to.*

@@quiz
A user clears all cookies and localStorage, but the advertiser still recognizes them on the next visit. Which technique explains this?
* Fingerprinting (or server-side/probabilistic ID) — no browser storage was needed
- The cookie was cached in the DNS
- localStorage cannot be cleared
- The banner failed to write a rejection cookie
? Fingerprinting derives identity from the environment (canvas, fonts, screen, timezone) — clearing storage changes nothing.

@@quiz
Why does "block all cookies until consent" fail to stop a fingerprinting SDK?
* Fingerprinting computes an ID in JS without writing any storage — the defense is not executing the script at all
- Cookies are not required for fingerprinting, but blocking cookies stops it anyway
- Fingerprinting only works with third-party cookies
- It fails because HttpOnly cookies are still sent
? The right layer of defense is script blocking (type=text/plain, consent-gated loaders), not storage clearing.

@@quiz
CNAME cloaking defeats a banner's domain blocklist because…
* the tracker's requests appear to come from a first-party-looking domain you didn't blocklist
- CNAME records encrypt the tracker traffic
- CNAME cloaking blocks the banner from rendering
- it forces SameSite=None cookies
? Cloaking maps a first-party-looking name to the tracker's infrastructure via DNS, so domain-based rules see "first party" and allow it.

@@drill
List (comma-separated, in this order) the four DevTools surfaces you check to inventory trackers: the tab that shows every fetched URL, the panel that shows per-origin storage, the API call that lists resource timing entries, and the header that creates cookies.
= network, application, performance.getEntriesByType, set-cookie
= network panel, application panel, performance.getentriesbytype("resource"), set-cookie
? Network tab (requests), Application panel (storage), performance.getEntriesByType("resource") (scripted audit), Set-Cookie (response header).

@@flashcards
fingerprinting :: stable ID derived from environment (canvas, fonts, screen) — no storage needed
pixel / beacon :: a request IS the tracker — blocking means never issuing it
ETag probing :: identity hidden in HTTP cache entries, read back later
CNAME cloaking :: DNS CNAME makes a 3rd-party tracker look first-party
state flushing :: ID mirrored across cookie+storage+IndexedDB; rejection must clear all copies
server-side tracking :: browser never sees the tracker; consent must gate data sent server-side
performance.getEntriesByType("resource") :: scripted inventory of every URL the page fetched
block the script, not the cookie :: the golden rule — unexecuted SDKs can't fingerprint

@@exercise Warm-up: Spot analytics URLs
Write `isAnalyticsUrl(url)` that returns `true` when the URL contains `analytics` or `collect` (case-insensitive), `false` otherwise.
@@starter
function isAnalyticsUrl(url) {
  throw new Error("TODO: implement isAnalyticsUrl");
}
@@tests
check(isAnalyticsUrl("https://www.google-analytics.com/collect?v=2"), true, "analytics + collect");
check(isAnalyticsUrl("https://ANALYTICS.example/beacon"), true, "case-insensitive");
check(isAnalyticsUrl("https://shopdemo.example/cart"), false, "shop URL is not analytics");
@@hint
Lowercase the URL once, then test both substrings with `includes`.
@@solution
function isAnalyticsUrl(url) {
  const u = url.toLowerCase();
  return u.includes("analytics") || u.includes("collect");
}
@@exercise Warm-up: Who owns this storage?
Write `storageRisk(entry)` where entry is `{ hasStorage, firstParty }`. Return `"risky"` when storage exists on a third party (`hasStorage && !firstParty`), otherwise `"ok"`.
@@starter
function storageRisk(entry) {
  throw new Error("TODO: implement storageRisk");
}
@@tests
check(storageRisk({ hasStorage: true, firstParty: false }), "risky", "third-party storage is the risk");
check(storageRisk({ hasStorage: true, firstParty: true }), "ok", "first-party storage is fine");
check(storageRisk({ hasStorage: false, firstParty: false }), "ok", "no storage, no risk");
@@hint
One boolean expression decides it: `entry.hasStorage && !entry.firstParty`.
@@solution
function storageRisk(entry) {
  return entry.hasStorage && !entry.firstParty ? "risky" : "ok";
}
@@exercise Build a tracker classifier
Write `classifyTracker(entry)` where `entry` is `{ url, hasStorage: boolean, firstParty: boolean }` and it returns one of `"essential"`, `"functional"`, `"analytics"`, `"marketing"`, or `"fingerprint-risk"`. Rules: URLs containing `analytics` or `collect` are `"analytics"`; URLs containing `ads`, `doubleclick`, or `facebook` are `"marketing"`; anything with `hasStorage: true` AND `firstParty: false` is `"fingerprint-risk"` UNLESS it was already classified analytics/marketing above; everything else first-party with no storage is `"essential"`, first-party with storage is `"functional"`. Check classification in the priority order given.
@@starter
function classifyTracker(entry) {
  throw new Error("TODO: implement classifyTracker");
}
@@tests
check(classifyTracker({ url: "https://shopdemo.example/api/cart", hasStorage: false, firstParty: true }), "essential", "first-party stateless");
check(classifyTracker({ url: "https://shopdemo.example/locale", hasStorage: true, firstParty: true }), "functional", "first-party storage");
check(classifyTracker({ url: "https://www.google-analytics.com/collect?v=2", hasStorage: false, firstParty: false }), "analytics", "analytics endpoint");
check(classifyTracker({ url: "https://doubleclick.net/id", hasStorage: false, firstParty: false }), "marketing", "ad domain");
check(classifyTracker({ url: "https://fp.example/sync", hasStorage: true, firstParty: false }), "fingerprint-risk", "3rd-party storage");
@@hint
Check the URL patterns first (analytics/marketing), then the storage rules. Lowercase the URL before matching. Remember: pattern rules take priority over the storage heuristic.
@@solution
function classifyTracker(entry) {
  const url = entry.url.toLowerCase();
  if (/analytics|collect/.test(url)) return "analytics";
  if (/ads|doubleclick|facebook/.test(url)) return "marketing";
  if (entry.hasStorage && !entry.firstParty) return "fingerprint-risk";
  return entry.firstParty ? (entry.hasStorage ? "functional" : "essential") : "marketing";
}