@@lesson eng5 GTM & Tag Manager Integration
@@concepts gtm, datalayer, tag-management

@@objectives
- Use the dataLayer as the event bus, queue events before consent, and gate tags by category with consent-update triggers that re-evaluate on change.
- Build Consent Mode v2 consent commands through GTM so denied Google tags enter a limited-data state instead of firing with storage.
- Choose when to embed the CMP as a GTM Custom HTML template so marketing self-service cannot bypass the consent engine.

@@text
You can write a perfect consent engine — and if the marketing team drops a Google tag straight into the `<head>` "just this once," your engine is bypassed before first paint. **Google Tag Manager (GTM)** is where consent engineering meets reality: hundreds of tags, dozens of triggers, and a marketing team that self-serves. A production CMP doesn't just block scripts — it *integrates* with the tag manager so consent state flows through every tag decision.

## The dataLayer: the bus everything rides on

GTM doesn't read your page — it reads `window.dataLayer`, a JavaScript array your site pushes events into. Triggers listen; tags fire. If a tag can't see a truthful, current consent state on that bus, it can't be gated honestly:

```javascript
// Simulating the dataLayer contract
const dataLayer = [];
dataLayer.push({ event: "gtm.js", ecommerce: {} });        // container loaded
dataLayer.push({ event: "consent_updated", analytics: true, marketing: false }); // CMP decision
dataLayer.push({ event: "purchase", value: 49.99, currency: "EUR" });       // site event

const consent = dataLayer.find((e) => e.event === "consent_updated");
console.log("GTM sees consent:", consent ? { analytics: consent.analytics, marketing: consent.marketing } : "NOT SET — default to denied");
// Rule of the road: no consent_updated event yet -> every non-essential tag stays blocked. Categories here are the course vocabulary: essential, functional, analytics, marketing (eng1/eng2).
```

## Gating tags by consent

Every tag in GTM has a category from the course vocabulary (`essential`, `functional`, `analytics`, `marketing` — eng1/eng2). Your gating rule is boring on purpose: **essential tags always fire; everything else fires only when its category is consented.** Unknown category = denied — default-deny is the only posture that survives an audit:

```javascript
function shouldFireTag(tag, consent) {
  if (tag.category === "essential") return true;
  if (tag.category === "analytics") return consent.analytics === true;
  if (tag.category === "marketing") return consent.marketing === true;
  if (tag.category === "functional") return consent.functional === true;
  return false; // unknown category -> deny
}
const tags = [
  { name: "cookie-banner", category: "essential" },
  { name: "ga4", category: "analytics" },
  { name: "meta-pixel", category: "marketing" },
  { name: "surprise-partner-script", category: "preferences" },
];
const consent = { analytics: true, marketing: false, functional: true };
for (const t of tags) console.log(shouldFireTag(t, consent) ? "FIRE " : "BLOCK", t.name);
```

## Consent Mode v2 through GTM

With Consent Mode v2, you don't just block Google tags — you tell them *which signals* are granted (`analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`) via `gtag('consent', ...)`. Denied Google tags still load but sit in a limited-data state: no cookie writes, no personalization, modeled conversions. From GTM, the CMP template exposes the current state, and a **consent update trigger** re-evaluates every tag the moment the user changes their mind:

```javascript
const SIGNALS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"];
function buildGtmConsentCommands(granted) {
  return SIGNALS.map((signal) => [signal, granted ? "granted" : "denied"]);
}
for (const [signal, state] of buildGtmConsentCommands(false)) {
  console.log(`gtag('consent', 'update', { ${signal}: '${state}' })`);
}
// 'update' (not 'default') is what revocation flows through — the same command path both ways.
// This helper takes a single boolean only for the all-or-nothing demo. It is NOT a category mapping:
// per-signal decisions (especially ad_user_data, distinct from marketing) belong in eng3's dispatcher.
```

## Why a CMP lives inside GTM as a Custom HTML template

Hardcoding consent logic in the page means every consent change is a site deploy. As a **Custom HTML template** at the top of the GTM container, the CMP travels with the tags: one place to audit, instant rollback, and marketing can't accidentally bypass it — every tag in the container is subject to the triggers the template controls. Pair it with **consent preview** (GTM's debug mode simulates consent states) to verify tag behavior *before* rollout, and with a **server container** to move tag firing off the user's browser entirely — remembering that server-side does NOT exempt you from consent: the cookie still lands on the user's device.

@@quiz
What is `window.dataLayer` in Google Tag Manager?
* The JavaScript array on the page where the site pushes events and data — GTM's triggers and variables read from it
- A Google-owned DOM element that stores consent state
- The GTM container snippet itself
- A first-party cookie GTM uses to remember visitors
? Everything in GTM is event-driven off this array: page events, purchase data, consent updates. No dataLayer push = GTM sees nothing.

@@quiz
With Consent Mode v2, a user denies `ad_storage`. What happens to Google tags loaded via GTM?
* They still load, but run in a limited-data state — cookie writes and personalization are blocked, and conversions may be modeled
- They never load at all — GTM removes them from the page
- They load normally but anonymize the user's IP
- They are replaced by a placeholder tag
? CMv2's whole point: consent decisions shape *how* tags behave (signal-level), not just whether they exist. That's why revocation must flow through `gtag('consent','update',...)`, not by deleting tags.

@@quiz
What is the main operational reason to embed a CMP as a GTM Custom HTML template instead of hardcoding it in the site?
* Consent logic then travels with the tags in one auditable place — changes don't require a site deploy, and no tag can bypass the container's triggers
- ePrivacy requires the CMP to run inside the tag manager
- It makes the website load faster
- GTM blocks pages that don't use a template-based CMP
? The legal requirement is about consent, not architecture. The engineering win is governance: one container, one audit surface, marketing self-service inside consent guardrails.

@@drill
In Google Tag Manager vocabulary, what do you call a unit of code (a Google tag, a pixel, Custom HTML) that fires when its trigger matches?
= tag
= a tag
= gtm tag
= GTM tag
? Tags fire on triggers, read variables, and write to the dataLayer. The CMP-in-a-template pattern works by controlling which triggers are allowed to fire which tags.

@@flashcards
dataLayer :: window.dataLayer — the array bus where the site pushes events and GTM's triggers/variables read them
Tag :: a unit of code in GTM (Google tag, pixel, Custom HTML) that fires when its trigger matches
Trigger :: the GTM rule deciding WHEN a tag fires — pageview, click, custom event, or consent state
Custom HTML template :: GTM mechanism for embedding the CMP inside the container — travels with the tags, no site deploy needed
Consent Mode v2 :: the four gtag consent signals (analytics_storage, ad_storage, ad_user_data, ad_personalization) that shape how Google tags behave
Consent preview :: GTM debug mode that simulates consent states so tag behavior can be verified before rollout
Server container :: GTM container hosted on your own subdomain — moves firing server-side; consent is STILL required (cookies land on the device)
Consent update :: the gtag('consent','update',...) call / dataLayer event that propagates a new decision to every waiting tag — revocation included

@@exercise Warm-up: Should this tag fire?
Write `shouldFireTag(tag, consent)` where `tag` is `{ category }` and `consent` is `{ analytics, marketing, functional }`. Rules: category `"essential"` always fires; `"analytics"`/`"marketing"`/`"functional"` fire only when the matching consent flag is `true`; ANY other category returns `false` (default-deny).
@@starter
function shouldFireTag(tag, consent) {
  throw new Error("TODO: implement shouldFireTag");
}
@@tests
check(shouldFireTag({ category: "essential" }, { analytics: false, marketing: false, functional: false }), true, "essential always fires");
check(shouldFireTag({ category: "analytics" }, { analytics: true, marketing: false, functional: false }), true, "analytics with consent");
check(shouldFireTag({ category: "marketing" }, { analytics: true, marketing: false, functional: true }), false, "marketing without consent");
check(shouldFireTag({ category: "ads" }, { analytics: true, marketing: true, functional: true }), false, "unknown category = denied");
check(shouldFireTag({ category: "functional" }, { analytics: false, marketing: false, functional: true }), true, "functional with consent");
@@hint
Handle `"essential"` first, then map the three known categories to their consent flag (`consent[tag.category]` works for analytics/marketing/functional), and fall through to `return false` for anything else.
@@solution
function shouldFireTag(tag, consent) {
  if (tag.category === "essential") return true;
  if (tag.category === "analytics" || tag.category === "marketing" || tag.category === "functional") {
    return consent[tag.category] === true;
  }
  return false;
}
@@exercise Build the CMv2 consent commands
Write `buildGtmConsentCommands(granted)` returning the array of `[signal, state]` pairs for the four Consent Mode v2 signals — `"granted"` when `granted` is true, `"denied"` otherwise. Signal order: `analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`.
@@starter
function buildGtmConsentCommands(granted) {
  throw new Error("TODO: implement buildGtmConsentCommands");
}
@@tests
check(buildGtmConsentCommands(true), [["analytics_storage", "granted"], ["ad_storage", "granted"], ["ad_user_data", "granted"], ["ad_personalization", "granted"]], "all granted");
check(buildGtmConsentCommands(false), [["analytics_storage", "denied"], ["ad_storage", "denied"], ["ad_user_data", "denied"], ["ad_personalization", "denied"]], "all denied");
@@hint
Declare the four signal names in an array, then `.map()` each to `[signal, granted ? "granted" : "denied"]`. Exact string order matters for the tests.
@@solution
function buildGtmConsentCommands(granted) {
  const SIGNALS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"];
  return SIGNALS.map((signal) => [signal, granted ? "granted" : "denied"]);
}
@@exercise Gate a dataLayer event queue
Write `gateDataLayer(events, consent)` where each event is `{ name, category }` and consent is `{ analytics, marketing }`. Return the array of event NAMES that would fire: `"essential"` events always; `"analytics"` only with `consent.analytics`; `"marketing"` only with `consent.marketing`; anything else is dropped.
@@starter
function gateDataLayer(events, consent) {
  throw new Error("TODO: implement gateDataLayer");
}
@@tests
const events = [
  { name: "page_view", category: "essential" },
  { name: "ga4_event", category: "analytics" },
  { name: "meta_pixel", category: "marketing" },
  { name: "mystery", category: "ads" },
];
check(gateDataLayer(events, { analytics: true, marketing: false }), ["page_view", "ga4_event"], "analytics on, marketing off");
check(gateDataLayer(events, { analytics: false, marketing: true }), ["page_view", "meta_pixel"], "marketing on, analytics off");
check(gateDataLayer(events, { analytics: false, marketing: false }), ["page_view"], "everything denied except essential");
check(gateDataLayer([], { analytics: true, marketing: true }), [], "empty queue");
@@hint
Filter the array and map to names. Write the consent condition per category explicitly (or with a small lookup object) — remember the default-deny fall-through for unknown categories.
@@solution
function gateDataLayer(events, consent) {
  return events
    .filter((e) => {
      if (e.category === "essential") return true;
      if (e.category === "analytics") return consent.analytics === true;
      if (e.category === "marketing") return consent.marketing === true;
      return false;
    })
    .map((e) => e.name);
}

@@text
## Sources & check date

Checked **2026-12-21**. Google Tag Manager and Consent Mode v2 documentation (dataLayer, tags, triggers, consent triggers). GTM and Consent Mode behaviour change with Google releases — re-check current GTM/Consent Mode documentation before relying on a trigger or signal detail.
