@@lesson eng3_consent_mode_v2 Google Consent Mode v2 & Revocation
@@concepts consent-mode, gtag, google, revocation

@@objectives
- Dispatch the default-denied Consent Mode v2 payload before any Google tag loads, and map booleans to the four signals at the boundary.
- Treat the category-to-signal mapping as a per-site teaching convention, with ad_user_data as a distinct decision not implied by marketing.
- Handle revocation as a first-class update through one code path, and test Consent Mode behaviour without hitting real Google endpoints.

@@text
Consent Mode v2 is Google's protocol for making Google tags (gtag.js, Google Ads, GA4, Floodlight) respect consent *without* blocking the script download. It is a signal layer, not a legal requirement in itself: whether a given Google property must use it is a Google-policy question (check the current Google documentation for your property), and this course teaches the default-denied baseline for EEA/UK traffic as its house convention. With the signals set, denied tags fall back to cookieless pings and modeled conversions rather than firing with storage.

## Prerequisites
- Required: eng1 (prior blocking for non-Google tags) and eng2 (the consent receipt this dispatcher translates).
- Optional: law1 (why EEA/UK traffic defaults to denied). Google's current Consent Mode documentation is the external authority — see the Sources footer.

## Why it matters
If no `default` is dispatched before gtag.js loads, Google tags fall back to browser-default behaviour and can set cookies before any consent. In Lab 7's sandbox wiring that leak is visible as Google traffic in the Audit Log with no preceding default. The default-denied line is load-bearing because it is the only thing standing between page load and pre-consent cookie writes.

**Named misconceptions.** "Consent Mode replaces prior blocking" — wrong: it governs Google's *signals*; non-Google trackers still need eng1's blocking, and even Google tags are safer behind it. "`ad_user_data` follows `marketing`" — wrong: sending user-provided data to Google is its own decision in this lesson's mapping. "Revocation means deleting the cookie" — wrong: revocation is a fresh `update` back to denied through the same code path, plus local cleanup.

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
const map = (b) => (b === true ? "granted" : "denied");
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

Withdrawing consent is not "delete cookies" — it is an `update` back to `denied` plus local state cleanup. Google tags then stop setting cookies and (for GA4) fall back to cookieless pings / modeled data. Your persistent preferences trigger (Lab 7's floating icon) must dispatch the same `update` path as the banner, so there is exactly **one** code path that mutates consent — the single-source-of-truth rule.

## Interaction with your blocking layer

Consent Mode does NOT replace prior blocking for *non-Google* trackers. The full stack:
1. Banner state → consent object (your schema).
2. Your loader promotes non-Google tags (text/plain pattern).
3. Consent Mode `update` handles Google properties.
4. GPC check (Lab 6) can force everything to denied regardless of UI.
5. Audit log records every transition with timestamps.

## Testing Consent Mode without Google

You can't always hit real Google endpoints in a sandbox — so simulate: your Lab 7 audit log watches for `gtag('consent','update')` calls and asserts the four signals match the user's action. The skill that transfers: **every consent transition must produce a deterministic, logged signal dispatch.**

@@quiz
What is the required default consent state for Google tags before any user action in the EU?
* All four signals (ad_storage, analytics_storage, ad_user_data, ad_personalization) denied
- All four granted
- Only ad_storage denied
- No default needed if the banner blocks the script
? All four must be denied before any tag loads, or Google tags may set cookies pre-consent. "All four granted" inverts the opt-in baseline. "Only ad_storage denied" leaves analytics and user-data signals open — a partial default is not a default. "No default needed if the banner blocks the script" confuses eng1 blocking (code) with the Consent Mode signal layer; the two are complementary, not substitutes.

@@quiz
What does wait_for_update: 500 do?
* Gives the page 500ms to read persisted consent and fire an update before tags act
- Delays page load by 500ms
- Sets a cookie expiry
- Throttles gtag calls
? `wait_for_update` buys the banner time to read persisted consent and fire an `update` before tags act. "Delays page load by 500ms" mistakes a tag-initialisation grace window for a page-load delay. "Sets a cookie expiry" confuses it with `Max-Age`. "Throttles gtag calls" invents a rate-limit role it does not have.

@@quiz
A user revokes consent after having granted it. The correct engineering response is:
* Fire gtag('consent','update') back to denied AND clean local state through the same single code path
- Only delete the cookie
- Only hide the banner
- Reload the page and hope
? Revocation is an `update` back to denied through the same single code path as granting, plus local state cleanup. "Only delete the cookie" leaves the signal granted, so Google keeps treating the user as opted in. "Only hide the banner" changes the UI, not the consent state. "Reload the page and hope" is not a mechanism — state must be dispatched, not wished away.

@@drill
Write the gtag call (object form) that sets all four Consent Mode v2 signals to denied as the page default.
= gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
= gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
? The default command sets all four signals to denied before any tag fires. Omitting one signal leaves it at browser default (the failure this drill tests); using `update` instead of `default` is the wrong command for the pre-action baseline; granting any signal in a default is the inverted baseline. The two accepted answers differ only in whitespace.

@@flashcards
A visitor grants analytics but rejects advertising cookies. Which signal must stay denied, and what does it govern? :: ad_storage must stay denied: it controls advertising cookies for Ads/DoubleClick. Mapping a split decision onto one 'marketing' boolean would grant advertising storage the visitor rejected — each signal follows its own decision.
GA4 must be blocked until analytics is granted, but the analytics toggle is off and ad signals are granted. Which signal controls GA4, and what does it govern? :: analytics_storage controls GA4 analytics cookies. It is independent of ad_storage: granting ads while analytics is denied must still deny analytics_storage, or GA4 writes cookies on a decision the visitor never gave.
Marketing consent alone does not imply sending user-provided data to Google for ads. Which distinct decision controls that? :: ad_user_data — its own decision for transmitting user-provided data to Google for ads, never copied from the marketing flag. Copying marketing onto ad_user_data sends personal data Google was never told it may receive.
Personalized ads and remarketing need their own switch, separate from basic ad storage. Which signal is that? :: ad_personalization: personalized ads and remarketing are gated separately from ad_storage. A visitor can allow basic ad storage while denying personalization — one switch for both would erase that choice.
Before any tag fires and before any choice, the pre-consent baseline must be set. What is it, and when? :: The pre-consent baseline is all four signals denied, dispatched as gtag('consent', 'default', ...) before any Google tag loads. A late or partial default leaves a window where tags fall back to browser defaults and set cookies pre-consent.
A returning visitor's persisted consent must update before tags fire, but there is a grace window. Which setting controls that window in milliseconds? :: wait_for_update (e.g. 500 ms): it buys the banner time to read persisted consent and fire an update before tags act. It is a tag-initialisation grace window, not a page-load delay or a cookie expiry.
After a real choice, you must dispatch the new granted/denied state to tags. Which gtag command does that, including on revocation? :: gtag('consent', 'update', { ... }) — the grant/revoke dispatch. Revocation is an update back to denied through the same single code path as granting, plus local cleanup; deleting cookies alone is not revocation.
Analytics is denied, but GA4 still wants modeled, non-identified measurement. What fallback is that? :: Consent Mode's cookieless, modeled fallback: denied tags fall back to cookieless pings and modeled conversions rather than firing with storage. Measurement continues without identifiers — it does not mean GA4 may set cookies anyway.

@@text
## Worked example — a split decision that must stay split

The load-bearing fact changed from runnable block 3: the user grants `marketing` but *withholds* `adUserData`. A dispatcher that copies the marketing flag onto every ad signal would send user data Google was never told it may receive.

```javascript
const toSignal = (b) => (b === true ? "granted" : "denied");
const decision = { analytics: true, marketing: true, adUserData: false };
const payload = {
  ad_storage: toSignal(decision.marketing),           // granted
  analytics_storage: toSignal(decision.analytics),    // granted
  ad_personalization: toSignal(decision.marketing),   // granted
  ad_user_data: toSignal(decision.adUserData),        // denied — NOT copied from marketing
};
console.log(payload);
// Trace: three grants, one denial. The denial is the decision the user actually made.
```

Consequence: the first exercise isolates just the boolean-to-string mapping. The capstone exercise keeps `ad_user_data` on its own input; the final exercise below audits *ordering* — a correct payload dispatched after a tag load still leaks.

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
Tier 1 — concept: Google's wire format is strings, not booleans, and anything that is not an explicit approval must fail closed.
Tier 2 — approach: split on whether the input is exactly an approval; every other value (denial, missing, falsy, truthy-but-not-an-approval) takes the same denied branch.
Tier 3 — code: `return granted === true ? "granted" : "denied";` — the strict test is what makes the fail-closed branch cover `undefined` and `0`.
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
Tier 1 — concept: the pre-consent baseline must deny every signal Google can act on, not just the ones you remember.
Tier 2 — approach: enumerate the four signals from the lesson and give each the same denied state, then count the keys to catch a forgotten one.
Tier 3 — code: `return { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };` — the capstone reuses this shape for every action.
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
Tier 1 — concept: one dispatcher must serve accept, reject, partial and revocation actions without inventing a second code path.
Tier 2 — approach: split on the action shape first — the two all-or-nothing actions, then the per-category object — and map each decision onto its own signal(s), keeping `ad_user_data` on its own input rather than copying the marketing decision.
Tier 3 — code: build `payload` per branch with a `map = (b) => (b === true ? 'granted' : 'denied')` helper, then `return ['consent', 'update', payload];`.
@@solution
function consentModeUpdate(action) {
  const map = (b) => (b === true ? 'granted' : 'denied');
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

@@exercise Debug the dispatch order
A correct payload dispatched in the wrong order still leaks: if a Google tag loads before the `default` is dispatched, it falls back to browser defaults, and an `update` before any `default` has no baseline to update. Write `auditDispatch(sequence)` where `sequence` is an array of `{ kind: "default" | "load" | "update" }` in dispatch order. Return an array of violation strings, in the order encountered: `"default-after-load"` when a load occurs before the first default; `"update-before-default"` when an update occurs before the first default; `"double-default"` when a second default occurs. A well-formed sequence (default, then loads and updates, including a revocation update) returns `[]`.
@@starter
function auditDispatch(sequence) {
  throw new Error("TODO: auditDispatch");
}
@@tests
check(auditDispatch([{ kind: "default" }, { kind: "load" }, { kind: "update" }, { kind: "update" }]), [], "default first, then loads and a revocation update: no violations");
check(auditDispatch([{ kind: "load" }, { kind: "default" }]), ["default-after-load"], "load before default leaks pre-consent — the default must be first");
check(auditDispatch([{ kind: "update" }, { kind: "default" }]), ["update-before-default"], "update with no baseline to update");
check(auditDispatch([{ kind: "default" }, { kind: "default" }]), ["double-default"], "a second default resets the baseline");
check(auditDispatch([{ kind: "load" }, { kind: "update" }, { kind: "default" }]), ["default-after-load", "update-before-default"], "violations reported in encounter order");
@@hint
Tier 1 — concept: Consent Mode is a sequence, not a set of payloads — the baseline must exist before anything that acts on it.
Tier 2 — approach: walk the sequence once, remembering whether a default has been seen yet; judge each load and update against that fact, and flag a default that repeats.
Tier 3 — code: track `let seenDefault = false;` and push the matching string when `kind === "load" && !seenDefault`, `kind === "update" && !seenDefault`, or `kind === "default" && seenDefault` (otherwise set `seenDefault = true`).
@@solution
function auditDispatch(sequence) {
  const violations = [];
  let seenDefault = false;
  for (const step of sequence) {
    if (step.kind === "load" && !seenDefault) violations.push("default-after-load");
    else if (step.kind === "update" && !seenDefault) violations.push("update-before-default");
    else if (step.kind === "default") {
      if (seenDefault) violations.push("double-default");
      else seenDefault = true;
    }
  }
  return violations;
}


@@text
## Try it, then Lab 7

Next: **Lab 7 — Google Consent Mode v2 & Revocation** wires a dispatcher like this lesson's capstone into the sandbox's Accept/Reject buttons and asserts the Audit Log traffic.

Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in** and open the Audit Log before deciding. Expected: the baseline is denied (cookieless behaviour) until you accept; revoking dispatches denied again through the same path — a dispatch-order audit like the final exercise would flag any load before the default.

@@text
## Sources & check date

Checked **2026-12-21**. Google Consent Mode v2 documentation (gtag.js consent signals). Whether a given Google property must use Consent Mode is a Google-policy question — **check the current Google documentation** for your property; the default-denied EEA/UK baseline and the category-to-signal mapping taught here are course conventions, not protocol rules.
