@@lesson eng5 GTM & Tag Manager Integration
@@concepts gtm, datalayer, tag-management

@@objectives
- Use the dataLayer as the event bus, queue events before consent, and gate tags by category with consent-update triggers that re-evaluate on change.
- Build Consent Mode v2 consent commands through GTM so denied Google tags enter a limited-data state instead of firing with storage.
- Choose when to embed the CMP as a GTM Custom HTML template so marketing self-service cannot bypass the consent engine.

@@text
You can write a perfect consent engine — and if the marketing team drops a Google tag straight into the `<head>` "just this once," your engine is bypassed before first paint. **Google Tag Manager (GTM)** is where consent engineering meets reality: hundreds of tags, dozens of triggers, and a marketing team that self-serves. A production CMP doesn't just block scripts — it *integrates* with the tag manager so consent state flows through every tag decision.

## Prerequisites
- Required: eng1 (prior blocking) and eng3 (Consent Mode v2 signals — this lesson routes them through GTM).
- Optional: law1 (the legal posture the triggers must enforce).

## Why it matters
A marketer drops a Google tag straight into the page head "just this once" and the consent engine never sees it — the request fires before first paint. GTM is where that happens at scale: hundreds of tags, dozens of triggers, self-service editing. If consent state is not on the dataLayer bus that every trigger reads, the gate does not exist.

**Named misconceptions.** "Consent Mode through GTM means no blocking is needed" — wrong: Consent Mode shapes Google signals; the container and its tags still need gating, and non-Google tags need eng1 blocking. "One granted boolean drives all four signals" — wrong: per-signal decisions matter, especially `ad_user_data`, which is distinct from marketing. "A server container exempts you from consent" — wrong: the cookie still lands on the user's device.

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
  return SIGNALS.map((signal) => [signal, granted === true ? "granted" : "denied"]);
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
? The dataLayer is the JavaScript array the site pushes events into; triggers and variables read from it. "A Google-owned DOM element" mistakes a JS array for markup. "The GTM container snippet itself" confuses the loader with the bus it reads. "A first-party cookie" mistakes the event bus for storage — consent state rides on pushes, not on a cookie GTM reads directly.

@@quiz
With Consent Mode v2, a user denies `ad_storage`. What happens to Google tags loaded via GTM?
* They still load, but run in a limited-data state — cookie writes and personalization are blocked, and conversions may be modeled
- They never load at all — GTM removes them from the page
- They load normally but anonymize the user's IP
- They are replaced by a placeholder tag
? Denied Google tags still load but run in a limited-data state — no cookie writes, no personalization, modeled conversions. "They never load at all" describes eng1 blocking, not Consent Mode. "They load normally but anonymize the user's IP" mistakes a signal change for a network transformation. "They are replaced by a placeholder tag" invents a facade behaviour GTM does not perform.

@@quiz
What is the main operational reason to embed a CMP as a GTM Custom HTML template instead of hardcoding it in the site?
* Consent logic then travels with the tags in one auditable place — changes don't require a site deploy, and no tag can bypass the container's triggers
- ePrivacy requires the CMP to run inside the tag manager
- It makes the website load faster
- GTM blocks pages that don't use a template-based CMP
? A Custom HTML template travels with the tags in one auditable place, so changes need no site deploy and no tag can bypass the container's triggers. "ePrivacy requires the CMP to run inside the tag manager" invents a legal mandate — the law requires consent, not an architecture. "It makes the website load faster" is not the governance win. "GTM blocks pages that don't use a template-based CMP" reverses the dependency: GTM loads regardless.

@@drill
In Google Tag Manager vocabulary, what do you call a unit of code (a Google tag, a pixel, Custom HTML) that fires when its trigger matches?
= tag
= a tag
= gtm tag
= GTM tag
? The unit is a tag: a Google tag, pixel or Custom HTML block that fires when its trigger matches. "Trigger" is the when-rule, not the unit itself, and "variable" is a value, not code. The four accepted answers name the same unit with different phrasing — a trigger name alone fails the stem.

@@flashcards
The site pushes events that GTM triggers and variables read. Which array bus carries them, and what breaks if it is not truthful? :: window.dataLayer: a JavaScript array the site pushes events into, which GTM's triggers and variables read. If consent state on the bus is missing or stale, triggers cannot gate honestly — a tag that cannot see the truth fires on guesswork.
A GTM unit of code — Google tag, pixel or Custom HTML — must fire only when its trigger matches. What is that unit called? :: A tag: a unit of code (Google tag, pixel or Custom HTML) that fires when its trigger matches. Confusing the unit with the trigger inverts the model — triggers decide when, tags are what fires.
A GTM tag must fire on a pageview, click, custom event or consent state. Which rule decides WHEN it fires? :: A trigger: the rule that decides when a tag fires — pageview, click, custom event or consent state. Consent-state triggers re-evaluate tags the moment a decision changes; without one, a revoked tag keeps firing until reload.
You must embed the CMP inside the GTM container without a site deploy. Which GTM mechanism travels with the tags? :: A Custom HTML template at the top of the GTM container: the CMP travels with the tags, changes need no site deploy, and every tag in the container is subject to the triggers the template controls. Marketing cannot bypass it by editing the page.
GTM tags must obey four gtag consent signals. Which are they, and what do they shape? :: analytics_storage, ad_storage, ad_user_data and ad_personalization. They shape how Google tags behave — denied signals put tags into a limited-data state (no cookie writes, no personalization, modeled conversions) rather than firing normally.
You want to simulate consent states in GTM debug mode before rollout. What is that verification mode called, and what does it verify? :: GTM consent preview / debug mode, which simulates consent states so tag behaviour can be verified before rollout. It catches a tag firing on a denied signal in preview, instead of in a production audit.
You host the GTM container on your own subdomain to move firing server-side. Does that remove consent duties? :: No. Moving firing server-side does not remove consent: the cookie still lands on the user's device and the request still needs a lawful basis. First-party hosting changes the domain, not the consent gate.
A visitor revokes consent, and every waiting tag must learn the new state. Which gtag call or dataLayer event propagates it? :: gtag('consent', 'update', ...) together with a consent_updated dataLayer event propagates the new decision to every waiting tag, revocation included. A banner-only state change that never reaches the bus leaves tags firing on the old grant.

@@text
## Worked example — consent arrives in the middle of the queue

Trace the ordering, not just the final consent. Events pushed *before* the `consent_updated` push are evaluated against the then-current (denied) state, not against whatever consent arrives later.

```javascript
const dataLayer = [];
dataLayer.push({ event: "gtm.js" });
dataLayer.push({ name: "purchase", category: "marketing", value: 49.99, currency: "EUR" }); // before consent -> BLOCKED
dataLayer.push({ event: "consent_updated", analytics: true, marketing: false }); // decision arrives
dataLayer.push({ name: "page_view", category: "analytics" }); // after grant -> FIRE
dataLayer.push({ name: "meta_pixel", category: "marketing" }); // marketing still denied -> BLOCKED
console.log("fired: page_view only");
// 1. purchase: marketing not yet consented -> dropped, even though consent arrives later.
// 2. consent_updated: flips analytics to granted, marketing stays denied.
// 3. page_view: analytics granted at this moment -> fires.
// 4. meta_pixel: marketing denied at this moment -> blocked.
```

Consequence: a naive gate that filters the whole queue with the *final* consent object would fire the pre-consent purchase — the exact leak this lesson exists to prevent. The first exercise isolates a single tag; the final exercise below makes queue order load-bearing.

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
Tier 1 — concept: essential tags are exempt; every other tag needs its own category's explicit approval, and unrecognised categories get nothing.
Tier 2 — approach: split on the category first — the always-fire case, then the three known consent-gated categories, then a fall-through for anything else.
Tier 3 — code: `if (tag.category === "essential") return true;` then for the three known categories `return consent[tag.category] === true;`, else `return false;`.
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
Tier 1 — concept: Consent Mode v2 has exactly four signals, and a denied state is the safe default for every one of them.
Tier 2 — approach: list the four signal names in the lesson's order, then convert each name into a name/state pair from the single decision, keeping the list order intact.
Tier 3 — code: `const SIGNALS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"]; return SIGNALS.map((signal) => [signal, granted === true ? "granted" : "denied"]);` — exact string order matters for the tests.
@@solution
function buildGtmConsentCommands(granted) {
  const SIGNALS = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"];
  return SIGNALS.map((signal) => [signal, granted === true ? "granted" : "denied"]);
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
Tier 1 — concept: a queued event inherits the gate of its category, and unknown categories are denied by default.
Tier 2 — approach: keep events in input order, decide each one by its category against the consent object, and only then collect the surviving names.
Tier 3 — code: `events.filter((e) => e.category === "essential" ? true : consent[e.category] === true).map((e) => e.name)` — with the unknown-category fall-through returning false, not a truthy check.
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

@@exercise Debug the queue-before-consent race
A naive gate filters the whole dataLayer queue with the *final* consent object, so a purchase pushed before the user consented fires retroactively. Write `processDataLayer(events)` returning the array of event `name`s that fire, in input order. Events are either `{ event: "consent_updated", analytics, marketing, functional }` (which updates the running consent — a missing field counts as denied) or `{ name, category }` with category `"essential" | "analytics" | "marketing" | "functional"`. Consent starts all-denied. Essential events always fire; other events fire only when their category is consented *at that point in the queue*; unknown categories are dropped.
@@starter
function processDataLayer(events) {
  throw new Error("TODO: processDataLayer");
}
@@tests
const queue = [
  { name: "purchase", category: "marketing" },
  { event: "consent_updated", analytics: true, marketing: false },
  { name: "page_view", category: "analytics" },
  { name: "meta_pixel", category: "marketing" },
];
check(processDataLayer(queue), ["page_view"], "pre-consent purchase is dropped — the final consent object must not retro-fire the queue");
check(processDataLayer([
  { event: "consent_updated", analytics: true, marketing: true, functional: true },
  { name: "page_view", category: "analytics" },
  { name: "meta_pixel", category: "marketing" },
  { event: "consent_updated", analytics: true, marketing: false },
  { name: "later_pixel", category: "marketing" },
]), ["page_view", "meta_pixel"], "revocation mid-queue stops later events of that category");
check(processDataLayer([{ name: "cookie_banner", category: "essential" }, { name: "mystery", category: "ads" }]), ["cookie_banner"], "essential always fires; unknown category dropped");
check(processDataLayer([{ event: "consent_updated", functional: true }, { name: "chat", category: "functional" }]), ["chat"], "consent_updated with a missing field denies that field");
@@hint
Tier 1 — concept: a queue is ordered history, not a bag — each event must be judged by the consent in force when it was pushed.
Tier 2 — approach: walk the events once, carrying a running consent that starts all-denied and is replaced by each `consent_updated`; fire essential events always and other known categories only when the running consent approves them at that moment.
Tier 3 — code: keep `let consent = { analytics: false, marketing: false, functional: false };` update it on `event === "consent_updated"` with strict checks, and push `e.name` when `e.category === "essential" || consent[e.category] === true`.
@@solution
function processDataLayer(events) {
  let consent = { analytics: false, marketing: false, functional: false };
  const fired = [];
  for (const e of events) {
    if (e.event === "consent_updated") {
      consent = {
        analytics: e.analytics === true,
        marketing: e.marketing === true,
        functional: e.functional === true,
      };
      continue;
    }
    if (e.category === "essential" || consent[e.category] === true) fired.push(e.name);
  }
  return fired;
}


@@text
## Try it, then Lab 12

Next: **Lab 12 — CMP Architecture & Performance** grades the loader properties (non-blocking injection, isolation, SPA awareness, CLS reservation, cleanup) that a GTM-hosted CMP must still satisfy.

Sandbox check (exploratory, not credited): set the region to **US · Opt-out** and toggle **GPC = true**, then watch the Audit Log. Expected: marketing tags flip to BLOCKED and the "GPC Signal Honored" badge appears — the consent state on the bus overriding the tags, in miniature. Then reset consent and repeat in **EU/EEA · Opt-in**: the banner blocks before any decision.

@@text
## Sources & check date

Checked **2026-12-21**. Google Tag Manager and Consent Mode v2 documentation (dataLayer, tags, triggers, consent triggers). GTM and Consent Mode behaviour change with Google releases — re-check current GTM/Consent Mode documentation before relying on a trigger or signal detail.
