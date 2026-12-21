@@lesson eng3_consent_mode_v2 Google Consent Mode v2 & Revocation
@@concepts consent-mode, gtag, google, revocation

@@objectives
- Dispatch the default-denied Consent Mode v2 payload before any Google tag loads, and map booleans to the four signals at the boundary.
- Treat the category-to-signal mapping as a per-site teaching convention, with ad_user_data as a distinct decision not implied by marketing.
- Handle revocation as a first-class update through one code path, and test Consent Mode behaviour without hitting real Google endpoints.

@@text
Consent Mode v2 is Google's protocol for making Google tags (gtag.js, Google Ads, GA4, Floodlight) respect consent *without* blocking the script download. It is a signal layer, not a legal requirement in itself: whether a given Google property must use it is a Google-policy question (check the current Google documentation for your property), and this course teaches the default-denied baseline for EEA/UK traffic as its house convention. With the signals set, denied tags fall back to cookieless pings and modeled conversions rather than firing with storage.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Booleans are your state; strings are Google's wire format.** Never let a boolean reach gtag — map at the boundary:

```javascript
const toSignal = (granted) => (granted === true ? "granted" : "denied");
console.log(toSignal(true), toSignal(false), toSignal(undefined));
// fail-closed: anything that is not exactly true is denied
```

**2. The load-bearing default.** This object must be dispatched *before* any Google tag loads:

```javascript
const defaultDenied = {
  ad_storage: "denied",
  analytics_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};
console.log(Object.keys(defaultDenied).length, "signals, all denied");
```

**3. Partial consent maps category booleans onto four signals — with `ad_user_data` kept distinct.** In this scenario, `ad_storage` and `ad_personalization` follow `marketing`, `analytics_storage` follows `analytics`, and `ad_user_data` follows its own `adUserData` choice (sending user-provided data such as an email for enhanced conversions is a separate purpose, not implied by a marketing toggle). This two-plus-one shorthand is a *teaching convention for this scenario only* — real CMPs map each signal from its own purpose decision, and a site may grant `marketing` while denying `ad_user_data`:

```javascript
const map = (b) => (b ? "granted" : "denied");
const partial = { analytics: true, marketing: false, adUserData: false };
const payload = {
  ad_storage: map(partial.marketing),
  ad_user_data: map(partial.adUserData),
  ad_personalization: map(partial.marketing),
  analytics_storage: map(partial.analytics),
};
console.log(payload);
```

**4. The dispatcher returns a deterministic triple** — that's what your audit log asserts on:

```javascript
function consentModeUpdate(action) {
  const allDenied = { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const allGranted = { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" };
  const payload = action === "accept-all" ? allGranted : allDenied;
  return ["consent", "update", payload];
}
console.log(consentModeUpdate("reject-all")[0], consentModeUpdate("reject-all")[1]);
```

**5. Revocation is just another update.** The same function serves accept, reject, and revoke — one code path, one log shape:

```javascript
const log = [];
function dispatch(action) { log.push(["consent", "update", action]); }
dispatch("accept-all"); dispatch("reject-all"); dispatch("revoke");
console.log("transitions logged:", log.length, "- identical shape each time");
```

**6. Returning users: the grace window.** wait_for_update buys your banner time to read persisted consent before tags act:

```javascript
const persisted = { analytics_storage: "granted" }; // read from localStorage on return visits
const waitMs = 500;
const tagsFired = [];
console.log("tags held, waiting up to", waitMs, "ms for persisted state...");
// simulate the grace window elapsing synchronously:
const graceElapsed = true;
if (graceElapsed) tagsFired.push(...Object.entries(persisted));
console.log("grace window elapsed; signals applied:", tagsFired);
```

## The four signals

Consent Mode v2 manages four consent states, each `granted` or `denied`:
- **ad_storage** — cookies for advertising (Ads, DoubleClick, remarketing lists)
- **analytics_storage** — cookies for analytics (GA4, Google Analytics)
- **ad_user_data** — sending user-provided data (e.g., email for enhanced conversions) to Google for ads. Distinct from `ad_storage`/`ad_personalization`: sending user data is its own decision, not implied by a marketing grant.
- **ad_personalization** — personalized ads/remarketing

## The category-to-signal mapping is a convention, not a rule

The four signals above are Google's wire vocabulary. Your banner uses the course's four categories (`essential`, `functional`, `analytics`, `marketing`, eng1/eng2) — Consent Mode has no `functional` or `essential` signal. Any mapping from categories to signals is therefore a *teaching convention you choose per site and scenario*, not a Consent Mode rule: nothing in the protocol says "marketing means all three ad signals". In particular, **`ad_user_data` is distinct**: it governs sending user-provided data to Google, and a user can grant ad storage/personalization while withholding it. The exercises in this lesson use the simple mapping in example 3 (`ad_storage`/`ad_personalization` ← `marketing`, `analytics_storage` ← `analytics`, `ad_user_data` ← its own input) only so the dispatcher stays testable; a production CMP records each signal's decision separately.

Default state must be **denied** for all four before any user action (in EU). The pattern:

```js
const gtag = (...args) => console.log('gtag →', ...args); // stand-in for the real gtag function
gtag('consent', 'default', {
  ad_storage: 'denied',
  analytics_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  wait_for_update: 500 // ms to wait for an update before firing
});
```

On user action:

```js
const gtag = (...args) => console.log('gtag →', ...args); // stand-in for the real gtag function
gtag('consent', 'update', {
  ad_storage: 'granted',
  analytics_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted'
});
```

## Why "default denied" is the load-bearing line

If you never set a default, tags may fire with browser-default behavior — which in EU means cookies before consent. Setting all four to `denied` *before* gtag loads any tag is what makes the whole stack compliant. The `wait_for_update` window gives your banner time to read persisted state and fire an immediate `update` if consent already exists (returning user).

## Revocation is a first-class event

Withdrawing consent is not "delete cookies" — it is an `update` back to `denied` plus local state cleanup. Google tags then stop setting cookies and (for GA4) fall back to cookieless pings / modeled data. Your persistent preferences trigger (Lab 's floating icon) must dispatch the same `update` path as the banner, so there is exactly **one** code path that mutates consent — the single-source-of-truth rule.

## Interaction with your blocking layer

Consent Mode does NOT replace prior blocking for *non-Google* trackers. The full stack:
1. Banner state → consent object (your schema).
2. Your loader promotes non-Google tags (text/plain pattern).
3. Consent Mode `update` handles Google properties.
4. GPC check (Lab ) can force everything to denied regardless of UI.
5. Audit log records every transition with timestamps.

## Testing Consent Mode without Google

You can't always hit real Google endpoints in a sandbox — so simulate: your Lab 7 audit log watches for `gtag('consent','update')` calls and asserts the four signals match the user's action. The skill that transfers: **every consent transition must produce a deterministic, logged signal dispatch.**

@@quiz
What is the required default consent state for Google tags before any user action in the EU?
* All four signals (ad_storage, analytics_storage, ad_user_data, ad_personalization) denied
- All four granted
- Only ad_storage denied
- No default needed if the banner blocks the script
? Default-denied is the load-bearing line of Consent Mode v2; without it Google tags may set cookies pre-consent.

@@quiz
What does wait_for_update: 500 do?
* Gives the page 500ms to read persisted consent and fire an update before tags act
- Delays page load by 500ms
- Sets a cookie expiry
- Throttles gtag calls
? It's a grace window for returning users whose persisted consent arrives slightly after tag initialization.

@@quiz
A user revokes consent after having granted it. The correct engineering response is:
* Fire gtag('consent','update') back to denied AND clean local state through the same single code path
- Only delete the cookie
- Only hide the banner
- Reload the page and hope
? Revocation is a state transition like any other: one code path, logged, dispatched to Google and to your loader.

@@drill
Write the gtag call (object form) that sets all four Consent Mode v2 signals to denied as the page default.
= gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
= gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
? The four signals, all denied, via the 'default' consent command.

@@flashcards
ad_storage :: Consent Mode signal — advertising cookies (Ads/DoubleClick)
analytics_storage :: Consent Mode signal — analytics cookies (GA4)
ad_user_data :: Consent Mode signal — user-provided data to Google for ads; distinct decision, not implied by marketing
ad_personalization :: Consent Mode signal — personalized ads/remarketing
default denied :: the pre-consent baseline; set before any tag fires
wait_for_update :: ms grace window for persisted-consent updates on return visits
update command :: gtag('consent','update',{...}) — the grant/revoke dispatch
Cookieless ping :: GA4 fallback when analytics_storage is denied — modeled, not identified

@@exercise Warm-up: Map a boolean to a signal
Consent Mode signals are the strings `'granted'` and `'denied'` — never booleans. Write `toSignal(granted)` that returns `'granted'` when the input is exactly `true`, and `'denied'` otherwise.
@@starter
function toSignal(granted) {
  throw new Error("TODO: implement toSignal");
}
@@tests
check(toSignal(true), "granted", "true maps to granted");
check(toSignal(false), "denied", "false maps to denied");
check(toSignal(undefined), "denied", "missing consent denies (fail-closed)");
check(toSignal(0), "denied", "falsy denies");
@@hint
`granted === true ? "granted" : "denied"` — or a ternary on `granted === true`. Fail-closed means anything not-true is denied.
@@solution
function toSignal(granted) {
  return granted === true ? "granted" : "denied";
}
@@exercise Warm-up: Build the default-denied payload
The load-bearing line of Consent Mode v2: all four signals denied *before* any tag fires. Write `defaultDeniedPayload()` that returns the object `{ ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }`.
@@starter
function defaultDeniedPayload() {
  throw new Error("TODO: implement defaultDeniedPayload");
}
@@tests
const p = defaultDeniedPayload();
check(p.ad_storage, "denied", "ad_storage denied");
check(p.analytics_storage, "denied", "analytics_storage denied");
check(p.ad_user_data, "denied", "ad_user_data denied");
check(p.ad_personalization, "denied", "ad_personalization denied");
check(Object.keys(p).length, 4, "exactly four signals");
@@hint
Return an object literal with all four keys set to the string `'denied'`. The capstone reuses this shape for every action.
@@solution
function defaultDeniedPayload() {
  return { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
}
@@exercise Write a Consent Mode dispatcher
Write `consentModeUpdate(action)` that returns the gtag-style args array `[command, subtype, payload]` for a user action. `action` is `'accept-all'`, `'reject-all'`, or an object `{ analytics: boolean, marketing: boolean, adUserData: boolean }` — the object form is this course's teaching-convention mapping (see "The category-to-signal mapping is a convention"), scenario-specific, not a protocol rule. Rules: `'accept-all'` → `['consent', 'update', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' }]`. `'reject-all'` → all four `'denied'`. Object form → `ad_storage`/`ad_personalization` follow `marketing`, `analytics_storage` follows `analytics`, and `ad_user_data` follows `adUserData` — its own input, never copied from `marketing` (each mapped to 'granted'/'denied').
@@starter
function consentModeUpdate(action) {
  throw new Error("TODO: consentModeUpdate");
}
@@tests
const acc = consentModeUpdate('accept-all');
check(acc[0], 'consent', "command");
check(acc[1], 'update', "subtype");
check(acc[2].ad_storage, 'granted', "accept ad_storage");
check(acc[2].ad_personalization, 'granted', "accept ad_personalization");
const rej = consentModeUpdate('reject-all');
check(rej[2].analytics_storage, 'denied', "reject analytics_storage");
check(rej[2].ad_user_data, 'denied', "reject ad_user_data");
const partial = consentModeUpdate({ analytics: true, marketing: false, adUserData: false });
check(partial[2].analytics_storage, 'granted', "partial analytics granted");
check(partial[2].ad_storage, 'denied', "partial marketing denied");
check(partial[2].ad_personalization, 'denied', "partial personalization denied");
check(partial[2].ad_user_data, 'denied', "partial ad_user_data denied");
const split = consentModeUpdate({ analytics: false, marketing: true, adUserData: false });
check(split[2].ad_storage, 'granted', "split marketing granted");
check(split[2].ad_user_data, 'denied', "split ad_user_data distinct from marketing");
@@hint
Build a payload object with a helper that maps boolean → 'granted'/'denied', then return the triple.
@@solution
function consentModeUpdate(action) {
  const map = (b) => (b ? 'granted' : 'denied');
  let payload;
  if (action === 'accept-all') {
    payload = { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
  } else if (action === 'reject-all') {
    payload = { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  } else {
    payload = {
      ad_storage: map(action.marketing),
      analytics_storage: map(action.analytics),
      ad_user_data: map(action.adUserData),
      ad_personalization: map(action.marketing),
    };
  }
  return ['consent', 'update', payload];
}

@@text
## Sources & check date

Checked **2026-12-21**. Google Consent Mode v2 documentation (gtag.js consent signals). Whether a given Google property must use Consent Mode is a Google-policy question — **check the current Google documentation** for your property; the default-denied EEA/UK baseline and the category-to-signal mapping taught here are course conventions, not protocol rules.
