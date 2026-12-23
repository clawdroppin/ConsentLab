@@lesson web3 Tracking Techniques & Fingerprinting
@@concepts fingerprinting, trackers, detection

@@objectives
- Classify tracking techniques by mechanism (cookies, fingerprinting, CNAME cloaking, ETag/cache, server-side identifiers) and name the technique before blocking it.
- Explain why fingerprinting defeats 'block all cookies' and why CNAME cloaking defeats domain blocklists.
- Audit a page like an auditor: use network and storage evidence to spot analytics, marketing, and fingerprint-risk trackers.

@@text
A consent banner that only knows about "cookies" fails against half the tracking ecosystem. To audit or block anything, you must be able to **name the technique**. This lesson is the taxonomy of how visitors are actually identified.

## Prerequisites
- Required: **web1 — Cookie Anatomy** and **web2 — Storage APIs Beyond Cookies** (cookies, localStorage/IndexedDB, partitioning).
- Optional: DevTools Network and Application panels, for the audit section below.

## Why it matters
A banner that blocks cookies but loads a fingerprinting script still identifies the visitor: the script reads canvas, fonts and screen geometry and hashes them into an ID without writing any storage. In DevTools you will see the script request and the outbound beacon, but the Application panel shows no new cookie to delete. Blocking at the wrong layer — clearing storage after the fact — is the failure this lesson prevents.

**Common misconception — "Clearing cookies (or storage) stops tracking."** It does not. Fingerprinting needs no storage at all, and state-flushing trackers mirror an ID across cookie + localStorage + IndexedDB, so deleting one copy lets the others resurrect it. The defense is at a different layer: do not execute the identifying script, and clear *all* stores on rejection.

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
? Fingerprinting derives identity from the environment (canvas, fonts, screen, timezone), so clearing storage changes nothing. "The cookie was cached in the DNS" invents a DNS cache for cookie values. "localStorage cannot be cleared" is false — it can be, and in this scenario it was. "The banner failed to write a rejection cookie" assumes a cookie is what stops the tracker; a fingerprinting script never needed one.

@@quiz
Why does "block all cookies until consent" fail to stop a fingerprinting SDK?
* Fingerprinting computes an ID in JS without writing any storage — the defense is not executing the script at all
- Cookies are not required for fingerprinting, but blocking cookies stops it anyway
- Fingerprinting only works with third-party cookies
- It fails because HttpOnly cookies are still sent
? Fingerprinting computes an ID in JS from environment signals without writing storage, so a storage-level block never touches it — the script itself must not execute. "Blocking cookies stops it anyway" contradicts the no-storage mechanism. "Only works with third-party cookies" mistakes fingerprinting for cookie syncing. "HttpOnly cookies are still sent" is a cookie-visibility fact with no bearing on a script that reads signals in memory.

@@quiz
Scenario: your audit inventory shows a request to `pixels.shopdemo.example` — a host under your own domain that your blocklist therefore allows. DNS resolution shows it is a CNAME for `tracker.network`, and the request carries a user ID. What is the correct classification and action?
* Treat it as a third-party tracker: the first-party-looking host is a DNS alias, so block the script/request and resolve hosts, not just string-match them
- Allow it: a subdomain of your own domain is first-party by definition
- Block the whole banner: cloaking prevents the banner from rendering
- Require `SameSite=None` cookies: cloaking forces cross-site cookies, so fix the cookie attributes
? The host *string* looks first-party, but DNS decides where the request actually goes — string-matching the host is exactly the defeat. "Encrypt" would be a TLS fact, not a CNAME fact; cloaking does not block banner rendering; and `SameSite` governs cookie sending, not DNS aliasing.

@@drill
List (comma-separated, in this order) the four DevTools surfaces you check to inventory trackers: the tab that shows every fetched URL, the panel that shows per-origin storage, the API call that lists resource timing entries, and the header that creates cookies.
= network, application, performance.getEntriesByType, set-cookie
= network panel, application panel, performance.getentriesbytype("resource"), set-cookie
? The four surfaces are complementary: Network shows requests, Application shows per-origin storage, `performance.getEntriesByType("resource")` gives a scripted URL inventory, and `Set-Cookie` is the header that creates cookies. Listing only the Network tab and Application panel misses the scripted inventory and the header that creates the state; reciting them in a different order without the API call is incomplete.

@@flashcards
A shop denies all cookies in the EU, yet a script rebuilds the same device ID from canvas, fonts and screen size on every visit. Has consent saved you? :: Yes, this is fingerprinting: a stable ID derived from environment signals needs no storage, so 'no cookie set' is not a defence. Consent must gate the script's execution itself, not just storage — an unexecuted SDK cannot fingerprint.
A 1x1 transparent image is the only thing a marketing tag does. A teammate proposes blocking it in the browser after page load. What is the real control? :: The request IS the tracker, so there is nothing to block after the fact. The control is never issuing the request before consent: render the tag inert (or server-side DROP it) until the relevant category is granted.
An auditor finds identity restored from HTTP cache entries after cookies were cleared, with no cookie ever set. What persistence technique should you suspect, and what follows? :: Cache-based storage: identity is hidden in HTTP cache entries and read back later. Clearing cookies alone does not end tracking, so the decision must gate the script that writes and reads the cache, and rejection must purge that state too.
Requests go to track.yourshop.com, which looks first-party, but DNS resolves it to an ad vendor. The team claims their domain, so it is exempt. Decide. :: Not exempt. This is CNAME cloaking: a DNS CNAME makes a third-party tracker look first-party. Prove it by resolving the subdomain's CNAME chain to the vendor's infrastructure, and gate it as third-party — the domain name you own does not change who receives the data.
After rejection, the same ID reappears from IndexedDB even though cookies and localStorage were cleared. What persistence pattern is at work, and what must rejection do? :: The ID is mirrored across cookie, storage and IndexedDB. A partial wipe leaves a live copy that resurrects tracking, so rejection must clear every copy the stack uses — enumerate all stores before you claim a wipe.
Visitors never see a tracker request in DevTools, yet a vendor receives profiles because your server forwards the data onward. Where does the consent gate belong? :: Server-side tracking: the browser never sees the tracker, but the data still leaves for a third party. Gate the server-side send on the same consent decision as any client tag — moving the request off the page does not move it outside consent law.
You need to prove, from the page itself, every URL fetched during a pre-consent session — not a screenshot. Which browser evidence do you script? :: Use the Performance API to inventory every URL the page fetched, then compare that list against the consent state at fetch time. A scripted resource list is replayable evidence; a screenshot is not.
A teammate deletes cookies after a fingerprinting script has run and calls the visit 'anonymous'. Why is that wrong? :: Deletion after execution is too late: the fingerprint was already computed and, in many designs, already sent. The golden rule is prevention — unexecuted SDKs cannot fingerprint — so block execution before consent rather than cleaning up after it.

@@text
## Worked example — spot the analytics call in a list of URLs
Trace this before coding; the first exercise turns it into a reusable predicate for a URL you have not seen.

```javascript
const urls = [
  "https://www.google-analytics.com/collect?v=2",
  "https://shopdemo.example/cart",
  "https://ANALYTICS.example/beacon",
];
for (const url of urls) {
  const u = url.toLowerCase(); // case first: "ANALYTICS" must match "analytics"
  console.log(url, "->", u.includes("analytics") || u.includes("collect"));
}
```

Reasoning trace: normalize case once, then ask whether *either* marker appears anywhere in the URL. The first exercise changes the load-bearing fact — you get one unseen URL at a time and must return a boolean, not print a list.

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
Tier 1 — concept: marker matching must not depend on how the URL happened to be cased.
Tier 2 — approach: normalize once, then test whether either of the two markers appears anywhere in the string.
Tier 3 — code: `const u = url.toLowerCase(); return u.includes("analytics") || u.includes("collect");`.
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
Tier 1 — concept: risk here is the combination of storage and third-party status, not either fact alone.
Tier 2 — approach: require both conditions to hold before calling it risky; any other combination is fine.
Tier 3 — code: `entry.hasStorage && !entry.firstParty ? "risky" : "ok"`.
@@solution
function storageRisk(entry) {
  return entry.hasStorage && !entry.firstParty ? "risky" : "ok";
}
@@exercise Build a tracker classifier
Debug this classifier: checking storage before URL patterns passes the simple cases but labels an analytics endpoint that happens to store data as `"fingerprint-risk"`, and case-sensitive matching misses `ADS.example`. Write `classifyTracker(entry)` where `entry` is `{ url, hasStorage: boolean, firstParty: boolean }` and it returns one of `"essential"`, `"functional"`, `"analytics"`, `"marketing"`, or `"fingerprint-risk"`. Rules: URLs containing `analytics` or `collect` are `"analytics"`; URLs containing `ads`, `doubleclick`, or `facebook` are `"marketing"`; anything with `hasStorage: true` AND `firstParty: false` is `"fingerprint-risk"` UNLESS already classified analytics/marketing above; everything else first-party with no storage is `"essential"`, first-party with storage is `"functional"`. Check classification in the priority order given, case-insensitively.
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
check(classifyTracker({ url: "https://WWW.GOOGLE-ANALYTICS.COM/COLLECT?v=2", hasStorage: true, firstParty: false }), "analytics", "uppercase analytics URL wins over storage heuristic (priority + case)");
check(classifyTracker({ url: "https://ADS.example/banner", hasStorage: true, firstParty: false }), "marketing", "pattern priority: ad URL is marketing, not fingerprint-risk");
check(classifyTracker({ url: "https://shopdemo.example/cart", hasStorage: true, firstParty: true }), "functional", "first-party storage stays functional, not fingerprint-risk");
@@hint
Tier 1 — concept: URL identity outranks the storage heuristic — a known analytics/ad endpoint is classified by what it is, not by whether it stores.
Tier 2 — approach: normalize the URL, test the analytics and marketing patterns in order, then apply the third-party-storage rule, then the first-party storage split.
Tier 3 — code: `const url = entry.url.toLowerCase();` then pattern tests (`/analytics|collect/`, then `/ads|doubleclick|facebook/`) before `entry.hasStorage && !entry.firstParty`, finishing with `entry.firstParty ? (entry.hasStorage ? "functional" : "essential") : "marketing"`.
@@solution
function classifyTracker(entry) {
  const url = entry.url.toLowerCase();
  if (/analytics|collect/.test(url)) return "analytics";
  if (/ads|doubleclick|facebook/.test(url)) return "marketing";
  if (entry.hasStorage && !entry.firstParty) return "fingerprint-risk";
  return entry.firstParty ? (entry.hasStorage ? "functional" : "essential") : "marketing";
}

@@text
## Try it, then Lab 1
Next: **web4 — How Requests Fire & What Leaks** (the pipeline underneath every tracker request). After web5, **Lab 1 — Cookie Taxonomy & Auditing** asks you to name techniques from evidence, exactly as this lesson's classifier does.

Sandbox check (exploratory, not credited): set the region to EU, leave consent unset, and watch the Network tab. Expected: no fingerprinting/analytics script executes and no beacon fires before a decision. If a script runs but merely writes no cookie, you have seen the misconception in this lesson — the request itself was the tracker.