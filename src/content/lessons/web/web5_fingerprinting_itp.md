@@lesson web5 Fingerprinting, ITP & The Post-Cookie Landscape
@@concepts fingerprinting, itp, partitioning

@@objectives
- Distinguish first-party from third-party storage and apply the versioned ITP rules (ITP 1.0/2.1/2.2) without over-claiming a general 7-day cap.
- Build a CHIPS Partitioned Set-Cookie and explain what partitioning does and does not guarantee.
- Assess the Storage Access API as a consent-gated 'door key' and judge a fingerprint's uniqueness honestly.

@@text
Cookies are the polite, documented way browsers store state. The rude way is **fingerprinting**: collecting whatever a device *reveals for free* — screen size, fonts, GPU model, timezone, audio stack — and hashing it into a stable identifier that no banner, no Clear-Browsing-Data button and no incognito window can erase.

Under ePrivacy Art. 5(3), consent is required not just for *storing* information but for *any access to information stored on, or written to, the user's terminal equipment*. A fingerprinting script reads your GPU without writing a single byte — and it still needs consent. A CMP that blocks cookies but lets a fingerprinting script run has failed the law, not just the banner test.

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
const setCookie = "uid=abc; Max-Age=31536000; Secure; SameSite=None; Partitioned";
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
? The article says "storage OR access to information" — reading the device is enough. This is why fingerprinting scripts must sit behind the CMP like any other tracker.

@@quiz
Under ITP 2.1, the 7-day cap on persistent `document.cookie` applies to:
* All persistent cookies — first-party and third-party alike
- Only third-party cookies; first-party cookies are exempt
- Only third-party cookies set before any user interaction; interaction lifts the cap
- Only cookies set by domains classified as trackers
? ITP 2.1 (2019) capped ALL persistent document.cookie at 7 days, regardless of party. The 30-day purge applied to classified domains under ITP 1.0, and ITP 2.2 tightens the cap to 1 day after a cross-site-tracker navigation with a query string or fragment.

@@quiz
What does the `Partitioned` attribute on a cookie do?
* Keys the cookie per top-level site, so the same cookie jar can't be read across different sites
- Encrypts the cookie so only the setting domain can read it
- Makes the cookie first-party so browsers stop blocking it
- Limits the cookie's lifetime to 7 days
? CHIPS partitioning means `ads.example` gets a *separate* cookie when reached from site-a.com vs site-b.com — no cross-site profile, which is exactly what regulators demanded. It requires `Secure` and `SameSite=None`.

@@drill
Write the complete `Set-Cookie` attribute string (name=value included, no "Set-Cookie:" prefix) for a cookie named `uid` with value `xyz` that lasts one year, is sent cross-site, and is partitioned per top-level site per CHIPS.
= uid=xyz; Max-Age=31536000; Secure; SameSite=None; Partitioned
= uid=xyz; Max-Age=31536000; SameSite=None; Secure; Partitioned
= uid=xyz; Path=/; Max-Age=31536000; Secure; SameSite=None; Partitioned
? Partitioned requires SameSite=None, which requires Secure. Attribute order doesn't matter. Max-Age=31536000 is 365 days.

@@flashcards
fingerprinting :: identifying a device by combining browser/hardware signals (GPU, fonts, screen) instead of storing a cookie
ePrivacy Art. 5(3) :: consent required for ANY access to information on the device — fingerprinting included, not just storage
ITP :: Safari's Intelligent Tracking Prevention — versioned cookie/storage rules (see ITP 1.0 / 2.1 / 2.2)
ITP 1.0 :: 2017 — no general 7-day cap; classified tracking domains purged after 30 days without interaction, HTML5 storage partitioned
ITP 2.1 :: 2019 — 7-day cap on ALL persistent document.cookie, first-party and third-party
ITP 2.2 :: 1-day cap for persistent cookies set after a cross-site-tracker navigation with a query string or fragment
CHIPS :: Cookies Having Independent Partitioned State — the Partitioned cookie attribute, Chromium's partitioning mechanism
Partitioned :: cookie attribute keying storage per top-level site; requires Secure and SameSite=None
Storage Access API :: Safari's mechanism for embedded third-party content to request access to its own blocked storage — after prior user interaction
entropy :: the tracking power of a fingerprint — bits of uniqueness; 20+ bits identifies ~1 in a million devices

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
Sum the `bits` fields with reduce, then compare against the two thresholds (15 and 25). Watch the boundary: exactly 15 is "moderate", exactly 25 is "high".
@@solution
function fingerprintScore(signals) {
  const total = signals.reduce((n, s) => n + s.bits, 0);
  if (total < 15) return "low";
  if (total < 25) return "moderate";
  return "high";
}
@@exercise The ITP cookie-cap engine
Safari ITP caps persistent `document.cookie` by version — not by party or interaction. Write `itpCookieCap({ version, firstParty, crossSiteTrackerNav })` returning `"1-day"`, `"7-days"` or `"no-general-cap"`: ITP 1.0 has no general 7-day cap; ITP 2.1 and 2.2 cap persistent cookies at 7 days whether first- or third-party; under ITP 2.2, a cookie set after a cross-site-tracker navigation with a query string or fragment is capped at 1 day (`crossSiteTrackerNav: true` marks that case).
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
@@hint
Check the 2.2 tracker-navigation case first (it overrides the 7-day cap), then any 2.1/2.2 version returns "7-days" — `firstParty` never lifts the cap. Anything else is ITP 1.0.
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
check(buildPartitionedCookie("uid", "xyz"), "uid=xyz; Max-Age=31536000; Secure; SameSite=None; Partitioned", "exact string");
check(buildPartitionedCookie("_ga", "GA1.2.3"), "_ga=GA1.2.3; Max-Age=31536000; Secure; SameSite=None; Partitioned", "another cookie");
@@hint
Template literal: `${name}=${value}; Max-Age=31536000; Secure; SameSite=None; Partitioned`. Order of attributes matters for this test — match the contract exactly.
@@solution
function buildPartitionedCookie(name, value) {
  return `${name}=${value}; Max-Age=31536000; Secure; SameSite=None; Partitioned`;
}
