@@lesson web2 Storage APIs Beyond Cookies
@@concepts storage, origins, partitioning

@@objectives
- Map the storage APIs (cookies, localStorage, sessionStorage, IndexedDB, Cache API, service workers) by origin scope and what survives a rejection.
- Explain first-party partitioning and CHIPS, and why partitioned storage changes what a consent decision can promise.
- Write a defensive consent writer that validates a receipt, falls back across storage sinks, and fails closed when storage is unavailable.

@@text
Cookies are not the only place state lives — and a 2026-compliant consent engine must reason about **all** of them, because "the user rejected marketing" means nothing if a tracker still wrote to IndexedDB or used a service worker cache.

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
? Cross-site iframe storage is partitioned or blocked; that is why CMPs keep master receipt state on their own domain and communicate via postMessage.

@@quiz
Which statement about partitioned storage is TRUE?
* It changes what trackers can correlate across sites, but consent is still required before storing anything
- It eliminates the legal consent requirement entirely
- It makes localStorage synchronous again
- It only applies to cookies, not localStorage/IndexedDB
? Partitioning is a technical control, not a legal one. ePrivacy consent obligations are unchanged.

@@quiz
Your consent writer crashes only in private/incognito windows. Most likely cause?
* localStorage throws QuotaExceededError (or is unavailable) in private mode — you need a fallback writer
- Private mode blocks all JavaScript
- Cookies are disabled in private mode
- The JSON serializer fails on undefined
? Private modes commonly enforce near-zero or session-only storage; defensive writers fall back to cookies or memory.

@@drill
Write a JSON object literal (as a value, e.g. const receipt = {...}) with fields: consentId (string), categories containing essential/functional/analytics/marketing booleans, policyVersion (number), timestamp (number), region (string).
= { consentId: "abc", categories: { essential: true, functional: true, analytics: false, marketing: false }, policyVersion: 1, timestamp: 0, region: "EU" }
? Field names matter more than order; any sensible values pass as long as the shape matches.

@@flashcards
origin :: scheme + host + port — the scope of ALL browser storage
localStorage :: ~5-10MB per origin, synchronous, survives restarts, not sent on requests
sessionStorage :: same API, dies with the tab
Storage Access API :: requestStorageAccess() — lets third-party iframes get storage access with user grant
partitioned storage :: keyed by (top-level site, embedder) — the post-3P-cookie world
QuotaExceededError :: thrown when storage is full/blocked — consent writers need fallbacks
tamper-evident receipt :: consent payload + hash/signature so audits can detect edits
policyVersion :: schema+policy version in the receipt; bumping it forces re-prompt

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
Guard with `receipt && typeof receipt === "object"`, then check a required-fields array with `.every((k) => k in receipt)`.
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
Three early returns in priority order. The lesson capstone adds receipt validation on top of this exact function.
@@solution
function pickSink(env) {
  if (env.localStorageAvailable) return "localStorage";
  if (env.cookieWritable) return "cookie";
  return "memory";
}
@@exercise Write a defensive consent writer
Write `saveConsent(receipt, env)` where `env` is `{ localStorageAvailable: boolean, cookieWritable: boolean }`. It must: validate the receipt has `consentId`, `categories`, `policyVersion`, `timestamp` (throw `"invalid receipt"` otherwise); return `"localStorage"` when localStorage is available, else `"cookie"` when cookies are writable, else `"memory"` (and still not throw). Never write to an unavailable store.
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
@@hint
Validate first (required fields present), then pick the best available sink in priority order. A tiny `isValid` check keeps the function honest.
@@solution
function saveConsent(receipt, env) {
  const required = ["consentId", "categories", "policyVersion", "timestamp"];
  const valid = receipt && typeof receipt === "object" && required.every((k) => k in receipt);
  if (!valid) throw new Error("invalid receipt");
  if (env.localStorageAvailable) return "localStorage";
  if (env.cookieWritable) return "cookie";
  return "memory";
}