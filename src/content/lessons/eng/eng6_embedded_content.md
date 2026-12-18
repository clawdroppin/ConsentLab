@@lesson eng6 Third-Party Embeds & Consent Facades
@@concepts embeds, facades, youtube, fonts, recaptcha
@@text
You built a perfect blocking engine. Then the content team drops in a YouTube video, a Google Map, a "Sign in with Google" button, and a reCAPTCHA — and every one of them is a third-party tracker you never classified, gated, or audited. **Embedded content is the tracking you didn't choose**, and it is one of the most common findings in real CMP audits: the network tab shows the embed's domain firing *before* any consent, setting cookies on render, with nobody on the team able to explain why.

## Why an embed is a tracking event

An `<iframe src="https://www.youtube.com/embed/…">` is not passive content. The moment the browser renders it:

- It opens a connection to the third-party domain — your visitor's **IP address and User-Agent** are handed to Google (or whoever hosts the embed). Under GDPR that alone is personal-data processing.
- The embed's own scripts run and **set cookies** (YouTube's `NID`, Google Maps' consent-state cookies, Facebook's pixel cookies) — storage access under ePrivacy Art. 5(3), which requires prior consent for anything non-essential.
- EU courts and data-protection authorities have repeatedly treated default-loaded embeds (YouTube above all) as unlawful tracking without consent. "We didn't choose it, the CMS did" is not a defense — *you* are the controller of what your page does.

The same logic applies to social embeds (X/Facebook/Instagram), Google Maps iframes, embedded Typeform/Jotform forms, and even "harmless" ones like Spotify players and Stitch data widgets.

## The facade pattern (click-to-load)

The sanctioned fix is the **facade**: render a static, first-party placeholder instead of the real embed, and load the real thing only when the user *clicks* — an explicit action that doubles as consent for that embed.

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

On click, your code replaces the placeholder with the real `<iframe>` (or injects the provider's embed script). The rules that make a facade *actually* compliant:

1. **The placeholder must be 100% first-party.** A poster thumbnail hotlinked from the provider's CDN is itself a tracking request — self-host the image (or generate it at build time). This is the #1 facade bug in audits.
2. **The click target is a real `<button>`** — keyboard-operable, labeled, and honest about what happens next ("data may be processed by Google"). A decorative div with a cursor change fails accessibility and fails the "informed" part of consent.
3. **Reserve the space** (aspect-ratio box or fixed dimensions) so the facade doesn't cause layout shift when the embed loads — same CLS discipline as your banner (eng4).
4. **One facade = one consent decision.** The click authorizes *that* embed; it does not silently unlock the provider's other trackers. If marketing consent was denied, the click can still load the video in a privacy mode — or not at all, per your policy.

### youtube-nocookie.com is not a consent bypass

YouTube offers `www.youtube-nocookie.com` as an embed host: it suppresses cookie setting *until playback begins*. Useful — but read it carefully:

- The **connection still happens on render** (IP/UA leak) unless you also facade it.
- Starting playback still transfers data to Google.
- Regulators' position: prior consent is still required for the embed; nocookie reduces what happens *after* consent, it doesn't replace consent.

The compliant stack is **facade first, nocookie second**: nothing loads until click; after click, use the nocookie domain and still record the user's action in your audit log.

## Maps, fonts, and the rest of the cast

- **Google Maps** — the embed iframe loads hundreds of KB of Google script plus cookies. Facade it with a static map image (self-hosted, or OpenStreetMap tiles if you must stay free) and a "Load interactive map" button. For simple location display, an OSM static tile or a plain address block may be all you need — no embed at all.
- **Google Fonts** — `fonts.googleapis.com` + `fonts.gstatic.com` requests leak every visitor's IP to Google on *every page load*; German courts have ruled this a GDPR violation. The fix is not a facade (there's no user action to gate on — the font is needed to render): **self-host the font files** on your own domain, subset them (only the glyphs you use), and serve with `font-display: swap`. Self-hosted = zero third-party requests = no consent question at all. This is the one embed fix that removes the problem instead of gating it.
- **reCAPTCHA / bot protection** — v2/v3 load Google scripts and score *every* visitor, including those who never submit a form. v3's invisible, always-on scoring is the weakest consent basis of all (no user action, profiling of all traffic). Options, in order of preference: a privacy-respecting alternative (Cloudflare Turnstile, hCaptcha with a DPA), a self-hosted proof-of-work challenge, or — if you must keep reCAPTCHA — consent-gate it and document why the alternative isn't feasible. If anti-bot protection is genuinely *strictly necessary* for your service, that's a legal-basis decision for your DPO, not an engineering default.
- **Your own CMP inside an iframe** — if the banner itself lives in a cross-origin iframe (a common vendor deployment), it cannot read the host page's cookies. The host must pass consent state in via `postMessage`, and the iframe can request re-access to its own third-party storage via the **Storage Access API** (`document.requestStorageAccess()` — see web2). Get this handshake wrong and your banner shows stale consent — a compliance bug hiding in a race condition.

## The embed audit checklist

Run this on any site you audit (Lab 1 turns it into muscle):

1. HAR-export the page load. Every third-party domain that responds **before** a consent action is a finding.
2. For each embed: does it set cookies on render? (Application → Cookies, filtered by domain.)
3. Is the facade placeholder fully first-party? (Check the poster image's origin in the HAR.)
4. Does the click target work with keyboard only, and does it disclose the provider?
5. Fonts: any request to a font CDN? If yes → self-hosting recommendation.
6. reCAPTCHA: which version, and is there a documented basis for it?

@@quiz
Why do EU regulators treat a default-loaded YouTube embed as requiring prior consent?
* The iframe loads Google's scripts and sets marketing cookies the moment it renders — storage access and data transfer to a third party before any user action
- Only if the video is monetized
- Only if the visitor is logged into Google
- It doesn't — embeds are exempt like essential cookies
? Rendering an embed IS the tracking event: connection (IP/UA), cookies, and fingerprintable scripts all happen on page view. ePrivacy Art. 5(3) covers it like any other non-essential storage.

@@quiz
What does the facade pattern guarantee?
* No request to the third-party domain until the user explicitly clicks — the placeholder is fully first-party
- The embed loads faster after consent
- The provider cannot see which videos you embed
- Cookies are deleted after playback
? A facade moves the third-party request behind a user action. Done properly, the page view generates zero requests to the provider — that's the compliance and performance win in one pattern.

@@quiz
A team says "we used youtube-nocookie.com, so we're compliant." The correct response is…
* nocookie reduces cookies after playback, but the connection on render still exposes IP/UA to Google — prior consent (or a facade) is still required
- Correct — nocookie is an official exemption
- Correct, as long as the video is autoplay-muted
- Only correct in the UK
? nocookie.com suppresses cookie setting until playback; it does not stop the render-time connection or the data transfer on play. Regulators still expect consent for the embed itself.

@@quiz
The best fix for "Google Fonts on our site" under GDPR is…
* Self-host the font files on your own domain (subset, font-display: swap) — no third-party request at all
- Facade the font with a click-to-load button
- Use youtube-nocookie for fonts
- Ask users to consent, then load from Google's CDN
? Fonts are needed to render the page — there's no meaningful user action to gate on, and consenting to a third-party CDN still leaves the IP-leak architecture in place. Self-hosting removes the third party entirely.

@@drill
What pattern replaces a third-party embed with a static, first-party placeholder that only loads the real content after the user clicks?
= facade
= a facade
= facade pattern
= click-to-load
= click2load
? The facade (aka click-to-load / click2load) pattern: static placeholder now, real embed on click — zero third-party requests before an explicit user action.

@@drill
Which YouTube embed domain avoids setting cookies until playback begins?
= youtube-nocookie.com
= www.youtube-nocookie.com
= youtube-nocookie
? youtube-nocookie.com — useful after consent, but it is NOT a consent bypass: the render-time connection still leaks IP/UA to Google.

@@flashcards
Facade :: static first-party placeholder shown instead of a third-party embed; the real iframe loads only on click — no third-party request before consent
Facade poster bug :: the placeholder thumbnail must be self-hosted — a provider-CDN preview image is itself a tracking request
youtube-nocookie.com :: privacy-enhanced YouTube embed host; suppresses cookies until playback but still leaks IP/UA on connect — not a consent bypass
Self-hosted fonts :: serve font files from your own domain (subset + font-display: swap) — removes the Google Fonts request that leaks every visitor's IP
reCAPTCHA v3 :: invisible scoring that loads Google scripts for every visitor — the weakest consent basis; prefer Turnstile/hCaptcha or consent-gate with a documented reason
Embed cookie leak :: an iframe sets its provider's cookies the moment it renders — "the CMS added it" is not a defense under ePrivacy
CMP in an iframe :: cross-origin banner can't read host cookies — consent must arrive via postMessage; Storage Access API for re-accessing third-party storage
Embed audit :: HAR + cookie inspection: any third-party domain responding before a consent action is a finding; check the poster image's origin too

@@exercise Warm-up: Which embeds need prior consent?
Write `needsPriorConsent(embed)` where `embed` is `{ category, thirdParty, loadsOnDisplay }`. Rules: anything `category: "essential"` is exempt (returns `false`); first-party content is exempt (returns `false`); a third-party embed that loads on display returns `true`; a third-party embed that does NOT load on display (already user-gated) returns `false`.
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
Guard clauses first: `embed.category === "essential"` → false; `!embed.thirdParty` → false. Then the answer is just `embed.loadsOnDisplay`.
@@solution
function needsPriorConsent(embed) {
  if (embed.category === "essential") return false;
  if (!embed.thirdParty) return false;
  return embed.loadsOnDisplay === true;
}
@@exercise Gate a page's embeds
Real pages carry a LIST of embeds. Write `consentAwareEmbed(embeds, consent)` where each embed is `{ id, provider, category }` and consent is `{ functional, analytics, marketing }`. Return the array of embed **ids** allowed to load right now: `"essential"` category always; provider `"google-fonts"` always (it's self-hosted — no third-party request); everything else only when `consent[category] === true`.
@@starter
function consentAwareEmbed(embeds, consent) {
  throw new Error("TODO: implement consentAwareEmbed");
}
@@tests
const embeds = [
  { id: "cart", provider: "first-party", category: "essential" },
  { id: "promo-video", provider: "youtube", category: "marketing" },
  { id: "support-form", provider: "typeform", category: "functional" },
  { id: "brand-font", provider: "google-fonts", category: "functional" },
  { id: "ad-pixel", provider: "facebook", category: "marketing" },
];
check(consentAwareEmbed(embeds, { functional: false, analytics: false, marketing: false }), ["cart", "brand-font"], "no consent: essential + self-hosted fonts only");
check(consentAwareEmbed(embeds, { functional: true, analytics: false, marketing: false }), ["cart", "support-form", "brand-font"], "functional on");
check(consentAwareEmbed(embeds, { functional: false, analytics: true, marketing: true }), ["cart", "promo-video", "brand-font", "ad-pixel"], "marketing on, functional off");
check(consentAwareEmbed(embeds, { functional: true, analytics: true, marketing: true }), ["cart", "promo-video", "support-form", "brand-font", "ad-pixel"], "everything on");
check(consentAwareEmbed([], { functional: true, analytics: true, marketing: true }), [], "empty list");
@@hint
Filter the list: allow when `category === "essential"` OR `provider === "google-fonts"` OR `consent[category] === true`. Then map to ids. Order must follow the input array.
@@solution
function consentAwareEmbed(embeds, consent) {
  return embeds
    .filter((e) => {
      if (e.category === "essential") return true;
      if (e.provider === "google-fonts") return true;
      return consent[e.category] === true;
    })
    .map((e) => e.id);
}
@@exercise Build the facade plan
Your loader needs a per-provider plan before it renders anything. Write `facadePlan(provider, consent)` returning an object `{ loadsThirdParty, clickToLoad, src }`:
- `"youtube"` / `"maps"` / `"recaptcha"`: third-party, click-to-load. `src` is `null` until clicked (the placeholder ships nothing) — UNLESS consent allows the embed's category… keep it simple: these three ALWAYS require a click, so `src` is always `null` and `clickToLoad` is `true`.
- `"google-fonts"`: never third-party (`loadsThirdParty: false`), no click (`clickToLoad: false`), and `src` is `"/fonts/self-hosted.css"` — self-hosted regardless of consent.
- anything else: `{ loadsThirdParty: false, clickToLoad: false, src: null }` (first-party — nothing to plan).
@@starter
function facadePlan(provider, consent) {
  throw new Error("TODO: implement facadePlan");
}
@@tests
check(facadePlan("youtube", { marketing: true }), { loadsThirdParty: true, clickToLoad: true, src: null }, "youtube: gated behind a click even with consent");
check(facadePlan("maps", { functional: false }), { loadsThirdParty: true, clickToLoad: true, src: null }, "maps: same facade treatment");
check(facadePlan("recaptcha", {}), { loadsThirdParty: true, clickToLoad: true, src: null }, "recaptcha: consent-gated like any third party");
check(facadePlan("google-fonts", { functional: false }), { loadsThirdParty: false, clickToLoad: false, src: "/fonts/self-hosted.css" }, "fonts: self-hosted, no consent needed");
check(facadePlan("first-party-widget", {}), { loadsThirdParty: false, clickToLoad: false, src: null }, "first-party: nothing to plan");
@@hint
A lookup object per provider beats an if-chain. The three third-party providers share one shape; fonts are the special case that REMOVES the third party; default is inert.
@@solution
function facadePlan(provider, consent) {
  const gated = { loadsThirdParty: true, clickToLoad: true, src: null };
  if (provider === "youtube" || provider === "maps" || provider === "recaptcha") return gated;
  if (provider === "google-fonts") return { loadsThirdParty: false, clickToLoad: false, src: "/fonts/self-hosted.css" };
  return { loadsThirdParty: false, clickToLoad: false, src: null };
}