@@lesson eng1_blocking_architecture Blocking Architecture: type=text/plain, Categories & GTM Consent
@@concepts blocking, gtm, architecture

@@objectives
- Explain the type="text/plain" + data-src blocking pattern — as a house convention with no unfetch guarantee — and why blocked means 'never ran'.
- Apply the canonical category model (essential, functional, analytics, marketing) and promote scripts only when consent[category] is true.
- Use GTM as a blocking layer while keeping prior blocking for non-Google tags, and handle revocation honestly after promotion.

@@text
This is the hardest engineering problem in the whole domain: **a script you never execute cannot fire — but a script the browser has already downloaded and parsed can.** Blocking architecture is about making "blocked" mean *never ran*, provably.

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

Every blocked tag carries a `data-category` from one fixed taxonomy used across this course: `essential`, `functional`, `analytics`, `marketing`. That is the house vocabulary for UI toggles, consent state, and tags — not a list the law mandates, and not Google's wire vocabulary. Google Consent Mode v2 signals (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`, eng3) are a separate layer mapped from these categories by convention; do not add a `personalization` *category* for them. The consent object maps categories → boolean. The loader filters tags by category. This 1:1 mapping between *UI toggles*, *consent state*, and *actual tags* is the invariant every audit checks — Lab 's registry exercise is the same idea at data level.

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
? The whole point of prior blocking is *no request at all*. data-src does not magically guarantee more than src in every parser — it removes the ambiguity, which is why this course uses it everywhere and auditors flag a src.

@@quiz
You promote a marketing script after Accept, then the user revokes consent. What is the honest engineering answer about the beacon that already fired?
* You can remove the node and block future fires, but you cannot un-send a beacon — which is why prior blocking matters
- Revocation deletes the beacon from the user's device
- The browser recalls the request
- Revocation is retroactive by law
? Networks are one-way. Prior blocking prevents the fire; revocation prevents *future* fires. Auditors care about the sequence.

@@quiz
In a GTM Consent Mode architecture, why do production CMPs often keep prior-blocking anyway?
* GTM containers get edited by marketers who may add tags without consent gating — network-layer blocking is the invariant that survives container edits
- GTM cannot be blocked
- Google requires it
- It reduces page weight
? Container edits are the failure mode. The text/plain layer is outside GTM's reach and enforces the invariant regardless of tag configuration.

@@drill
Write the data attribute pair that (a) classifies a script as marketing and (b) holds its real URL without triggering a fetch.
= data-category="marketing" data-src="https://example.com/pixel.js"
= data-category=marketing data-src=https://example.com/pixel.js
? Category attribute + inert URL attribute. Quotes optional in HTML but the attribute names must be exact.

@@flashcards
type="text/plain" :: the inert-script pattern — browser treats it as a data block, not executable code
data-src :: holds the real tracker URL until promotion; house convention — do not rely on src being unfetched in every browser/optimizer
Promotion :: swapping type/src to activate a blocked tag after consent
Idempotent loader :: guard against double-firing when promoted twice
data-category :: the taxonomy link between UI toggles, consent state, and tags
GTM Consent Mode :: gtag('consent','update') gates tags inside a loaded container
Prior blocking :: the only way to guarantee a beacon never fires
Cold-load audit :: zero non-essential network requests before any interaction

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
Strict equality: `consent[category] === true`. Note the last test — `"yes"` is truthy but must NOT pass. That is why the capstone uses `=== true`, not a truthiness check.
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
`return { ...tag };` — spread creates a shallow copy. The capstone spreads AND overrides `fired` in one expression.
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
Map over tags; fired = !tag.fired && consent[tag.category] === true. Return a new array.
@@solution
function promoteScripts(consent, tags) {
  return tags.map((tag) => ({
    ...tag,
    fired: tag.fired ? true : consent[tag.category] === true,
  }));
}