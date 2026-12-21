@@lesson eng2_consent_state Consent State: Schema, Versioning, Tamper-Evidence
@@concepts state, versioning, receipts, storage

@@objectives
- Design a consent receipt schema (consentId, categories, policyVersion, timestamp, regime) with defence-in-depth storage strategy.
- Apply versioning and re-prompt logic: stale receipts below the current policy version are invalid, and opt-out windows expire.
- State tamper-evidence honestly: a local hash chain is rewritable, so server-side trust is what actually evidences integrity.

@@text
The consent object is the smallest piece of software in your stack and the one with the highest legal blast radius. Get its schema, persistence, and versioning right and everything else gets easier; get it wrong and every downstream component inherits the bug.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Build the receipt.** Every field earns its place — build it once, correctly:

```javascript
function makeReceipt(categories, policyVersion) {
  return {
    consentId: "uuid-" + Math.random().toString(36).slice(2, 8),
    categories,
    policyVersion,
    timestamp: new Date().toISOString(),
    region: "EU",
  };
}
const r = makeReceipt({ essential: true, analytics: false, marketing: false }, 3);
console.log(r);
```

**2. The re-prompt rule** — the whole of version-gated consent in one function:

```javascript
function shouldShowBanner(saved, currentVersion) {
  if (!saved) return true;                      // first visit
  return saved.policyVersion < currentVersion;   // purposes changed
}
console.log(shouldShowBanner(null, 3), shouldShowBanner({ policyVersion: 3 }, 3), shouldShowBanner({ policyVersion: 2 }, 3));
```

**3. Hash-chain the receipts** — each receipt references its predecessor, making deletion/tampering detectable *only if a server holds the chain*. This example is a client-side demo: the `hash` here is a tiny non-cryptographic checksum, fully recomputable by anyone with DevTools, and a local chain can be rewritten from the first link. Treat it as shape only — tamper-evidence requires the server to store the receipt/hash with its own timestamp and reject a chain that does not match what it recorded (see "Tamper-evidence, honestly").

```javascript
function hash(s) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(16); }
const r1 = { consentId: "a", policyVersion: 3 };
const r2 = { consentId: "b", policyVersion: 3, prevHash: hash(JSON.stringify(r1)) };
console.log("chain:", r1.consentId, "<-", r2.consentId, "| link:", r2.prevHash);
```

**4. Expiry and retention.** `retentionMs` is a purpose-specific value from your policy/DPA schedule — there is no universal evidence-retention period. The US 12-month opt-out re-ask window and the 13-month TCF TC-string cap are different clocks and do not set `retentionMs`:

```javascript
function expired(savedAt, now, retentionMs) { return now - savedAt > retentionMs; }
const YEAR = 365 * 24 * 3600 * 1000;
console.log("receipt older than its policy retention:", expired(Date.now() - 2 * YEAR - 1000, Date.now(), 2 * YEAR)); // illustrative policy value only
```

**5. Fail closed when storage is blocked.** Safari ITP, private mode, enterprise policy — the banner must still work for the session:

```javascript
function readConsent(store) {
  try { return JSON.parse(store.getItem("consent")); }
  catch { return null; } // storage blocked -> session-only, no persistence claims
}
console.log("with broken storage:", readConsent({ getItem: () => { throw new Error("blocked"); } }));
```

## The consent receipt schema

A production receipt carries, at minimum:
- **categories**: `{ essential: true, functional: bool, analytics: bool, marketing: bool }` — the user's choices, nothing more. This is the course's one category vocabulary (eng1); Consent Mode v2 signals (eng3) are a separate wire vocabulary mapped from these categories, not extra receipt categories.
- **timestamp**: ISO-8601 UTC of the decision (when the browser recorded it, not when the server guessed).
- **policyVersion**: the version of the privacy/cookie policy the user consented *to*. Bump it when purposes change → triggers re-prompt (Lab 's `shouldShowBanner`).
- **consentId**: a pseudonymous, unguessable id (UUIDv4 or hash of category-set + timestamp + salt) that ties the receipt to server-side logs without identifying the user.
- **region/regime**: which ruleset produced the prompt (EU opt-in vs US opt-out) — auditors ask "why did this user see this banner?"
- **signature/hash chain** (optional but audit-gold): hash the previous receipt's id into the new one, making deletion/tampering detectable.

## Storage strategy (defense in depth)

No single store is trustworthy alone:
- **Cookie** (`consent=v2:...`): sent to the server on every request → server-side gating possible. Keep it *minimal* (version + hash), ≤4KB.
- **localStorage**: full receipt JSON, easy to inspect in DevTools (your sandbox does exactly this).
- **IndexedDB**: for large audit trails (it-quest-style logs, GPP strings).
- **Server-side**: the *real* record of truth. Client state is UX; server state is evidence. Sync receipts on decision with the consentId so the audit log survives device changes.

## Versioning & re-prompt logic

The core function (Lab 's task) compares saved state against current policy:
- No saved state → show banner (in opt-in regimes).
- `saved.policyVersion < currentVersion` → re-prompt (purposes changed).
- `saved.region` regime changed (user moved) → re-evaluate.
- Opt-out regime: honor the preference for ≥12 months, then optionally re-ask — a US opt-out re-ask window only, not consent expiry (the 13-month TCF TC-string cap is a separate, TCF-only clock).
- Expired retention → treat as no state, where "expired" means past the purpose-specific retention set by your policy/DPA — no universal period.

## Tamper-evidence, honestly

A client-side hash chain deters casual tampering but **cannot** stop a determined user with DevTools — anything in the browser is editable, and the demo `hash` in example 3 is a non-cryptographic checksum anyone can recompute. A local chain proves nothing on its own: rewrite it from the first link and it verifies. Tamper-evidence that matters is *server-verified*: the client sends the receipt, the server stores it with its own timestamp and a server-computed hash, and the audit log records both. Only a chain checked against the server's stored copy bounds the examples above. Your Lab 4 audit log is the client-side mirror of that pattern.

## Failure modes to design against

- **Storage disabled/blocked** (Safari ITP, private mode, enterprise policy): the banner must still work for the session and degrade gracefully (session-only consent, no persistence claims).
- **Clock skew**: never trust the client clock for retention math; use server time where available.
- **Multi-tab drift**: two tabs, two decisions → use the `storage` event or BroadcastChannel to sync.
- **Quota exhaustion**: localStorage full → writes fail silently; wrap in try/catch and fall back to cookie/session.

@@quiz
A user consented to policyVersion 3. You ship policyVersion 4 with a new marketing purpose. The correct behavior is:
* Re-prompt the user, because their consent was given to a different policy version
- Keep the old consent — version numbers are cosmetic
- Delete all cookies immediately
- Ask the server to decide
? Consent is consent *to a specific policy*. Purpose changes require a fresh affirmative act — that's what policyVersion gates.

@@quiz
Why should the cookie copy of the consent state be minimal (version + hash) while localStorage holds the full receipt?
* Cookies ride on every HTTP request — a fat cookie wastes bandwidth on every request and risks the 4KB cap
- localStorage is encrypted
- Cookies cannot hold JSON
- It's required by ePrivacy
? Every request carries cookies. Keep them tiny; put the rich receipt in storage the server doesn't need on every hop.

@@quiz
A determined user edits their consent in DevTools. What actually provides tamper-evidence?
* Server-side receipt storage with server timestamps and hashes — the client copy is only UX
- A longer cookie name
- Freezing the console
- encrypting localStorage with a key in the page
? Anything in the browser is editable. Evidence lives server-side; client state is convenience.

@@drill
List the five fields every consent receipt must carry (categories, timestamp, policyVersion, consentId, and one more from this lesson: region/regime or a signature/hash).
= categories, timestamp, policyVersion, consentId, region
= categories, timestamp, policyVersion, consentId, regime
? The five: category choices, UTC timestamp, policy version, pseudonymous consent id, and region/regime (or signature).

@@flashcards
Consent receipt :: the structured record of a decision — categories, timestamp, version, id
policyVersion :: bump on purpose change → forces re-prompt; consent is to a version
consentId :: pseudonymous unguessable id linking client receipt to server audit log
Hash chain :: each receipt hashes the previous — tamper-evidence, client-side mirror
Storage event :: syncs consent across tabs via localStorage changes
ITP :: Safari's Intelligent Tracking Prevention — assume client storage can vanish
Server-side truth :: the audit record of record lives on the server, not in the browser
Graceful degradation :: storage blocked → session-only consent, no persistence claims
Three duration clocks :: 12 months = US opt-out re-ask only; 13 months = TCF TC-string cap; evidence retention = purpose-specific (policy/DPA)

@@exercise Warm-up: Detect a version bump
Consent is consent *to a policy version*. Write `needsReprompt(savedVersion, currentVersion)` that returns `true` when the saved version is strictly less than the current one (user consented to an older policy), `false` otherwise.
@@starter
function needsReprompt(savedVersion, currentVersion) {
  throw new Error("TODO: implement needsReprompt");
}
@@tests
check(needsReprompt(1, 2), true, "old policy -> re-prompt");
check(needsReprompt(3, 3), false, "same version -> keep consent");
check(needsReprompt(5, 3), false, "newer saved version -> no re-prompt");
check(needsReprompt(0, 1), true, "first-time saved 0 -> re-prompt");
@@hint
One comparison: `savedVersion < currentVersion`.
@@solution
function needsReprompt(savedVersion, currentVersion) {
  return savedVersion < currentVersion;
}
@@exercise Warm-up: Has the opt-out window expired?
The US 12-month opt-out re-ask window (opt-out re-ask only, not consent expiry) says an opt-out preference is honored until its expiry, then the user may be re-asked. Write `expiryPassed(now, optOutExpiry)` that returns `true` when `now >= optOutExpiry` (the window is over), `false` while still inside it.
@@starter
function expiryPassed(now, optOutExpiry) {
  throw new Error("TODO: implement expiryPassed");
}
@@tests
check(expiryPassed(1000, 500), true, "now past expiry");
check(expiryPassed(500, 500), true, "exact expiry counts as passed (>=)");
check(expiryPassed(499, 500), false, "still inside the window");
check(expiryPassed(0, 0), true, "zero window expired");
@@hint
`now >= optOutExpiry` — note the `>=`, not `>`. Expiry is inclusive.
@@solution
function expiryPassed(now, optOutExpiry) {
  return now >= optOutExpiry;
}
@@exercise Write shouldShowBanner
Write `shouldShowBanner(saved, current)` returning `true` when the banner must be shown. `saved` is `null` or `{ policyVersion: number, regime: string, decidedAt: number (ms epoch), optOutExpiry?: number }`. Rules: `saved === null` → `true`. `saved.policyVersion < current.policyVersion` → `true`. `saved.regime !== current.regime` → `true`. Otherwise, if `current.regime === 'opt-out'` and `saved.optOutExpiry` exists and `Date.now()`-independent check: use the provided `now` parameter — signature is `shouldShowBanner(saved, current, now)`; if `now >= saved.optOutExpiry` → `true` (re-ask window), else `false`. Otherwise `false`.
@@starter
function shouldShowBanner(saved, current, now) {
  throw new Error("TODO: shouldShowBanner");
}
@@tests
check(shouldShowBanner(null, { policyVersion: 2, regime: 'opt-in' }, 1000), true, "no state");
check(shouldShowBanner({ policyVersion: 1, regime: 'opt-in', decidedAt: 0 }, { policyVersion: 2, regime: 'opt-in' }, 1000), true, "version bump");
check(shouldShowBanner({ policyVersion: 2, regime: 'opt-in', decidedAt: 0 }, { policyVersion: 2, regime: 'opt-in' }, 1000), false, "same version");
check(shouldShowBanner({ policyVersion: 2, regime: 'opt-in', decidedAt: 0 }, { policyVersion: 2, regime: 'opt-out' }, 1000), true, "regime change");
check(shouldShowBanner({ policyVersion: 2, regime: 'opt-out', decidedAt: 0, optOutExpiry: 500 }, { policyVersion: 2, regime: 'opt-out' }, 1000), true, "expiry passed");
check(shouldShowBanner({ policyVersion: 2, regime: 'opt-out', decidedAt: 0, optOutExpiry: 5000 }, { policyVersion: 2, regime: 'opt-out' }, 1000), false, "within window");
@@hint
Null check first, then version, then regime, then the opt-out expiry comparison against `now`.
@@solution
function shouldShowBanner(saved, current, now) {
  if (!saved) return true;
  if (saved.policyVersion < current.policyVersion) return true;
  if (saved.regime !== current.regime) return true;
  if (current.regime === 'opt-out' && typeof saved.optOutExpiry === 'number' && now >= saved.optOutExpiry) return true;
  return false;
}