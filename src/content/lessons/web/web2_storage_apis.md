@@lesson web2 Storage APIs Beyond Cookies
@@concepts storage, origins, partitioning

@@objectives
- Map the storage APIs (cookies, localStorage, sessionStorage, IndexedDB, Cache API, service workers) by origin scope and what survives a rejection.
- Explain first-party partitioning and CHIPS, and why partitioned storage changes what a consent decision can promise.
- Write a defensive consent writer that validates a receipt, falls back across storage sinks, and fails closed when storage is unavailable.

@@text
Cookies are not the only place state lives — and a 2026-compliant consent engine must reason about **all** of them, because "the user rejected marketing" means nothing if a tracker still wrote to IndexedDB or used a service worker cache.

## Prerequisites
- Required: **web1 — Cookie Anatomy** (what `Set-Cookie` attributes do; why `document.cookie` can hide cookies).
- Optional: DevTools Application panel, for inspecting localStorage/IndexedDB per origin.

## Why it matters
A visitor rejects marketing, but a tracker has already written to IndexedDB and registered a service worker. The banner recorded "rejected"; the page still re-identifies the visitor on the next visit. Storage is per-origin and per-API, so a consent decision that only clears cookies leaves the rest of the identity intact — visible in DevTools → Application, invisible in the Network tab.

**Common misconception — "Partitioning or blocking third-party storage removes the consent requirement."** It does not. Partitioning changes which storage areas a tracker can correlate across sites; consent is still required before storing or accessing information on the terminal equipment. Related trap: localStorage is *not* sent on requests like a cookie is — it is read by JavaScript on that origin, which is why a receipt can live there without leaking into every network call.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. localStorage throws.** Private modes and quota exhaustion are real failure modes your writer must survive:

```javascript
function makeStore(limit) {
  const data = new Map();
  let used = 0;
  return {
    setItem(k, v) {
      if (used + v.length > limit) throw new Error("QuotaExceededError");
      data.set(k, v);
      used += v.length;
    },
    getItem: (k) => data.get(k) ?? null,
  };
}
const store = makeStore(40);
try { store.setItem("consent", "x".repeat(50)); } catch (e) { console.log("write failed:", e.message, "- your writer needs a fallback"); }
```

**2. Version every payload** — this one function is the whole re-prompt rule:

```javascript
function needsReprompt(saved, currentVersion) { return !saved || saved.policyVersion < currentVersion; }
console.log("first visit:", needsReprompt(null, 3));
console.log("same version:", needsReprompt({ policyVersion: 3 }, 3));
console.log("policy bumped:", needsReprompt({ policyVersion: 2 }, 3));
```

**3. Tamper-evidence, honestly.** A client-side hash deters casual tampering — and DevTools defeats it in seconds. That is the lesson:

```javascript
function hash(s) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(16); }
const receipt = { consentId: "uuid-1", categories: { analytics: false }, policyVersion: 3 };
const signature = hash(JSON.stringify(receipt));
console.log("signature:", signature);
receipt.categories.analytics = true; // tampered in DevTools
console.log("tamper detectable?", hash(JSON.stringify(receipt)) !== signature);
```

**4. Never trust one store.** Reconcile cookie + localStorage; either can be cleared independently:

```javascript
const cookieCopy = { policyVersion: 3 }; // minimal, rides every request
const localCopy = null;                  // user cleared site data
function reconcile(cookie, local) { return local ?? cookie ?? null; }
console.log("effective state:", JSON.stringify(reconcile(cookieCopy, localCopy)));
```

**5. Multi-tab drift:** two tabs, two decisions. Last-write-wins is not enough — reconcile by version, not arrival order:

```javascript
function merge(a, b) { return !a ? b : !b ? a : (b.policyVersion > a.policyVersion ? b : a); }
console.log("merged version:", merge({ policyVersion: 2 }, { policyVersion: 3 }).policyVersion);
```

**6. Partitioning changes what trackers can do, not whether you need consent.** The legal obligation is per-origin and unchanged:

```javascript
const topSites = ["consentlab.app", "other.app"];
console.log("tracker.example storage areas:", topSites.map((s) => `${s} -> partitioned view`).join(", "));
console.log("ePrivacy consent is still required before ANY of it is written.");
```

## The storage map, by origin scope

Everything below is scoped to an **origin** (scheme + host + port). That single fact drives cross-site behavior:

- **document.cookie** — sent automatically on matching requests; ~4KB per cookie; HttpOnly hides it from JS.
- **localStorage** — ~5–10MB per origin, synchronous, survives restarts, visible to JS, **sent on no request**. Classic home for consent receipts.
- **sessionStorage** — same API, dies with the tab. Useful for "consent prompt seen this session" flags.
- **IndexedDB** — async, large, structured; trackers use it for fingerprint caches and identity graphs.
- **Cache API / service workers** — a registered SW can outlive "clear browsing data" expectations and intercept every fetch; consent revocation must unregister or bypass them.
- **Storage Access API** (`requestStorageAccess`) — the escape hatch for iframes: third-party iframes get partitioned/blocked storage unless the user grants access via this API.

## Partitioning and the death of the third-party cookie

Chrome's cookie deprecation saga ended with third-party cookies **not** shipping broadly by default; Safari (ITP) and Firefox (ETP) have blocked them for years. The replacement model is **partitioning**: storage is keyed by (top-level site, embedding site) — so `consentlab.app` sees one `tracker.example` storage area and `other.app` sees a *different* one. Consequences you must design for:

- A tracker's "identity" is no longer stable across sites → adtech pivoted to **connected/identity solutions, first-party proxying, and server-side matching**.
- Consent stored per-origin means a CMP embedded on many client sites must sync receipt state to its own domain (iframe + postMessage, or server-side receipt store).
- Partitioned storage still counts as storing information → **consent is still required** under ePrivacy; partitioning changes *what trackers can do after consent*, not *whether you need consent*.

## Why consent state must be defensive

Treat every storage read as untrusted input:

1. **Version every payload** (`policyVersion`) — old receipts must be re-validated when the policy changes.
2. **Store receipts in 2+ places** (cookie + localStorage) and reconcile — either can be cleared independently.
3. **Never trust a receipt without an integrity check** if you promise auditability: hash the payload (categories + timestamp + id) so tampering is detectable in an audit.
4. **Handle quota errors** — localStorage throws `QuotaExceededError` in private modes; your writer needs a fallback (cookie, or in-memory + re-prompt).

## The consent payload schema you should memorize

```json
{
  "consentId": "uuid",
  "categories": { "essential": true, "functional": true, "analytics": false, "marketing": false },
  "policyVersion": 3,
  "timestamp": 1765987200000,
  "region": "EU",
  "gpc": true,
  "signature": "sha256-hash-of-the-above"
}
```

Every field earns its place: `consentId` ties you to an audit log, `policyVersion` triggers re-prompting, `timestamp` feeds the purpose-specific retention schedule set by your policy/DPA (there is no universal 12–24-month evidence-retention period — the US 12-month opt-out re-ask window and the 13-month TCF TC-string cap are different clocks), `region` selects the legal regime, `gpc` records that an opt-out signal was honored, and `signature` makes the receipt tamper-evident.

@@quiz
A user on shopdemo.example embeds a CMP from consentlab.app in an iframe. Where does the receipt most reliably live?
* On consentlab.app's own origin (its storage), synced to the client site — because third-party storage is partitioned/blocked
- In shopdemo.example's localStorage, readable by the iframe
- In a third-party cookie shared by all sites
- In the service worker of shopdemo.example
? A cross-site iframe cannot reliably read the embedding site's storage: third-party storage is partitioned or blocked, so the receipt belongs on the CMP's own origin, synced by postMessage or a server store. The shopdemo localStorage option assumes cross-origin JS access that same-origin policy denies. A shared third-party cookie contradicts partitioning, and a service worker belongs to an origin's lifecycle — it does not hold another origin's receipt.

@@quiz
Scenario: a tracker embedded on site A writes to localStorage, and the CMP team argues consent is no longer needed because, under partitioning, site B sees a *different* storage area for that tracker. The tracker still reads and writes storage on site A. What is the correct decision?
* Consent is still required: partitioning limits cross-site correlation, it does not remove the storage/access consent duty
- Consent is eliminated: partitioned storage is not "storage" in the legal sense
- Partitioning only affects cookies, so this localStorage write needs no consent either way
- The write is fine once the user interacts with site A, because interaction lifts partitioning
? Partitioning is a technical control, not a legal one. "Consent is eliminated" confuses correlation with the duty itself; "only cookies" ignores that storage APIs are partitioned too; and interaction does not lift partitioning into a consent substitute — the misconception named in the lesson.

@@quiz
Your consent writer crashes only in private/incognito windows. Most likely cause?
* localStorage throws QuotaExceededError (or is unavailable) in private mode — you need a fallback writer
- Private mode blocks all JavaScript
- Cookies are disabled in private mode
- The JSON serializer fails on undefined
? Private/incognito modes commonly enforce near-zero or session-only storage, so a writer that assumes localStorage succeeds throws instead of recording consent. "Private mode blocks all JavaScript" is false — pages run, storage is what is constrained. "Cookies are disabled in private mode" overstates it: cookies may work for the session, which is why a cookie fallback can help. A JSON serializer failing on `undefined` is a different bug and would not be private-mode-specific.

@@quiz
Scenario: a CMP iframe from `consentlab.app` sets a `Partitioned; Secure; SameSite=None` cookie on its own origin while embedded on `shopdemo.example`. A second client site, `other.example`, embeds the same iframe. What does CHIPS partitioning change for the receipt?
* Each top-level site gets a separate partitioned cookie area for `consentlab.app`, so receipts must be synced per site — partitioning, not consent, is what differs
- The cookie is now shared across all sites, because `Partitioned` makes it first-party
- Partitioning removes the consent requirement for the receipt, since the cookie is isolated
- The cookie expires after 7 days, because CHIPS caps partitioned cookies
? `Partitioned` keys storage by top-level site; it does not make a third-party cookie first-party, does not remove the consent duty, and sets no lifetime — `Max-Age` does. The receipt still needs consent and per-site syncing.

@@drill
Write a JSON object literal (as a value, e.g. const receipt = {...}) with fields: consentId (string), categories containing essential/functional/analytics/marketing booleans, policyVersion (number), timestamp (number), region (string).
= { consentId: "cnsl_9f2c1a7e4d3b", categories: { essential: true, functional: true, analytics: false, marketing: false }, policyVersion: 1, timestamp: 0, region: "EU" }
? The shape is the point: a receipt missing `region` or `timestamp` cannot select a regime or be checked for staleness, however sensible the values are. Any order passes because field access is by name, but a partial list — only `consentId` and `categories` — is insufficient, and inventing extra fields does not compensate for a missing required one.

@@flashcards
A receipt saved on https://shop.example works, but not on https://www.shop.example or http — why? :: Storage is scoped by origin (scheme + host + port). Different scheme, host or port = a different origin with its own localStorage/sessionStorage and cookies.
You need consent state to survive a browser restart but never be sent with requests — which store? :: localStorage: ~5-10MB per origin, synchronous, survives restarts, and is not sent on requests (unlike cookies).
A receipt must die when the tab closes — which store? :: sessionStorage: same API as localStorage, but scoped to the tab and discarded when it closes.
Your cross-origin CMP iframe cannot read its own storage — how does it re-access it with user permission? :: document.requestStorageAccess() — the Storage Access API prompts the user to grant the embedded frame storage access.
The same tracker cookie behaves differently depending on which top-level site the user came from — why? :: Partitioned storage is keyed by (top-level site, embedder). A Partitioned cookie set under one site is invisible under another, so cross-site correlation breaks.
Your consent writer throws when storage is full or blocked — what error, and what do you do? :: QuotaExceededError. Consent writers need fallbacks (try/catch, in-memory state, server-side receipt) instead of silently losing the decision.
A visitor edits their localStorage receipt to "granted" — how does an audit prove the original decision? :: A tamper-evident receipt: consent payload plus hash/signature, logged server-side in an append-only record, so client edits are detectable.
The policy changes materially but stored receipts keep driving trackers — which field should have forced a re-prompt? :: policyVersion. Bumping it makes older receipts stale; the engine must re-prompt instead of honoring them.

@@text
## Worked example — what "valid" means before anything is stored
Trace this before coding; the first exercise changes the return shape.

```javascript
function workedMissing(receipt) {
  if (!receipt || typeof receipt !== "object") return ["(not an object)"];
  return ["consentId", "categories", "policyVersion", "timestamp"]
    .filter((k) => !(k in receipt));
}
console.log(workedMissing({ consentId: "x", categories: {}, policyVersion: 1, timestamp: 0 })); // []
console.log(workedMissing({ consentId: "x", categories: {} })); // ["policyVersion", "timestamp"]
console.log(workedMissing(null)); // ["(not an object)"] — guard first, never throw
```

Reasoning trace: check the input is an object *before* testing fields, then ask "which required fields are absent?" — the first exercise collapses that list to a single boolean, and must also return `false` (not throw) for `null`/`undefined`.

@@exercise Warm-up: Validate a consent receipt
Before you store anything, check it. Write `isValidReceipt(receipt)` that returns `true` only when the object has all four required fields: `consentId`, `categories`, `policyVersion`, `timestamp`. A missing field means `false`; `null`/`undefined` input must also return `false` — never throw.
@@starter
function isValidReceipt(receipt) {
  throw new Error("TODO: implement isValidReceipt");
}
@@tests
check(isValidReceipt({ consentId: "x", categories: {}, policyVersion: 1, timestamp: 0 }), true, "complete receipt");
check(isValidReceipt({ consentId: "x", categories: {} }), false, "missing fields");
check(isValidReceipt(null), false, "null input does not throw");
check(isValidReceipt(undefined), false, "undefined input does not throw");
@@hint
Tier 1 — concept: validation means "all required fields present on a real object", and bad input is a `false`, not an exception.
Tier 2 — approach: guard the input type first, then test each required field by name.
Tier 3 — code: `if (!receipt || typeof receipt !== "object") return false;` then `["consentId", "categories", "policyVersion", "timestamp"].every((k) => k in receipt)`.
@@solution
function isValidReceipt(receipt) {
  if (!receipt || typeof receipt !== "object") return false;
  return ["consentId", "categories", "policyVersion", "timestamp"].every((k) => k in receipt);
}
@@exercise Warm-up: Pick the best sink
Write `pickSink(env)` where `env` is `{ localStorageAvailable, cookieWritable }`. Return `"localStorage"` when available, else `"cookie"` when writable, else `"memory"` — strict priority order, never throw.
@@starter
function pickSink(env) {
  throw new Error("TODO: implement pickSink");
}
@@tests
check(pickSink({ localStorageAvailable: true, cookieWritable: true }), "localStorage", "prefers localStorage");
check(pickSink({ localStorageAvailable: false, cookieWritable: true }), "cookie", "falls back to cookie");
check(pickSink({ localStorageAvailable: false, cookieWritable: false }), "memory", "falls back to memory");
@@hint
Tier 1 — concept: sinks have a strict priority, and the writer must never attempt a store that is unavailable.
Tier 2 — approach: test the sinks from most durable to least, in the order given.
Tier 3 — code: three early returns — `localStorage`, then `cookie`, then `"memory"` as the unconditional fallback.
@@solution
function pickSink(env) {
  if (env.localStorageAvailable) return "localStorage";
  if (env.cookieWritable) return "cookie";
  return "memory";
}
@@exercise Write a defensive consent writer
Debug this writer: a version that picks the sink first and validates later happily returns `"memory"` for a receipt with no timestamp, and one that only checks field *presence* accepts `categories: null`. Write `saveConsent(receipt, env)` where `env` is `{ localStorageAvailable: boolean, cookieWritable: boolean }`. It must: validate first — required fields `consentId`, `categories`, `policyVersion`, `timestamp`, with `categories` a real (non-null) object — throwing `"invalid receipt"` otherwise; then return `"localStorage"` when available, else `"cookie"` when writable, else `"memory"` (never throw for an unavailable store). Missing `env` flags mean no store is available.
@@starter
function saveConsent(receipt, env) {
  throw new Error("TODO: implement saveConsent");
}
@@tests
const ok = { consentId: "x", categories: { essential: true }, policyVersion: 1, timestamp: 0 };
check(saveConsent(ok, { localStorageAvailable: true, cookieWritable: true }), "localStorage", "prefers localStorage");
check(saveConsent(ok, { localStorageAvailable: false, cookieWritable: true }), "cookie", "falls back to cookie");
check(saveConsent(ok, { localStorageAvailable: false, cookieWritable: false }), "memory", "falls back to memory");
let threw = false;
try { saveConsent({ consentId: "x" }, { localStorageAvailable: true, cookieWritable: true }); } catch (e) { threw = e.message === "invalid receipt"; }
check(threw, true, "rejects incomplete receipt");
check(saveConsent(ok, {}), "memory", "missing env flags mean no store available — fall to memory, don't throw");
let threwNullCats = false;
try { saveConsent({ consentId: "x", categories: null, policyVersion: 1, timestamp: 0 }, { localStorageAvailable: true, cookieWritable: true }); } catch (e) { threwNullCats = e.message === "invalid receipt"; }
check(threwNullCats, true, "categories: null is not a categories object — validate before picking a sink");
let threwEarly = false;
try { saveConsent({ consentId: "x" }, { localStorageAvailable: false, cookieWritable: false }); } catch (e) { threwEarly = e.message === "invalid receipt"; }
check(threwEarly, true, "validation precedes fallback — incomplete receipt throws even in memory mode");
@@hint
Tier 1 — concept: an invalid receipt must never be stored anywhere, and an unavailable store must never be attempted.
Tier 2 — approach: validate the receipt (fields present, categories a real object) before any sink decision, then apply the sink priority, treating missing flags as unavailable.
Tier 3 — code: `const valid = receipt && typeof receipt === "object" && typeof receipt.categories === "object" && receipt.categories !== null && required.every((k) => k in receipt);` — throw `"invalid receipt"` if not valid, then guard each flag with `env && env.localStorageAvailable` / `env && env.cookieWritable`.
@@solution
function saveConsent(receipt, env) {
  const required = ["consentId", "categories", "policyVersion", "timestamp"];
  const valid = receipt && typeof receipt === "object" && typeof receipt.categories === "object" && receipt.categories !== null && required.every((k) => k in receipt);
  if (!valid) throw new Error("invalid receipt");
  if (env && env.localStorageAvailable) return "localStorage";
  if (env && env.cookieWritable) return "cookie";
  return "memory";
}

@@text
## Try it, then Lab 1
Next: **web3 — Tracking Techniques & Fingerprinting** (naming the technique before blocking it). After web5, **Lab 1 — Cookie Taxonomy & Auditing** puts the storage map to work.

Sandbox check (exploratory, not credited): use the Sandbox policy-version control to bump the version, then watch the Audit Log. Expected: a stored receipt from the older version is flagged stale and must be re-prompted — the `policyVersion` check from this lesson, running live. If the old receipt is still treated as current, you have found the exact failure `needsReprompt` guards against.