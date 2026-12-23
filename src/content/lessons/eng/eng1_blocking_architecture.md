@@lesson eng1_blocking_architecture Blocking Architecture: type=text/plain, Categories & GTM Consent
@@concepts blocking, gtm, architecture

@@objectives
- Explain the type="text/plain" + data-src blocking pattern — as a house convention with no unfetch guarantee — and why blocked means 'never ran'.
- Apply the canonical category model (essential, functional, analytics, marketing) and promote scripts only when consent[category] is true.
- Use GTM as a blocking layer while keeping prior blocking for non-Google tags, and handle revocation honestly after promotion.

@@text
This is the hardest engineering problem in the whole domain: **a script you never execute cannot fire — but a script the browser has already downloaded and parsed can.** Blocking architecture is about making "blocked" mean *never ran*, provably.

## Prerequisites
- Required: web1–web5 (what a cookie and a request are, and how storage leaks before consent) and eng1's own opening examples.
- Optional: law1 (why prior consent, not notice, is the EU/UK posture). The engineering in this lesson stands alone without it.

## Why it matters
A marketing script placed in the initial HTML with a plain `src` fires before the banner is even visible. In DevTools → Network that request is timestamped *before* any click, and once the beacon is sent, revocation cannot recall it. Prior blocking exists so "blocked" means the request never happened, not that a popup covered it.

**Named misconceptions.** "A `text/plain` script still downloads and runs, just quietly" — wrong: the browser treats a non-JavaScript `type` as a data block, not executable code; that is the whole mechanism. "`src` on a `text/plain` tag is equally inert" — not relied on: this course's house convention is `data-src`, because relying on that parser behaviour across browsers and optimizers is fragile. "Revocation undoes a fired beacon" — wrong: revocation stops *future* fires only, which is why prior blocking, not revocation, is the control that matters.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The browser only executes JavaScript MIME types.** That one fact is the entire blocking architecture:

```javascript
const blocked = { type: "text/plain", dataset: { category: "marketing" } };
const live = { type: "text/javascript", src: "https://analytics.example/lib.js" };
const willExecute = (s) => s.type === "text/javascript";
console.log("blocked tag executes?", willExecute(blocked));
console.log("promoted tag executes?", willExecute(live));
```

**2. Promotion** — the consent-gated swap that activates a blocked tag. Note it returns a NEW object:

```javascript
function promote(script) {
  const out = { ...script };
  out.type = "text/javascript";
  out.src = out.dataset.src; // data-src -> src
  delete out.dataset;
  return out;
}
const blocked = { type: "text/plain", dataset: { src: "https://analytics.example/lib.js" } };
console.log(promote(blocked));
```

**3. Idempotency.** Double-promoting must not double-fire beacons — guard with a fired-set:

```javascript
const fired = new Set();
function loadOnce(url) {
  if (fired.has(url)) return "already fired";
  fired.add(url);
  return "loading";
}
console.log(loadOnce("ga.js"), loadOnce("ga.js"));
```

**4. The category filter** — the 1:1 mapping between consent state and actual tags:

```javascript
const tags = [{ category: "essential" }, { category: "analytics" }, { category: "marketing" }];
const consent = { essential: true, analytics: false, marketing: false };
const approved = tags.filter((t) => consent[t.category] === true);
console.log("approved:", approved.map((t) => t.category));
```

**5. Revocation removes the node — but cannot un-send a beacon.** Networks are one-way; that is why *prior* blocking is the whole point:

```javascript
const requests = [];
const fire = () => requests.push("beacon");
fire(); // already sent
console.log("after revoke, requests in flight:", requests.length, "- you cannot recall it");
console.log("prior blocking prevents the fire; revocation prevents FUTURE fires.");
```

**6. The cold-load audit, simulated.** Zero non-essential requests before any interaction:

```javascript
const head = [
  { type: "text/javascript", category: "essential" },
  { type: "text/plain", category: "analytics" },
  { type: "text/plain", category: "marketing" },
];
console.log("requests on cold load:", head.filter((t) => t.type === "text/javascript").length, "(essential only)");
```

## The type="text/plain" pattern

The browser does not execute a `<script>` whose `type` is not a JavaScript MIME type. So the standard pattern is:

1. Render every non-essential tracker as `<script type="text/plain" data-category="marketing" data-src="https://...">` — a data block the browser does not execute.
2. Keep the real URL in `data-src` (not `src`) as this course's house convention. A `src` on a non-executable script is not *supposed* to fetch in a spec-conforming browser, but do not rely on that guarantee across browsers, optimizers, or future parsers — `data-src` is the inert, auditable choice, and auditors flag a `src` even where it would not have fetched.
3. On consent, the loader promotes approved tags: set `type` back to `text/javascript` (or remove the attribute), copy `data-src` → `src`, and append/replace the node. Only then does the request fire.

Critical details that separate production-grade from demo-grade:
- **No preconnect/preload hints** for blocked domains in the initial HTML.
- **The promotion must be idempotent** — double-promoting must not double-fire beacons (guard with a `data-fired` flag or a Set of loaded URLs).
- **Revocation must remove the node** AND ideally abort in-flight requests (you can't un-send a beacon — which is why *prior* blocking is the whole point).
- **CSP interplay**: if your CSP allowlists the tracker domain, promotion works without CSP changes; if not, promotion silently fails. Audit both layers.

## Category model

Every blocked tag carries a `data-category` from one fixed taxonomy used across this course: `essential`, `functional`, `analytics`, `marketing`. That is the house vocabulary for UI toggles, consent state, and tags — not a list the law mandates, and not Google's wire vocabulary. Google Consent Mode v2 signals (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`, eng3) are a separate layer mapped from these categories by convention; do not add a `personalization` *category* for them. The consent object maps categories → boolean. The loader filters tags by category. This 1:1 mapping between *UI toggles*, *consent state*, and *actual tags* is the invariant every audit checks — Lab 3's registry exercise is the same idea at data level.

## GTM as a blocking layer

Google Tag Manager complicates the picture: GTM itself is a script that loads *everything*. Two architectures:
- **CMP-before-GTM**: your banner blocks the GTM container script entirely until consent (GTM loads as text/plain). Clean, but GTM's own consent API is then unused.
- **GTM Consent Mode**: GTM loads, but its internal tags are consent-gated via `gtag('consent', ...)` and consent states. Tags with missing consent don't fire *if* they're configured to require it.

Production CMPs usually combine: prior blocking at the network layer (text/plain) *and* Consent Mode v2 for Google properties (Lesson eng3). Belt and suspenders — because GTM containers are often edited by marketers who don't know the consent rules.

## Verification mindset

Your own audit checklist for blocking:
1. Load the page cold, no interaction → Network tab shows **zero** requests to non-essential domains.
2. Click Accept → only approved domains appear, once each.
3. Click Reject → nothing appears; reload → still nothing (state persisted).
4. Revoke → nodes removed; any *new* navigation re-blocks.
5. Disable JS entirely → no tracker can fire at all (the ultimate guarantee; also why some regulated sites server-side gate).

@@quiz
Why must a blocked tracker's URL live in `data-src` and not `src`?
* data-src is the inert house convention: a src on a non-executable script is not supposed to fetch, but relying on that across browsers and optimizers is fragile — data-src makes "no request" auditable
- src is case-sensitive
- data-src is required by GDPR
- It doesn't matter; both are equally inert
? `data-src` is the inert house convention: it removes the ambiguity of whether a `src` on a non-executable tag might be fetched by some parser or optimizer. The other options fail differently: `src` is not case-sensitive in any relevant sense (wrong layer); GDPR does not mandate the attribute name (wrong authority); and "it doesn't matter" destroys the auditability that is the point of prior blocking.

@@quiz
You promote a marketing script after Accept, then the user revokes consent. What is the honest engineering answer about the beacon that already fired?
* You can remove the node and block future fires, but you cannot un-send a beacon — which is why prior blocking matters
- Revocation deletes the beacon from the user's device
- The browser recalls the request
- Revocation is retroactive by law
? Networks are one-way: you can remove the node and block future fires, but you cannot un-send a beacon. "Revocation deletes the beacon from the user's device" confuses local teardown with recalling a sent request. "The browser recalls the request" invents a browser feature that does not exist. "Retroactive by law" mistakes the legal duty to stop future processing for a technical undo.

@@quiz
In a GTM Consent Mode architecture, why do production CMPs often keep prior-blocking anyway?
* GTM containers get edited by marketers who may add tags without consent gating — network-layer blocking is the invariant that survives container edits
- GTM cannot be blocked
- Google requires it
- It reduces page weight
? Container edits are the failure mode: a marketer can add an ungated tag and Consent Mode alone would then fire it. "GTM cannot be blocked" is false — the container script itself can ship as `text/plain`. "Google requires it" invents a requirement; Google requires Consent Mode, not your blocking layer. "It reduces page weight" reverses the trade-off: prior blocking usually *adds* loader code.

@@drill
Write the data attribute pair that (a) classifies a script as marketing and (b) holds its real URL without triggering a fetch.
= data-category="marketing" data-src="https://example.com/pixel.js"
= data-category=marketing data-src=https://example.com/pixel.js
? The pair is `data-category` (which consent decision gates this tag) plus `data-src` (the real URL held inert until promotion). A partial answer using only `src` fails the stem: that triggers the fetch the pattern exists to prevent. Unquoted values are legal HTML, so the second accepted answer differs only in quoting — the attribute *names* are what must be exact.

@@flashcards
A marketing script must sit in the page without executing until consent. Which inert type makes the browser treat it as a data block, not code? :: Use type="text/plain": the browser treats a non-JavaScript type as a data block, not executable code. That inertness is the whole mechanism — the script is present for auditability but cannot run, request or set cookies.
You keep the real tracker URL in an attribute until promotion rather than relying on src never being fetched. Which house-convention attribute holds it? :: data-src — this course's house convention. A src on a non-executable script is not supposed to fetch in a spec-conforming browser, but relying on that across browsers and optimizers is fragile; data-src makes 'no request' auditable and is what auditors expect.
Consent is granted, so an inert tag must finally execute. What is that activation step, and what does it change? :: Promotion: copy data-src to src, restore type to text/javascript (or remove the attribute), and append/replace the node. Only then does the request fire — activation is a deliberate state change, not a side effect of rendering.
A promoted tag fires twice because the loader ran twice. What property should the loader have to prevent double-firing? :: Idempotence: a promoted tag must be marked or de-duplicated so a second loader run cannot promote it again. Double-firing double-counts conversions and can re-fire after revocation, so the guard belongs in the loader, not in hope.
UI toggles, consent state and individual tags must share one taxonomy link. Which attribute ties them together? :: data-category: one fixed taxonomy (essential, functional, analytics, marketing) used identically in the UI toggles, the consent object and the tag markup. Audits check the 1:1 mapping between toggle, state and actual tag — a taxonomy drift is a finding.
Tags live inside a loaded GTM container, so gtag consent updates must gate them. Which mechanism does that? :: gtag('consent', 'update', ...) gates tags inside a loaded container: the update changes the signals already-loaded Google tags evaluate, so a later choice propagates without reloading the container.
You must guarantee a beacon never fires before consent. Which architecture is the only way, and why? :: Execution-blocking before first paint — inert type="text/plain" plus data-src, or server-side DROP — is the only way to guarantee it. CSS hiding, lazy loading and post-load deletion all let the request fire first; a guarantee requires the code never to run before the decision.
Before any user interaction, the Network tab must show zero non-essential requests. What audit is that, and what does it prove? :: The pre-consent Network audit: zero non-essential requests before any interaction proves execution-blocking actually works. Banner UI claims prove nothing — executed network traffic is what audits judge.

@@text
## Worked example — promote only what consent actually grants, twice

Trace this by hand before the first exercise. The input changes one load-bearing fact from the runnable blocks above: a `functional` tag whose category is *missing* from consent, and a second call on the same input.

```javascript
const tags = [
  { id: "ga4", category: "analytics", src: "https://www.googletagmanager.com/gtm.js?id=GTM-XXXX", fired: false },
  { id: "meta", category: "marketing", src: "https://connect.facebook.net/signals/config.js", fired: false },
  { id: "chat", category: "functional", src: "https://chat.example/widget.js", fired: false },
];
const consent = { analytics: true, marketing: false }; // no `functional` key at all
const promoted = tags.filter((t) => consent[t.category] === true && !t.fired);
console.log("promote:", promoted.map((t) => t.id)); // ["ga4"] only
// 1. ga4: consent.analytics === true -> promote.
// 2. meta: consent.marketing === false -> stay inert.
// 3. chat: consent.functional is undefined -> strict check fails -> stay inert (missing is not consent).
// 4. Run the filter again on the same `tags`: `!t.fired` is still true, so guard
//    promotion with a fired-set / data-fired flag, or the second call double-fires.
```

Consequence: a truthy-but-not-`true` value (say `"yes"` from a sloppy form handler) and a missing key both fail the strict check — fail-closed is the point. The first exercise isolates just that predicate; the final exercise below makes the second-call race explicit.

@@exercise Warm-up: Is this category approved?
The promoter's core predicate: a tag fires only when its category is explicitly `true` in the consent object. Write `isApproved(consent, category)` that returns `true` only when `consent[category] === true` — `false`, `undefined`, and missing keys must all return `false`.
@@starter
function isApproved(consent, category) {
  throw new Error("TODO: implement isApproved");
}
@@tests
check(isApproved({ analytics: true }, "analytics"), true, "approved category fires");
check(isApproved({ analytics: true }, "marketing"), false, "unapproved category blocked");
check(isApproved({ analytics: false }, "analytics"), false, "explicit false blocked");
check(isApproved({}, "functional"), false, "missing key blocked");
check(isApproved({ analytics: "yes" }, "analytics"), false, "truthy but not true is blocked");
@@hint
Tier 1 — concept: consent must be an explicit affirmative act for this category; anything short of that is not consent.
Tier 2 — approach: split the cases by what the stored value actually is — explicit approval, explicit denial, absent, and truthy-but-not-an-approval — and decide which of those may fire.
Tier 3 — code: `return consent[category] === true;` — the strict check is what rejects `"yes"` and a missing key in one line.
@@solution
function isApproved(consent, category) {
  return consent[category] === true;
}
@@exercise Warm-up: Clone without mutating
The promoter must never mutate its input array or its tag objects. Write `cloneTag(tag)` that returns a NEW object with the same fields as `tag` (use object spread). Tests check both field equality and that the result is a different reference.
@@starter
function cloneTag(tag) {
  throw new Error("TODO: implement cloneTag");
}
@@tests
const t = { id: "a", category: "analytics", fired: false };
const c = cloneTag(t);
check(c.id, "a", "id copied");
check(c.category, "analytics", "category copied");
check(c.fired, false, "fired copied");
check(c === t, false, "clone is a new object");
check(c !== t, true, "strictly not the same reference");
@@hint
Tier 1 — concept: promotion must work on a copy, because mutating the caller's tag would corrupt every other view of that state.
Tier 2 — approach: build a fresh object carrying every field of the input, then check that the copy and the original are not the same reference.
Tier 3 — code: `return { ...tag };` — spread creates a shallow copy; the capstone spreads and overrides `fired` in one expression.
@@solution
function cloneTag(tag) {
  return { ...tag };
}
@@exercise Write a consent-gated script promoter
Write `promoteScripts(consent, tags)` where `consent` is `{ analytics: true, marketing: false }` and `tags` is an array of `{ id, category, src, fired }`. Return a new array where each tag keeps its shape, but tags whose category is approved AND not yet fired get `fired: true` (simulating promotion). Tags whose category is missing from consent (e.g., `functional` when consent has no `functional` key) must stay `fired: false`. Never mutate the input array.
@@starter
function promoteScripts(consent, tags) {
  throw new Error("TODO: promoteScripts");
}
@@tests
const tags = [
  { id: 'a', category: 'analytics', src: 'https://a.example/x.js', fired: false },
  { id: 'm', category: 'marketing', src: 'https://m.example/p.js', fired: false },
  { id: 'f', category: 'functional', src: 'https://f.example/y.js', fired: false },
  { id: 'a2', category: 'analytics', src: 'https://a.example/z.js', fired: true },
];
const consent = { analytics: true, marketing: false };
const out = promoteScripts(consent, tags);
check(out[0].fired, true, "analytics promoted");
check(out[1].fired, false, "marketing blocked");
check(out[2].fired, false, "unknown category blocked");
check(out[3].fired, true, "already-fired stays fired");
check(tags[0].fired, false, "input not mutated");
check(out.length, 4, "all tags returned");
@@hint
Tier 1 — concept: only an approved, not-yet-fired tag may be promoted, and the caller's array must come out untouched.
Tier 2 — approach: decide each tag independently — already-fired stays fired, approved-and-unfired becomes fired, everything else (denied or unlisted category) stays unfired — then rebuild the array element by element.
Tier 3 — code: `tags.map((tag) => ({ ...tag, fired: tag.fired ? true : consent[tag.category] === true }))`.
@@solution
function promoteScripts(consent, tags) {
  return tags.map((tag) => ({
    ...tag,
    fired: tag.fired ? true : consent[tag.category] === true,
  }));
}

@@exercise Debug the double-promotion race
A first attempt at promotion has two bugs that pass the happy path: it mutates the caller's `tags` array, and it checks consent with truthiness while never consulting `alreadyFired` — so a second call made from the same unfired snapshot re-promotes (and would double-fire) the same tag. Write `promoteOnce(tags, consent, alreadyFired)` where `tags` are `{ id, category, src, fired }`, `alreadyFired` is an array of tag ids an earlier call already promoted, and the result is a NEW array. A tag's `fired` in the result is `true` when the tag was already fired, its id is in `alreadyFired`, or its category is explicitly approved (`consent[category] === true`). Never mutate the input array or its tags.
@@starter
function promoteOnce(tags, consent, alreadyFired) {
  throw new Error("TODO: promoteOnce");
}
@@tests
const tags = [
  { id: "ga4", category: "analytics", src: "https://www.googletagmanager.com/gtm.js?id=GTM-XXXX", fired: false },
  { id: "meta", category: "marketing", src: "https://connect.facebook.net/signals/config.js", fired: false },
  { id: "chat", category: "functional", src: "https://chat.example/widget.js", fired: false },
];
const first = promoteOnce(tags, { analytics: true, marketing: false }, []);
check(first[0].fired, true, "first promotion fires the approved analytics tag");
check(first[1].fired, false, "denied marketing stays unfired");
check(first[2].fired, false, "missing functional key is not consent (fail-closed)");
check(tags[0].fired, false, "input array not mutated by promotion");
const second = promoteOnce(tags, { analytics: true, marketing: false }, ["ga4"]);
check(second[0].fired, true, "second call sees the already-fired id and returns the same state (idempotent, no re-promotion)");
check(second[1].fired, false, "second call still denies marketing");
check(promoteOnce(tags, { analytics: "yes" }, [])[0].fired, false, "truthy string is not consent — strict check");
check(promoteOnce([{ id: "z", category: "analytics", src: "https://z.example/x.js", fired: true }], { analytics: false }, [])[0].fired, true, "already-fired tag stays fired even if consent is later denied");
@@hint
Tier 1 — concept: promotion must be idempotent and pure — the same decision, reached twice, must not fire twice or corrupt the caller's state.
Tier 2 — approach: decide each tag from three facts — was it fired before, has an earlier call already promoted it, or is its category explicitly approved — and rebuild the array from copies rather than editing the input.
Tier 3 — code: `tags.map((tag) => ({ ...tag, fired: tag.fired || alreadyFired.includes(tag.id) || consent[tag.category] === true }))`.
@@solution
function promoteOnce(tags, consent, alreadyFired) {
  return tags.map((tag) => ({
    ...tag,
    fired: tag.fired || alreadyFired.includes(tag.id) || consent[tag.category] === true,
  }));
}


@@text
## Try it, then Lab 3

Next: **Lab 3 — Prior Script Blocking (The Hard Part)** applies this lesson's promoter to real script tags, including the all-denied leak check.

Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and watch the Audit Log / Network snapshot before touching the banner. Expected: non-essential trackers stay BLOCKED. Accept, then check again — only approved categories fire, once each. If a tracker fires pre-consent, that is exactly the failure Lab 3 grades.

