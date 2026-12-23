@@lesson eng6 Third-Party Embeds & Consent Facades
@@concepts embeds, facades, youtube, fonts, recaptcha

@@objectives
- Decide first-party versus third-party from the embed URL's host (exact siteHost match, relative paths first-party, missing or malformed URLs fail closed) — never from a provider name.
- State and implement facade obligations: purpose disclosed before the click, embed-scoped decision, recorded receipt, and revocation teardown — a click is not consent by itself.
- Handle the special cases correctly: self-host Google Fonts, facade maps, and consent-gate or replace reCAPTCHA.

@@text
You built a perfect blocking engine. Then the content team drops in a YouTube video, a Google Map, a "Sign in with Google" button, and a reCAPTCHA — and every one of them is a third-party tracker you never classified, gated, or audited. **Embedded content is the tracking you didn't choose**, and it is one of the most common findings in real CMP audits: the network tab shows the embed's domain firing *before* any consent, setting cookies on render, with nobody on the team able to explain why.

## Prerequisites
- Required: eng1 (blocking and categories) and web4 (how requests leak before consent).
- Optional: eng4 (CLS discipline for reserving facade space).

## Why it matters
A YouTube iframe rendered on page view opens a connection to Google and sets cookies before the visitor has made any choice — visible in DevTools → Network as a third-party request timestamped before any click. The content team added it; the audit finding still lands on the site owner.

**Named misconceptions.** "A click-to-load click is consent" — wrong: a click defers the request; informed, scoped, recorded and revocable consent is still required. "`youtube-nocookie.com` is a bypass" — wrong: the render-time connection still leaks IP/UA. "A provider name proves where content is hosted" — wrong: a `google-fonts` label on a `fonts.googleapis.com` URL is third-party; only the URL's host decides.

## Why an embed is a tracking event

An `<iframe src="https://www.youtube.com/embed/…">` is not passive content. The moment the browser renders it:

- It opens a connection to the third-party domain — your visitor's **IP address and User-Agent** are handed to Google (or whoever hosts the embed). Under GDPR that alone is personal-data processing.
- The embed's own scripts run and **set cookies** (YouTube's `NID`, Google Maps' consent-state cookies, Facebook's pixel cookies) — storage access under ePrivacy Art. 5(3), which requires prior consent for anything non-essential.
- EU courts and data-protection authorities have repeatedly treated default-loaded embeds (YouTube above all) as unlawful tracking without consent. "We didn't choose it, the CMS did" is not a defense — *you* are the controller of what your page does.

The same logic applies to social embeds (X/Facebook/Instagram), Google Maps iframes, embedded Typeform/Jotform forms, and even "harmless" ones like Spotify players and Stitch data widgets.

## The facade pattern (click-to-load)

The sanctioned fix is the **facade**: render a static, first-party placeholder instead of the real embed, and load the real thing only when the user *clicks*. That click defers the third-party request — **it is not consent by itself**. A facade click can only count as part of a consent decision when it is informed, specific, recorded, and revocable (see below); the placeholder alone proves nothing about what the user agreed to.

```html
<!-- What you ship today: the tracker loads on page view -->
<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="560" height="315"></iframe>

<!-- The facade: zero third-party requests until the click -->
<figure class="embed-facade" data-provider="youtube" data-id="dQw4w9WgXcQ">
  <img src="/img/video-poster.jpg" alt="Video: course preview" loading="lazy" width="560" height="315">
  <button type="button" aria-label="Load video from YouTube">
    ▶ Load video — data may be processed by Google
  </button>
</figure>
```

On click, your code replaces the placeholder with the real `<iframe>` (or injects the provider's embed script). Deferring the load is necessary but not sufficient. The rules that make a facade *actually* compliant:

1. **The placeholder must be 100% first-party.** A poster thumbnail hotlinked from the provider's CDN is itself a tracking request — self-host the image (or generate it at build time). This is the #1 facade bug in audits.
2. **The click target is a real `<button>`** — keyboard-operable, labeled, and honest about what happens next ("data may be processed by Google"). A decorative div with a cursor change fails accessibility and fails the "informed" part of consent.
3. **Reserve the space** (aspect-ratio box or fixed dimensions) so the facade doesn't cause layout shift when the embed loads — same CLS discipline as your banner (eng4).
4. **State the purpose before the click.** The label must say who will process data and for what (e.g. video playback, analytics, advertising) — not just "Load video". A click on a vague button is not an informed choice, and it does not waive a category consent your banner requires.
5. **Scope the decision to this embed only.** One facade = one embed, one provider, one set of purposes. The click does not unlock the provider's other trackers, other embeds, or a session-wide marketing consent. If marketing consent was denied, the click can still load the video in a privacy mode — or not at all, per your policy.
6. **Record the decision like any consent receipt** — time, provider, embed id, disclosure shown, and policy version — so the audit log can prove what was agreed, when, and on what terms.
7. **Make it revocable.** Withdrawing the category consent (or rejecting it later) must tear down the loaded iframe/script, clear the embed's cookies and storage, restore the facade, and stop future loads until the user chooses again. Revocation must be as easy as the original click; a facade that loads once and can never be unloaded has traded a page-view leak for a permanent one.

### A click is not consent by itself

The three facade obligations above — **purpose, scope, and revocation** — are what separate a consent mechanism from a performance trick. A click-to-load that only defers the request has fixed the *timing* (no tracking on page view) but not the *lawfulness*: if the embed sets non-essential storage or shares data with the provider, you still need a consent decision that was informed (purpose disclosed first), specific (scoped to that embed/provider), freely given (no pre-load, no forced continuity), recorded, and withdrawable. "The user clicked, so they consented to everything Google does" is exactly the claim an audit rejects.

### youtube-nocookie.com is not a consent bypass

YouTube offers `www.youtube-nocookie.com` as an embed host: it suppresses cookie setting *until playback begins*. Useful — but read it carefully:

- The **connection still happens on render** (IP/UA leak) unless you also facade it.
- Starting playback still transfers data to Google.
- Regulators' position: prior consent is still required for the embed; nocookie reduces what happens *after* consent, it doesn't replace consent.

The compliant stack is **facade first, nocookie second**: nothing loads until click; after click, use the nocookie domain and still record the click's purpose and scope in your audit log.

## Maps, fonts, and the rest of the cast

- **Google Maps** — the embed iframe loads hundreds of KB of Google script plus cookies. Facade it with a static map image (self-hosted, or OpenStreetMap tiles if you must stay free) and a "Load interactive map" button. For simple location display, an OSM static tile or a plain address block may be all you need — no embed at all.
- **Google Fonts** — `fonts.googleapis.com` + `fonts.gstatic.com` requests leak every visitor's IP to Google on *every page load*; German courts have ruled this a GDPR violation. The fix is not a facade (there's no user action to gate on — the font is needed to render): **self-host the font files** on your own domain, subset them (only the glyphs you use), and serve with `font-display: swap`. Self-hosted = zero third-party requests = no consent question at all. This is the one embed fix that removes the problem instead of gating it. A `google-fonts` label does not prove self-hosting — verify the CSS/font URL's host; a `fonts.googleapis.com` URL is third-party however your CMS names it.
- **reCAPTCHA / bot protection** — v2/v3 load Google scripts and score *every* visitor, including those who never submit a form. v3's invisible, always-on scoring is the weakest consent basis of all (no user action, profiling of all traffic). Options, in order of preference: a privacy-respecting alternative (Cloudflare Turnstile, hCaptcha with a DPA), a self-hosted proof-of-work challenge, or — if you must keep reCAPTCHA — consent-gate it and document why the alternative isn't feasible. If anti-bot protection is genuinely *strictly necessary* for your service, that's a legal-basis decision for your DPO, not an engineering default.
- **Your own CMP inside an iframe** — if the banner itself lives in a cross-origin iframe (a common vendor deployment), it cannot read the host page's cookies. The host must pass consent state in via `postMessage`, and the iframe can request re-access to its own third-party storage via the **Storage Access API** (`document.requestStorageAccess()` — see web2). Get this handshake wrong and your banner shows stale consent — a compliance bug hiding in a race condition.

## The embed audit checklist

Run this on any site you audit (Lab 13 turns it into muscle):

1. HAR-export the page load. Every third-party domain that responds **before** a consent action is a finding.
2. For each embed: does it set cookies on render? (Application → Cookies, filtered by domain.)
3. Is the facade placeholder fully first-party? (Check the poster image's origin in the HAR.)
4. Does the click target work with keyboard only, and does it disclose the provider?
5. Fonts: any request to a font CDN? If yes → self-hosting recommendation. Check the URL host, not the provider label.
6. reCAPTCHA: which version, and is there a documented basis for it?
7. Facade revocation: on withdraw/reject, is the loaded embed torn down, its storage cleared, and the facade restored?

@@quiz
Why do EU regulators treat a default-loaded YouTube embed as requiring prior consent?
* The iframe loads Google's scripts and sets marketing cookies the moment it renders — storage access and data transfer to a third party before any user action
- Only if the video is monetized
- Only if the visitor is logged into Google
- It doesn't — embeds are exempt like essential cookies
? Rendering the iframe opens a connection (IP/UA) and sets marketing cookies on page view — storage access before any user action, covered by ePrivacy Art. 5(3). "Only if the video is monetized" confuses advertising value with tracking: the connection and cookies happen regardless. "Only if the visitor is logged into Google" mistakes identification for the leak itself. "Embeds are exempt like essential cookies" invents an exemption that does not exist.

@@quiz
What does the facade pattern guarantee?
* No request to the third-party domain until the user explicitly clicks — the placeholder is fully first-party
- The embed loads faster after consent
- The provider cannot see which videos you embed
- Cookies are deleted after playback
? A facade shows a fully first-party placeholder, so the page view makes zero requests to the provider until an explicit click. "The embed loads faster after consent" describes a performance side effect, not the guarantee. "The provider cannot see which videos you embed" is false — after the click it sees exactly what it always did. "Cookies are deleted after playback" invents a cleanup behaviour no facade performs by default.

@@quiz
A visitor clicks a YouTube facade to play a video. What has legally happened?
* The third-party request may now load for that one embed — but the click alone is not blanket consent; the facade still needs a disclosed purpose, embed-scoped record, and revocation
- The visitor has consented to all Google services
- The visitor has consented for the whole session, including marketing trackers
- Nothing — a click is informed consent by definition, so no further checks apply
? The click may load the request for that one embed, but the click alone is not blanket consent: purpose must be disclosed first, the decision is scoped to this embed/provider, recorded, and revocable. "Consented to all Google services" over-generalises one embed's click. "Consented for the whole session, including marketing trackers" confuses a facade click with a category grant. "Nothing — a click is informed consent by definition" begs the question the lesson rejects: a vague, undisclosed click is not informed consent.

@@quiz
A team says "we used youtube-nocookie.com, so we're compliant." The correct response is…
* nocookie reduces cookies after playback, but the connection on render still exposes IP/UA to Google — prior consent (or a facade) is still required
- Correct — nocookie is an official exemption
- Correct, as long as the video is autoplay-muted
- Only correct in the UK
? `youtube-nocookie.com` suppresses cookie setting until playback, but the render-time connection still exposes IP/UA and starting playback still transfers data — so prior consent or a facade is still required. "Official exemption" invents a legal status nocookie does not have. "As long as the video is autoplay-muted" confuses autoplay policy with consent. "Only correct in the UK" invents a jurisdiction split; the render-time leak is the same everywhere.

@@quiz
The best fix for "Google Fonts on our site" under GDPR is…
* Self-host the font files on your own domain (subset, font-display: swap) — no third-party request at all
- Facade the font with a click-to-load button
- Use youtube-nocookie for fonts
- Ask users to consent, then load from Google's CDN
? Fonts are needed to render the page, so there is no meaningful click to gate on, and consenting to a CDN still leaves every visitor's IP leaking to Google on every load. Self-hosting removes the third party entirely. "Facade the font" imports a click-to-load pattern with no user action to hang it on. "Use youtube-nocookie for fonts" mixes up two unrelated providers. "Ask users to consent, then load from Google's CDN" keeps the leak architecture and only papers over it.

@@drill
What pattern replaces a third-party embed with a static, first-party placeholder that only loads the real content after the user clicks?
= facade
= a facade
= facade pattern
= click-to-load
= click2load
? The facade (click-to-load) shows a static first-party placeholder and loads the real embed only on click. A plain "iframe" answer names the thing being replaced, not the pattern; "lazy loading" defers by viewport, not by an explicit user action and does not by itself produce a first-party placeholder. The click defers the load; it is not consent by itself.

@@drill
Which YouTube embed domain avoids setting cookies until playback begins?
= youtube-nocookie.com
= www.youtube-nocookie.com
= youtube-nocookie
? `youtube-nocookie.com` suppresses cookie setting until playback begins, which is why it is used *after* consent. Answering `www.youtube.com` or a generic "nocookie" misses the exact host. Even the correct host is not a bypass: the render-time connection still leaks IP/UA to Google.

@@flashcards
A video embed must not fire a third-party request until the visitor clicks. What placeholder pattern loads the real iframe only on click, and what does the click not by itself do? :: A static first-party facade placeholder: the real iframe loads only on click, so no third-party request fires before it. The click loads that one embed — it is not consent by itself for other embeds or purposes.
A facade click loads a provider embed. What must be disclosed, scoped, recorded and torn down on revocation? :: Disclose the purpose before the click, scope the load to that one embed/provider, record the decision, and on revocation tear the embed down and clear its storage. A click that loads everything, or a revocation that leaves the iframe alive, breaks the scope.
Your facade poster image is hotlinked from the provider CDN. Why is that still a tracking request before consent? :: The placeholder thumbnail must be self-hosted: a provider-CDN preview image is itself a third-party request firing on page view, leaking IP and user agent before any consent. A facade is only as first-party as its least-self-hosted asset.
You switch YouTube to the privacy-enhanced host expecting no leaks. What does it still leak, and is it a consent bypass? :: The privacy-enhanced host suppresses cookies until playback but still leaks IP and user agent on connect. It is not a consent bypass — the connection itself is a third-party request, so the facade still gates it until a click.
Every visitor leaks their IP to Google Fonts on page load. How do you remove that request while keeping the font? :: Serve the font files from your own domain (subset them and use font-display: swap). That removes the Google Fonts request that leaks every visitor's IP, while keeping the typography and the layout stability.
An invisible scorer loads Google scripts for every visitor. Why is that the weakest consent basis, and what do you prefer instead? :: Invisible scoring that loads Google scripts for every visitor is the weakest consent basis: visitors cannot know, or choose, what ran. Prefer Turnstile/hCaptcha or consent-gate the scorer with a documented reason — invisibility is not a lawful basis.
An iframe sets provider cookies the moment it renders, and the CMS 'just added it'. Why is that not a defence under ePrivacy? :: An iframe sets its provider's cookies the moment it renders, before any consent. 'The CMS added it' is not a defence under ePrivacy — the site operator is responsible for third-party content it embeds, so the embed needs a facade gate.
A cross-origin CMP iframe cannot read host cookies. How must consent arrive, and what re-accesses third-party storage? :: Consent must arrive via postMessage from the host page, and the Storage Access API re-accesses third-party storage after user interaction. Reading host cookies directly from the cross-origin frame is impossible by design, so the handshake is the mechanism.
You audit embeds with a HAR and cookie inspection. What counts as a finding, including the poster image? :: Any third-party domain responding before a consent action is a finding — including the poster image's origin. Check the HAR initiator and timestamp for every embed asset, not just the iframe: a pre-consent thumbnail response fails the audit.

@@text
## Worked example — the label lies, the host does not

Trace `consentAwareEmbed` on a page where a font labelled `google-fonts` is actually served from Google's CDN, next to a genuinely self-hosted one.

```javascript
const embeds = [
  { id: "promo-video", provider: "youtube", category: "marketing", url: "https://www.youtube.com/embed/dQw4w9WgXcQ" },
  { id: "cdn-font", provider: "google-fonts", category: "functional", url: "https://fonts.googleapis.com/css2?family=Inter" },
  { id: "self-font", provider: "google-fonts", category: "functional", url: "/fonts/self-hosted.css" },
];
const consent = { functional: false, analytics: false, marketing: false };
// Trace with siteHost "example.com":
// 1. promo-video: host www.youtube.com !== example.com -> third-party, marketing denied -> BLOCKED.
// 2. cdn-font: provider says "google-fonts" but host is fonts.googleapis.com -> third-party,
//    functional denied -> BLOCKED. The label never exempts.
// 3. self-font: root-relative path -> first-party -> ALLOWED even with no consent.
```

Consequence: the first exercise pre-digests this into a `thirdParty` boolean; the capstone exercise makes you derive it from the URL — including protocol-relative and missing-URL fail-closed cases.

@@exercise Warm-up: Which embeds need prior consent?
Write `needsPriorConsent(embed)` where `embed` is `{ category, thirdParty, loadsOnDisplay }`. `thirdParty` must be derived from the embed's URL/host (your own host or a relative path = first-party), never from the provider name alone — a `google-fonts` label on a `fonts.googleapis.com` URL is third-party. Rules: anything `category: "essential"` is exempt (returns `false`); first-party content is exempt (returns `false`); a third-party embed that loads on display returns `true`; a third-party embed that does NOT load on display (already user-gated) returns `false`. Note: being user-gated (facade) defers the load; it does not by itself create consent.
@@starter
function needsPriorConsent(embed) {
  throw new Error("TODO: implement needsPriorConsent");
}
@@tests
check(needsPriorConsent({ category: "essential", thirdParty: true, loadsOnDisplay: true }), false, "essential is exempt even if third-party");
check(needsPriorConsent({ category: "marketing", thirdParty: false, loadsOnDisplay: true }), false, "first-party is exempt");
check(needsPriorConsent({ category: "marketing", thirdParty: true, loadsOnDisplay: true }), true, "third-party marketing embed on display");
check(needsPriorConsent({ category: "analytics", thirdParty: true, loadsOnDisplay: false }), false, "already user-gated -> no render-time load");
check(needsPriorConsent({ category: "functional", thirdParty: true, loadsOnDisplay: true }), true, "functional embeds still need consent");
@@hint
Tier 1 — concept: essential and first-party content never need prior consent; the question is only about third-party content that loads on its own.
Tier 2 — approach: clear the two exempt cases first, then decide the remaining third-party embeds by whether they load on display or are already user-gated.
Tier 3 — code: `if (embed.category === "essential") return false; if (!embed.thirdParty) return false; return embed.loadsOnDisplay === true;`.
@@solution
function needsPriorConsent(embed) {
  if (embed.category === "essential") return false;
  if (!embed.thirdParty) return false;
  return embed.loadsOnDisplay === true;
}
@@exercise Gate a page's embeds
Real pages carry a LIST of embeds. Write `consentAwareEmbed(embeds, consent, siteHost)` where each embed is `{ id, provider, category, url }` and consent is `{ functional, analytics, marketing }`. Return the array of embed **ids** allowed to load right now: `"essential"` category always; a first-party URL always (a relative/root-relative path, or an absolute URL whose host is exactly `siteHost` — no third-party request); everything else only when `consent[category] === true`. Provider name alone never exempts: a `google-fonts` embed on `fonts.googleapis.com` is third-party. A missing or malformed URL cannot be proved first-party — fail closed to the consent gate.
@@starter
function consentAwareEmbed(embeds, consent, siteHost) {
  throw new Error("TODO: implement consentAwareEmbed");
}
@@tests
const embeds = [
  { id: "cart", provider: "first-party", category: "essential", url: "https://example.com/cart/widget.js" },
  { id: "promo-video", provider: "youtube", category: "marketing", url: "https://www.youtube.com/embed/dQw4w9WgXcQ" },
  { id: "support-form", provider: "typeform", category: "functional", url: "https://form.typeform.com/to/abc" },
  { id: "brand-font", provider: "google-fonts", category: "functional", url: "/fonts/self-hosted.css" },
  { id: "ad-pixel", provider: "facebook", category: "marketing", url: "https://www.facebook.com/tr?id=123" },
];
check(consentAwareEmbed(embeds, { functional: false, analytics: false, marketing: false }, "example.com"), ["cart", "brand-font"], "no consent: essential + first-party (root-relative font URL) only");
check(consentAwareEmbed(embeds, { functional: true, analytics: false, marketing: false }, "example.com"), ["cart", "support-form", "brand-font"], "functional on");
check(consentAwareEmbed(embeds, { functional: false, analytics: true, marketing: true }, "example.com"), ["cart", "promo-video", "brand-font", "ad-pixel"], "marketing on, functional off");
check(consentAwareEmbed(embeds, { functional: true, analytics: true, marketing: true }, "example.com"), ["cart", "promo-video", "support-form", "brand-font", "ad-pixel"], "everything on");
check(consentAwareEmbed([], { functional: true, analytics: true, marketing: true }, "example.com"), [], "empty list");
check(consentAwareEmbed([{ id: "cdn-font", provider: "google-fonts", category: "functional", url: "https://fonts.googleapis.com/css2?family=Inter" }], { functional: false, analytics: false, marketing: false }, "example.com"), [], "third-party URL named google-fonts, no consent -> blocked");
check(consentAwareEmbed([{ id: "self-font", provider: "google-fonts", category: "functional", url: "https://example.com/fonts/self-hosted.css" }], { functional: false, analytics: false, marketing: false }, "example.com"), ["self-font"], "first-party URL named google-fonts, no consent -> allowed");
check(consentAwareEmbed([{ id: "no-url", provider: "youtube", category: "marketing" }], { functional: false, analytics: false, marketing: false }, "example.com"), [], "missing URL, no consent -> fail closed");
@@hint
Tier 1 — concept: whether an embed is first-party is a property of where it is hosted, not of what a provider calls it.
Tier 2 — approach: decide first-party-ness from the URL shape alone — relative and root-relative paths, exact-host absolute URLs, and protocol-relative URLs — failing closed when the URL is missing or unparseable; then allow essential categories, allow first-party embeds, and gate everything else on the category's explicit consent.
Tier 3 — code: parse absolute and protocol-relative URLs with `new URL` (prefix `https:` for `//host` forms) and compare `hostname === siteHost` exactly; guard `typeof url !== "string"` before touching it; then `filter(...).map((e) => e.id)` preserving input order.
@@solution
function consentAwareEmbed(embeds, consent, siteHost) {
  const isFirstParty = (url) => {
    if (typeof url !== "string" || url.length === 0) return false;
    if (typeof siteHost !== "string" || siteHost.length === 0) {
      return url.startsWith("/") && !url.startsWith("//");
    }
    if (url.startsWith("//")) {
      try { return new URL("https:" + url).hostname === siteHost; } catch { return false; }
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) {
      try { return new URL(url).hostname === siteHost; } catch { return false; }
    }
    return true;
  };
  return embeds
    .filter((e) => {
      if (e.category === "essential") return true;
      if (isFirstParty(e.url)) return true;
      return consent[e.category] === true;
    })
    .map((e) => e.id);
}
@@exercise Build the facade plan
Your loader needs a plan before it renders anything. Write `facadePlan(embed, siteHost)` where `embed` is `{ provider, url }`, returning `{ loadsThirdParty, clickToLoad, src }`. Decide from the URL/host, never the provider name:
- First-party URL (relative/root-relative path, or absolute URL whose host is exactly `siteHost`): `{ loadsThirdParty: false, clickToLoad: false, src: <the embed's url> }` — serve it directly; there is no third party to gate.
- Anything else — third-party, protocol-relative, missing, or malformed URL: `{ loadsThirdParty: true, clickToLoad: true, src: null }`. The placeholder ships nothing; the real embed loads only on click. That click defers the load — it is not consent, so the loader must still check category consent, record purpose/scope, and support revocation before swapping in the src.
@@starter
function facadePlan(embed, siteHost) {
  throw new Error("TODO: implement facadePlan");
}
@@tests
check(facadePlan({ provider: "youtube", url: "https://www.youtube.com/embed/dQw4w9WgXcQ" }, "example.com"), { loadsThirdParty: true, clickToLoad: true, src: null }, "youtube: third-party URL -> facade");
check(facadePlan({ provider: "maps", url: "https://www.google.com/maps/embed?pb=abc" }, "example.com"), { loadsThirdParty: true, clickToLoad: true, src: null }, "maps: third-party URL -> facade");
check(facadePlan({ provider: "recaptcha", url: "https://www.google.com/recaptcha/api.js" }, "example.com"), { loadsThirdParty: true, clickToLoad: true, src: null }, "recaptcha: third-party URL -> facade");
check(facadePlan({ provider: "google-fonts", url: "https://fonts.googleapis.com/css2?family=Inter" }, "example.com"), { loadsThirdParty: true, clickToLoad: true, src: null }, "google-fonts on a Google CDN host -> third-party, not self-hosted");
check(facadePlan({ provider: "google-fonts", url: "/fonts/self-hosted.css" }, "example.com"), { loadsThirdParty: false, clickToLoad: false, src: "/fonts/self-hosted.css" }, "fonts: first-party URL -> serve directly");
check(facadePlan({ provider: "first-party-widget", url: "https://example.com/widget.js" }, "example.com"), { loadsThirdParty: false, clickToLoad: false, src: "https://example.com/widget.js" }, "first-party absolute URL -> serve directly");
check(facadePlan({ provider: "youtube" }, "example.com"), { loadsThirdParty: true, clickToLoad: true, src: null }, "missing URL -> fail closed to facade");
@@hint
Tier 1 — concept: first-party embeds can be served directly; anything third-party must wait behind a user action, and an unprovable URL is treated as third-party.
Tier 2 — approach: reuse the host test — relative paths are first-party, absolute and protocol-relative URLs are first-party only on an exact host match, and anything else (including a missing URL) takes the click-to-load plan with no `src`.
Tier 3 — code: the same `isFirstParty` guard as the previous exercise (exact `hostname === siteHost`, `https:` prefix for `//host`), then `if (isFirstParty(url)) return { loadsThirdParty: false, clickToLoad: false, src: url };` and otherwise `{ loadsThirdParty: true, clickToLoad: true, src: null }`.
@@solution
function facadePlan(embed, siteHost) {
  const url = embed && embed.url;
  const isFirstParty = (u) => {
    if (typeof u !== "string" || u.length === 0) return false;
    if (typeof siteHost !== "string" || siteHost.length === 0) {
      return u.startsWith("/") && !u.startsWith("//");
    }
    if (u.startsWith("//")) {
      try { return new URL("https:" + u).hostname === siteHost; } catch { return false; }
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(u)) {
      try { return new URL(u).hostname === siteHost; } catch { return false; }
    }
    return true;
  };
  if (isFirstParty(url)) return { loadsThirdParty: false, clickToLoad: false, src: url };
  return { loadsThirdParty: true, clickToLoad: true, src: null };
}

@@exercise Debug the facade revocation teardown
A naive facade loads on any click and never unloads: it treats the click as consent, ignores whether a purpose was disclosed, and leaves the iframe (and its storage) in place after revocation. Write `facadeTransition(state, event)` returning a NEW state `{ loaded, purposeDisclosed, categoryConsent, receiptRecorded }` (never mutate the input). Events: `"click"` loads only when `purposeDisclosed` is true and `categoryConsent === true` (strict) — then `receiptRecorded` becomes true; `"revoke"` and `"category-denied"` tear down (`loaded: false`, and `"category-denied"` also sets `categoryConsent: false`); any other event leaves the state unchanged.
@@starter
function facadeTransition(state, event) {
  throw new Error("TODO: facadeTransition");
}
@@tests
const idle = { loaded: false, purposeDisclosed: false, categoryConsent: true, receiptRecorded: false };
check(facadeTransition(idle, "click").loaded, false, "click without a disclosed purpose loads nothing — a click alone is not consent");
check(facadeTransition({ loaded: false, purposeDisclosed: true, categoryConsent: false, receiptRecorded: false }, "click").loaded, false, "disclosed purpose but category denied: no load");
const loaded = facadeTransition({ loaded: false, purposeDisclosed: true, categoryConsent: true, receiptRecorded: false }, "click");
check(loaded.loaded, true, "disclosed purpose plus explicit category consent loads the embed");
check(loaded.receiptRecorded, true, "loading records the decision");
check(facadeTransition(loaded, "revoke").loaded, false, "revocation tears the loaded embed down");
check(facadeTransition(loaded, "category-denied").categoryConsent, false, "category-denied records the new consent state");
check(facadeTransition(loaded, "category-denied").loaded, false, "category-denied tears the embed down too");
check(idle.loaded, false, "input state not mutated");
check(facadeTransition(loaded, "unknown-event").loaded, true, "unknown events leave the state unchanged");
@@hint
Tier 1 — concept: a facade click is a request, not a decision — loading requires an informed, consented choice, and withdrawing that choice must undo the load.
Tier 2 — approach: split on the event; gate the click on both the disclosure fact and an explicit consent fact, make revocation-style events tear down (with the category-denied case also recording the new consent state), and treat anything else as a no-op that still returns a copy.
Tier 3 — code: start from `{ ...state }`, then `if (event === "click" && state.purposeDisclosed && state.categoryConsent === true) { next.loaded = true; next.receiptRecorded = true; }`, `else if (event === "revoke") next.loaded = false;`, `else if (event === "category-denied") { next.loaded = false; next.categoryConsent = false; }`.
@@solution
function facadeTransition(state, event) {
  const next = { ...state };
  if (event === "click" && state.purposeDisclosed && state.categoryConsent === true) {
    next.loaded = true;
    next.receiptRecorded = true;
  } else if (event === "revoke") {
    next.loaded = false;
  } else if (event === "category-denied") {
    next.loaded = false;
    next.categoryConsent = false;
  }
  return next;
}


@@text
## Try it, then Lab 13

Next: **Lab 13 — Consent-Aware Embeds & Facades** runs your `consentAwareEmbed` against the same URL/host traps as this lesson's capstone, including the `google-fonts` label on a Google CDN host.

Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and open DevTools → Network. Expected: no third-party embed requests before a decision. If an embed domain responds on cold load, that is the render-time leak this lesson's facade pattern exists to prevent — Lab 13 grades the fix.

@@text
## Sources & check date

Checked **2026-12-21**. YouTube embed and Google Fonts documentation, ePrivacy Art. 5(3), and the GDPR personal-data analysis of render-time IP/User-Agent transfer. Provider embed behaviour (nocookie mode, fonts hosts, reCAPTCHA scoring) changes without notice — re-check current provider documentation and host behaviour.
