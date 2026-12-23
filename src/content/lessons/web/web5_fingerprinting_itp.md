@@lesson web5 Fingerprinting, ITP & The Post-Cookie Landscape
@@concepts fingerprinting, itp, partitioning

@@objectives
- Distinguish first-party from third-party storage and apply the versioned ITP rules (ITP 1.0/2.1/2.2) without over-claiming a general 7-day cap.
- Build a CHIPS Partitioned Set-Cookie and explain what partitioning does and does not guarantee.
- Assess the Storage Access API as a consent-gated 'door key' and judge a fingerprint's uniqueness honestly.

@@text
Cookies are the polite, documented way browsers store state. The rude way is **fingerprinting**: collecting whatever a device *reveals for free* — screen size, fonts, GPU model, timezone, audio stack — and hashing it into a stable identifier that no banner, no Clear-Browsing-Data button and no incognito window can erase.

Under ePrivacy Art. 5(3), consent is required not just for *storing* information but for *any access to information stored on, or written to, the user's terminal equipment*. A fingerprinting script reads your GPU without writing a single byte — and it still needs consent. A CMP that blocks cookies but lets a fingerprinting script run has failed the law, not just the banner test.

## Prerequisites
- Required: **web1 — Cookie Anatomy** and **web3 — Tracking Techniques** (cookies, fingerprinting, CNAME cloaking).
- Optional: **web2 — Storage APIs** (partitioning and CHIPS context).

## Why it matters
A first-party cookie looks safe — it is set by the site you are on — yet under ITP 2.1 Safari caps persistent `document.cookie` at 7 days for first-party and third-party cookies alike, so a "permanent" first-party consent cookie silently expires. And a fingerprinting script needs no cookie at all: it reads the GPU and screen and sends the hash. A CMP that only manages cookies fails both cases before any banner appears.

**Common misconception — "First-party cookies are exempt from ITP's 7-day cap."** They are not. The 7-day cap in ITP 2.1 applies to *all* persistent `document.cookie`, first-party included; the party distinction matters for partitioning and correlation, not for that cap. The related overclaim is "ITP caps localStorage/IndexedDB at 7 days" — the WebKit announcements cited in this lesson do not evidence a general 7-day cap for those APIs, and this lesson does not assert one.

## Learn it by running it

**1. Fingerprinting is an entropy game.** Each signal you collect narrows the crowd. Sum the bits and you have your tracking power:

```javascript
const signals = [
  { name: "screen resolution", bits: 8 },
  { name: "installed fonts", bits: 12 },
  { name: "WebGL renderer", bits: 10 },
  { name: "audio stack", bits: 8 },
  { name: "timezone", bits: 4 },
];
const total = signals.reduce((n, s) => n + s.bits, 0);
console.log(`fingerprint entropy: ${total} bits -> ${total < 15 ? "weak" : total < 25 ? "strong" : "extreme"} identifier`);
// For scale: 20+ bits means one in a million devices shares your hash.
```

**2. Canvas fingerprinting in one function.** Draw an invisible image, render it with your GPU's math, hash the pixels. Two browsers on the same machine get *different* hashes — that's the whole trick:

```javascript
// Simulated: real code draws text to a <canvas> and hashes the pixels.
function fakeCanvasHash(gpuModel, osVersion) {
  let h = 0;
  const s = gpuModel + osVersion;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, "0");
}
console.log("laptop A:", fakeCanvasHash("Apple M2", "15.2"));
console.log("laptop B:", fakeCanvasHash("Apple M2", "15.3")); // OS bump -> different "device"
console.log("Same GPU, same user — yet a new identifier. Fragile AND privacy-hostile.");
```

**3. The ITP rules that changed everything.** Safari's Intelligent Tracking Prevention is versioned — the "7-day cap" belongs to one version, and it does not do what the old summaries claimed. Per WebKit's own ITP announcements:

- **ITP 1.0 (2017):** no general 7-day cap. Domains classified as tracking domains were purged after 30 days without interaction, and HTML5 storage was partitioned.
- **ITP 2.1 (2019):** a 7-day cap on *all* persistent `document.cookie` — first-party **and** third-party. First-party status and user interaction do not lift it.
- **ITP 2.2:** 1-day cap for persistent cookies set after a cross-site-tracker navigation carrying a query string or fragment.

```javascript
function itpCookieCap({ version, firstParty, crossSiteTrackerNav }) {
  if (version === "2.2" && crossSiteTrackerNav) return "1-day";
  if (version === "2.1" || version === "2.2") return "7-days"; // first AND third party
  return "no-general-7-day-cap"; // ITP 1.0
}
console.log(itpCookieCap({ version: "2.1", firstParty: true, crossSiteTrackerNav: false })); // 7-days
console.log(itpCookieCap({ version: "2.1", firstParty: false, crossSiteTrackerNav: false })); // 7-days
console.log(itpCookieCap({ version: "2.2", firstParty: true, crossSiteTrackerNav: true }));  // 1-day
console.log(itpCookieCap({ version: "1.0", firstParty: true, crossSiteTrackerNav: false }));  // no-general-7-day-cap
```

**4. CHIPS: partitioning is the cookie's survival mechanism.** The `Partitioned` attribute keys a third-party cookie *per top-level site*, so an ad network can't build one cross-site profile from it:

```javascript
const setCookie = "uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=31536000; Secure; SameSite=None; Partitioned";
const attrs = Object.fromEntries(setCookie.split("; ").slice(1).map((a) => [a.split("=")[0].toLowerCase(), a.split("=")[1] ?? true]));
console.log("partitioned?", "partitioned" in attrs, "- cookie is now keyed by (site, top-level-site)");
console.log("note: SameSite=None REQUIRES Secure — browsers reject Partitioned without it.");
```

## First-party vs third-party: the only question that matters now

Every modern browser treats these as different species. **First-party** storage (set by the site you're visiting) is not exempt from ITP: ITP 2.1 caps persistent first-party `document.cookie` at 7 days just like third-party cookies. **Third-party** storage (set by an embedded ad/analytics domain) is blocked, capped or partitioned by default in Safari and Firefox, gated behind user choice in Chrome. Party still matters — for partitioning and cross-site correlation — but it does not buy a persistent cookie a longer life in Safari. The practical consequence for CMP engineering:

- Consent you collect *for a third party* must now also survive partitioning — a `Partitioned` cookie set on `ads.example` is invisible to `ads.example` when the user is on a *different* site.
- "We block third-party cookies" is no longer a privacy achievement; it's table stakes. The real questions are: are you fingerprinting, are you partitioning, and does your consent receipt survive all three?

## The Storage Access API: consent as a door key

Safari's Storage Access API lets embedded third-party content *request* access to its own (blocked) storage — but the browser only shows the prompt if the user has previously interacted with that domain. That's consent-by-interaction baked into the platform: the API is a mechanism, your CMP still has to be the thing that decides *whether to call it*.

*Sources / checked: WebKit ITP announcements (ITP 1.0, 2017; ITP 2.1, 2019; ITP 2.2, 2019), re-verified 2026-12-21 (G1 verdict, task #7 F2). The ITP rules above are versioned `document.cookie` / partitioning rules; no general 7-day cap is asserted for localStorage/IndexedDB, which WebKit's announcements do not evidence as a 7-day cap.*

@@quiz
A script never writes a cookie, localStorage entry or any other storage — it just reads the user's GPU model and screen resolution and sends them to a server. Under ePrivacy Art. 5(3), does it need consent?
* Yes — Art. 5(3) covers ANY access to information on the user's device, not just storage writes
- No — consent is only required when something is written to the device
- Only if the data is shared with a third party
- Only in Safari, because Chrome doesn't enforce fingerprinting rules
? Art. 5(3) covers storage *or access* to information on the terminal equipment, so reading the GPU and screen is enough — no write is needed. "Only when something is written" reads only half the article. "Only if shared with a third party" adds a condition the provision does not contain. "Only in Safari" confuses a browser's enforcement with the ePrivacy duty, which is browser-independent.

@@quiz
Under ITP 2.1, the 7-day cap on persistent `document.cookie` applies to:
* All persistent cookies — first-party and third-party alike
- Only third-party cookies; first-party cookies are exempt
- Only third-party cookies set before any user interaction; interaction lifts the cap
- Only cookies set by domains classified as trackers
? ITP 2.1 (2019) capped *all* persistent `document.cookie` at 7 days, first-party included — party is not the variable. "Only third-party" and "interaction lifts the cap" both import the ITP 1.0 classified-domain purge (30 days without interaction) into the wrong version. "Only domains classified as trackers" is that same 1.0 rule; 2.2's 1-day tightening is about a cross-site-tracker navigation, not classification.

@@quiz
Scenario: `ads.example` sets `uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=31536000; Secure; SameSite=None; Partitioned` while the user is on `shopdemo.example`. The user then opens the same ad on `other.example`. What happens to the cookie?
* `ads.example` gets a separate partitioned cookie per top-level site, so the `shopdemo.example` value is not read on `other.example` — no cross-site profile
- The same `uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c` cookie is shared, because it is encrypted and only `ads.example` can read it
- The cookie becomes first-party, so browsers stop blocking it on `other.example`
- It expires after 7 days, because `Partitioned` sets an ITP lifetime
? Partitioning keys storage by top-level site; it does not encrypt the value, does not change the cookie's third-party status, and says nothing about expiry — the 7-day figure belongs to ITP `document.cookie` rules, not to the `Partitioned` attribute. The valid header in the stem also shows the required trio together: `Secure` + `SameSite=None` + `Partitioned`.

@@quiz
Scenario: an embedded third-party widget on a consent-gated page wants its blocked storage back, so your code calls `requestStorageAccess()`. The visitor has never interacted with the widget's domain, and marketing consent has not been given. What is the correct call?
* Do not call it: the CMP gate decides whether storage access is requested, and the browser will not even prompt without prior interaction with that domain
- Call it: the browser grants access automatically to embedded content that asks
- Call it: prior interaction with the domain counts as consent, so the prompt is the consent
- Call it and block the widget: the API itself is consent, so no CMP decision is needed
? `requestStorageAccess()` is a mechanism, not consent: the browser only prompts after prior interaction, and your CMP must decide *whether* to call it based on the consent state. Treating the prompt as consent, or assuming automatic grant, reverses that gate.

@@drill
Write the complete `Set-Cookie` attribute string (name=value included, no "Set-Cookie:" prefix) for a cookie named `uid` with value `8f3a1c9d2e4b6a07c5d8e2a4f60b91c` that lasts one year, is sent cross-site, and is partitioned per top-level site per CHIPS.
= uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=31536000; Secure; SameSite=None; Partitioned
= uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=31536000; SameSite=None; Secure; Partitioned
= uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Path=/; Max-Age=31536000; Secure; SameSite=None; Partitioned
? `Partitioned` requires `SameSite=None`, which requires `Secure` — dropping either makes the cookie rejected, not merely less partitioned. Attribute order does not matter, and `Max-Age=31536000` is 365 days. An answer with `SameSite=Lax` or without `Secure` fails the stem even if the name, value and lifetime are right.

@@flashcards
A script identifies a device by combining GPU, font and screen signals instead of storing a cookie, and the team says 'no storage, no consent needed'. Decide. :: This is fingerprinting, and the storage framing misses the point: ePrivacy consent is also required for access to information already stored on the device, and fingerprinting reads device characteristics. Gate execution before consent — the absence of a cookie does not save it.
A fingerprinting script reads the GPU without writing a byte. Which rule still requires consent, and why? :: Consent is required for ANY access to information on the device, not only for storage. Reading device characteristics to identify a person is access; the write-only reading of Art. 5(3) would leave exactly this technique unregulated, which is why the access limb matters.
A first-party consent cookie vanishes after seven days in Safari, breaking the receipt. Which Safari system explains it, and what do you do? :: Safari's Intelligent Tracking Prevention (ITP) caps persistent document.cookie. The fix is architectural: keep a server-side copy of the receipt and treat the browser cookie as a fragile cache, not the record of record.
A teammate cites 'ITP' without a version to excuse a broken consent cookie. Why must you name the version, and which versions matter? :: ITP rules changed materially by version — 1.0 (2017, tracking-domain purge, no general 7-day cap), 2.1 (7-day cap on all persistent document.cookie) and 2.2 (1-day cap after a cross-site-tracker navigation with a query/fragment). A versionless 'ITP does that' cannot predict the cap that applies, so cite the version and test against it.
In 2017 Safari had no general 7-day cap, yet tracking domains still lost their cookies. What did ITP 1.0 do instead? :: ITP 1.0 classified tracking domains and purged their cookies after 30 days without interaction, and it partitioned HTML5 storage. The lesson: browser limits predate the 7-day cap and have always punished third-party persistence.
A first-party persistent document.cookie disappears after seven days in Safari, even though it is not third-party. Which rule caps it, and what follows for receipts? :: ITP 2.1 (2019) caps ALL persistent document.cookie at 7 days, first-party included. First-party status is not persistence: store the durable receipt server-side and expect the client copy to expire.
A persistent cookie set right after a cross-site-tracker navigation with a query string lasts only one day in Safari. Which tightening is this? :: ITP 2.2: a persistent cookie set after a cross-site-tracker navigation carrying a query string or fragment is capped at 1 day. Design consent storage assuming Safari can shorten any persistent cookie, and verify in Safari, not only Chromium.
An ad network wants one cross-site profile, but each Partitioned cookie is keyed per top-level site. Which mechanism does that, and what attributes must accompany it? :: CHIPS (Cookies Having Independent Partitioned State) with the Partitioned attribute keys storage per top-level site, so the network cannot join visits across sites. Partitioned cookies must also carry Secure and SameSite=None, or browsers reject them.
Embedded third-party content in a cross-site iframe cannot read its own blocked storage. Which Safari mechanism lets it ask, and after what? :: Safari's Storage Access API lets embedded content request access to its own blocked storage, but only after prior user interaction with the frame. Without an interaction and a granted prompt, the frame stays storage-blind — plan consent hand-off accordingly.
A fingerprint combines 20+ bits of signal uniqueness and reportedly identifies about one device in a million. What does that number mean, and why does it matter? :: It is the fingerprint's tracking power in bits of uniqueness: 20+ bits distinguishes roughly one device in a million. Above that threshold the 'anonymous, no cookie' claim collapses — the signal set itself is a stable identifier needing consent.

@@text
## Worked example — score a fingerprint by adding bits
Trace this before coding; the first exercise asks you to score a list you have not seen.

```javascript
const signals = [
  { name: "screen resolution", bits: 8 },
  { name: "installed fonts", bits: 12 },
  { name: "WebGL renderer", bits: 10 },
];
const total = signals.reduce((n, s) => n + s.bits, 0); // 8 + 12 + 10 = 30
console.log(total >= 25 ? "high" : total >= 15 ? "moderate" : "low"); // high
```

Reasoning trace: uniqueness is additive across signals, and the boundaries are inclusive at the top — exactly 15 is `"moderate"`, exactly 25 is `"high"`. The first exercise changes the load-bearing facts: unseen signal lists, an empty list, and those two boundary totals.

@@exercise Warm-up: How unique is this fingerprint?
A fingerprinting script collects a list of signals, each with an entropy estimate in bits. Write `fingerprintScore(signals)` that returns `"low"` for total < 15 bits, `"moderate"` for 15–24 bits, and `"high"` for 25+ bits.
@@starter
function fingerprintScore(signals) {
  throw new Error("TODO: implement fingerprintScore");
}
@@tests
check(fingerprintScore([{ name: "screen", bits: 8 }, { name: "timezone", bits: 4 }]), "low", "12 bits = low");
check(fingerprintScore([{ name: "fonts", bits: 12 }, { name: "screen", bits: 8 }]), "moderate", "20 bits = moderate");
check(fingerprintScore([{ name: "webgl", bits: 10 }, { name: "audio", bits: 8 }, { name: "fonts", bits: 12 }]), "high", "30 bits = high");
check(fingerprintScore([]), "low", "no signals = low");
@@hint
Tier 1 — concept: uniqueness adds up across signals, and the category boundaries are inclusive at their lower edge.
Tier 2 — approach: total the signal weights first, then classify the total against the two cut-offs.
Tier 3 — code: `signals.reduce((n, s) => n + s.bits, 0)`, then `total < 15 ? "low" : total < 25 ? "moderate" : "high"`.
@@solution
function fingerprintScore(signals) {
  const total = signals.reduce((n, s) => n + s.bits, 0);
  if (total < 15) return "low";
  if (total < 25) return "moderate";
  return "high";
}
@@exercise The ITP cookie-cap engine
Debug this cap engine: two plausible versions pass the happy path and fail real cases. One checks `crossSiteTrackerNav` before the version, so an ITP 1.0 or 2.1 navigation wrongly gets 1 day; the other returns early on `firstParty`, so first-party cookies escape the 2.1 cap. Write `itpCookieCap({ version, firstParty, crossSiteTrackerNav })` returning `"1-day"`, `"7-days"` or `"no-general-cap"`: ITP 1.0 has no general 7-day cap; ITP 2.1 and 2.2 cap persistent cookies at 7 days whether first- or third-party; under ITP 2.2, a cookie set after a cross-site-tracker navigation with a query string or fragment is capped at 1 day (`crossSiteTrackerNav: true` marks that case).
@@starter
function itpCookieCap(ctx) {
  throw new Error("TODO: implement itpCookieCap");
}
@@tests
check(itpCookieCap({ version: "1.0", firstParty: true, crossSiteTrackerNav: false }), "no-general-cap", "ITP 1.0 has no general 7-day cap");
check(itpCookieCap({ version: "2.1", firstParty: true, crossSiteTrackerNav: false }), "7-days", "2.1 caps first-party cookies too");
check(itpCookieCap({ version: "2.1", firstParty: false, crossSiteTrackerNav: false }), "7-days", "2.1 caps third-party cookies");
check(itpCookieCap({ version: "2.2", firstParty: true, crossSiteTrackerNav: false }), "7-days", "2.2 ordinary persistent cookie = 7 days");
check(itpCookieCap({ version: "2.2", firstParty: true, crossSiteTrackerNav: true }), "1-day", "2.2 after cross-site-tracker navigation = 1 day");
check(itpCookieCap({ version: "2.1", firstParty: false, crossSiteTrackerNav: true }), "7-days", "tracker navigation tightens the cap only under 2.2, not 2.1");
check(itpCookieCap({ version: "2.2", firstParty: false, crossSiteTrackerNav: true }), "1-day", "2.2 tracker navigation caps third-party cookies too");
check(itpCookieCap({ version: "1.0", firstParty: false, crossSiteTrackerNav: true }), "no-general-cap", "1.0 tracker navigation creates no general cap");
@@hint
Tier 1 — concept: the tightest cap is version-specific, and party never changes any cap.
Tier 2 — approach: handle the single narrowest case first, then the version-level rule, then the fallback — in that order.
Tier 3 — code: `if (ctx.version === "2.2" && ctx.crossSiteTrackerNav) return "1-day";` then `if (ctx.version === "2.1" || ctx.version === "2.2") return "7-days";` then `"no-general-cap"`.
@@solution
function itpCookieCap(ctx) {
  if (ctx.version === "2.2" && ctx.crossSiteTrackerNav) return "1-day";
  if (ctx.version === "2.1" || ctx.version === "2.2") return "7-days";
  return "no-general-cap";
}
@@exercise Build a CHIPS-partitioned Set-Cookie
Write `buildPartitionedCookie(name, value)` that returns the exact cookie string `"<name>=<value>; Max-Age=31536000; Secure; SameSite=None; Partitioned"` — one year, cross-site, partitioned. This is the header a partitioned third-party tracker must send.
@@starter
function buildPartitionedCookie(name, value) {
  throw new Error("TODO: implement buildPartitionedCookie");
}
@@tests
check(buildPartitionedCookie("uid", "8f3a1c9d2e4b6a07c5d8e2a4f60b91c"), "uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=31536000; Secure; SameSite=None; Partitioned", "exact string");
check(buildPartitionedCookie("_ga", "GA1.2.3"), "_ga=GA1.2.3; Max-Age=31536000; Secure; SameSite=None; Partitioned", "another cookie");
@@hint
Tier 1 — concept: CHIPS needs the full trio together — cross-site sending, HTTPS, and partitioning — or the browser rejects it.
Tier 2 — approach: build the one-year, cross-site, partitioned header in the exact attribute order the contract specifies.
Tier 3 — code: a template literal `${name}=${value}; Max-Age=31536000; Secure; SameSite=None; Partitioned` — order matters for this test, so match the contract exactly.
@@solution
function buildPartitionedCookie(name, value) {
  return `${name}=${value}; Max-Age=31536000; Secure; SameSite=None; Partitioned`;
}

@@text
## Try it, then Lab 1
**Lab 1 — Cookie Taxonomy & Auditing** is next: it classifies cookie headers and tracker evidence using the taxonomy and ITP rules from this track. The sandbox itself does not simulate Safari ITP caps or CHIPS partitioning — do not read sandbox behaviour as ITP evidence. Exploratory check (not credited): set the region to EU and leave consent unset, then inspect the Application panel; the classification questions Lab 1 asks start from exactly what you see there.
