@@lesson eng2_consent_state Consent State: Schema, Versioning, Tamper-Evidence
@@concepts state, versioning, receipts, storage

@@objectives
- Design a consent receipt schema (consentId, categories, policyVersion, timestamp, regime) with defence-in-depth storage strategy.
- Apply versioning and re-prompt logic: stale receipts below the current policy version are invalid, and opt-out windows expire.
- State tamper-evidence honestly: a local hash chain is rewritable, so server-side trust is what actually evidences integrity.

@@text
The consent object is the smallest piece of software in your stack and the one with the highest legal blast radius. Get its schema, persistence, and versioning right and everything else gets easier; get it wrong and every downstream component inherits the bug.

## Prerequisites
- Required: eng1 (the category vocabulary and why promotion must be consent-gated) and web2 (where consent can be stored).
- Optional: law1 (what makes a receipt legally meaningful rather than just a flag).

## Why it matters
Ship a new marketing purpose under policy v4 while a v3 receipt sits in localStorage, and a loader that trusts the raw receipt promotes trackers the user never agreed to. In the sandbox, accept once, then press **Policy v… (bump)**: the stored receipt is stamped stale and the banner must re-prompt — that stale-receipt moment is the bug this lesson's versioning rule prevents.

**Named misconceptions.** "Consent once is consent forever" — wrong: consent is to a specific policy version; a bump that changes purposes makes the old receipt stale. "A local hash chain is tamper-evidence" — wrong: anything in the browser is editable and a local chain can be rewritten from the first link; only a server-held copy evidences integrity. "Consent always expires after 12 months" — wrong: 12 months is a US opt-out *re-ask* window; it is not EU/UK consent expiry (see the three clocks below).

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Build the receipt.** Every field earns its place — build it once, correctly:

```javascript
function makeReceipt(categories, policyVersion) {
  return {
    consentId: "consent_8f3ad1c2", // illustrative example id only — production uses a real UUIDv4 or a salted hash, never Math.random (see prose)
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
- **policyVersion**: the version of the privacy/cookie policy the user consented *to*. Bump it when purposes change → triggers re-prompt (Lab 4's `shouldShowBanner`).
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

The core function (Lab 4's task) compares saved state against current policy:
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
? Consent is to a specific policy version, so a purpose change requires a fresh affirmative act. "Keep the old consent — version numbers are cosmetic" is the stale-receipt bug: it promotes trackers the user never saw described. "Delete all cookies immediately" overshoots — re-prompting, not purging, is the required response. "Ask the server to decide" confuses evidence storage with the consent decision itself, which the user makes.

@@quiz
Why should the cookie copy of the consent state be minimal (version + hash) while localStorage holds the full receipt?
* Cookies ride on every HTTP request — a fat cookie wastes bandwidth on every request and risks the 4KB cap
- localStorage is encrypted
- Cookies cannot hold JSON
- It's required by ePrivacy
? Cookies ride on every HTTP request, so a fat cookie wastes bandwidth on every hop and risks the ~4KB cap. "localStorage is encrypted" is false — it is plain script-readable storage. "Cookies cannot hold JSON" confuses a size limit with a syntax ban: small JSON fits fine. "It's required by ePrivacy" invents a legal mandate for a performance choice.

@@quiz
A determined user edits their consent in DevTools. What actually provides tamper-evidence?
* Server-side receipt storage with server timestamps and hashes — the client copy is only UX
- A longer cookie name
- Freezing the console
- encrypting localStorage with a key in the page
? Anything in the browser is editable, and a client-side hash can be recomputed by anyone with DevTools — so server-side receipt storage with server timestamps and hashes is what actually evidences integrity. "A longer cookie name" changes nothing about editability. "Freezing the console" confuses disabling the debug UI with tamper-evidence. "Encrypting localStorage with a key in the page" is circular: the key is in the same editable place as the data.

@@drill
List the five fields every consent receipt must carry (categories, timestamp, policyVersion, consentId, and one more from this lesson: region/regime or a signature/hash).
= categories, timestamp, policyVersion, consentId, region
= categories, timestamp, policyVersion, consentId, regime
? The five are category choices, UTC timestamp, policy version, pseudonymous consent id, and region/regime (or a signature/hash). A list that stops at four — or substitutes a name or an IP for the pseudonymous id — fails the stem: the receipt must prove *what* was agreed, *when*, under *which* policy, linkable to the audit log without identifying the user, and in *which* regime the prompt appeared.

@@flashcards
A visitor grants analytics under policy v3. What structured record proves the categories, time, version and id? :: A structured consent receipt carrying categories, a UTC timestamp, policyVersion and a pseudonymous consentId. Categories alone cannot prove freshness or link the decision to audit evidence — the receipt is the accountability artifact.
The policy changes materially, so stored v3 receipts must stop driving trackers. Which field forces a re-prompt? :: policyVersion: bumping it makes older receipts stale, and the engine must re-prompt instead of honouring them. Consent is consent to a specific policy version — a material change resets the basis.
A client edits its local receipt to 'granted'. Which pseudonymous, unguessable id links the client receipt to the server audit log? :: The consentId: a pseudonymous, unguessable id (UUIDv4 or a salted hash of category-set, timestamp and salt) that ties the receipt to server-side logs without identifying the user. The server copy, not the editable client copy, is what evidences the decision.
Each receipt should hash the previous one so tampering is detectable. What tamper-evidence pattern does that describe, and what limits it? :: A hash chain: each receipt references its predecessor's hash, making deletion or tampering detectable. But a client-side chain is rewritable from the first link — tamper-evidence only holds when the server stores receipts with its own timestamps and verifies the chain against its copy.
A visitor accepts in one tab, but another tab keeps stale state. Which mechanism syncs consent across tabs? :: The storage event (or a BroadcastChannel) on the consent key: every tab re-reads the same receipt when another tab writes it. One tab accepting must not leave another tab firing on the old decision.
Safari can silently drop client storage, so consent cannot live only in the browser. Which Safari system makes that risk real? :: Safari's Intelligent Tracking Prevention, which caps and partitions client storage. Assume client storage can vanish: keep a server-side copy of the receipt so a dropped cookie does not erase the decision or force a spurious re-prompt.
The browser copy is editable, so audits need a record of record somewhere tamper-evident. Where does it live? :: On the server, in an append-only log with server timestamps and hashes. The client copy is UX state; the server record is the audit record of record that a client edit cannot rewrite.
Storage is blocked entirely, so persistence is impossible. What should the engine do instead of claiming persistence? :: Fall back to session-only consent: honour the decision for the session without claiming persistence. Silently losing the decision or pretending it was stored both fail — the engine must degrade honestly and re-prompt when storage returns.
A teammate says consent expires after 12 months, a TC string lasts 12 months, and evidence must be kept a blanket period. Which three durations belong to which rules? :: 12 months is the US opt-out re-ask window only; 13 months is the TCF TC-string validity cap; evidence retention is purpose-specific per policy/DPA, with no universal period. Three different clocks — conflating them misstates all three rules.

@@text
## Worked example — one receipt, four decisions

Trace `shouldShowBanner` (runnable block 2, extended here) on realistic receipts. The first exercise isolates only the version comparison; the full rule adds regime and the opt-out expiry boundary.

```javascript
function shouldShowBanner(saved, current, now) {
  if (!saved) return true; // first visit
  if (saved.policyVersion < current.policyVersion) return true; // stale receipt
  if (saved.regime !== current.regime) return true; // user moved
  if (current.regime === "opt-out" && typeof saved.optOutExpiry === "number" && now >= saved.optOutExpiry) return true;
  return false;
}
console.log(shouldShowBanner(null, { policyVersion: 3, regime: "opt-in" }, 1000)); // true — no decision yet
console.log(shouldShowBanner({ policyVersion: 2, regime: "opt-in", decidedAt: 0 }, { policyVersion: 3, regime: "opt-in" }, 1000)); // true — stale
console.log(shouldShowBanner({ policyVersion: 3, regime: "opt-in", decidedAt: 0 }, { policyVersion: 3, regime: "opt-in" }, 1000)); // false — current
console.log(shouldShowBanner({ policyVersion: 3, regime: "opt-out", decidedAt: 0, optOutExpiry: 500 }, { policyVersion: 3, regime: "opt-out" }, 1000)); // true — window over (now >= expiry)
```

Consequence: the `>=` boundary matters — at exactly the expiry instant the re-ask window is over. The final exercise below adds the state race this example cannot show: two tabs writing receipts at different times.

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
Tier 1 — concept: a receipt proves agreement to the policy version it names, not to any later version.
Tier 2 — approach: compare only the two version numbers and ask whether the saved one predates the current one; equal or newer saved versions keep the existing consent.
Tier 3 — code: `return savedVersion < currentVersion;` — strict less-than, because equality means the user already consented to this policy.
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
Tier 1 — concept: an opt-out preference is honored for a bounded window; once that window is over the user may be re-asked.
Tier 2 — approach: decide whether the current moment falls inside or outside the window, treating the exact expiry instant as outside it.
Tier 3 — code: `return now >= optOutExpiry;` — the `>=` is the point: expiry is inclusive, so the boundary test is the one that catches a `>`.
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
Tier 1 — concept: the banner shows whenever there is no trustworthy consent for the *current* policy and regime.
Tier 2 — approach: check the cases in order of decreasing severity — no saved state at all, then a version mismatch, then a regime change, then (only in an opt-out regime with an expiry recorded) the elapsed window.
Tier 3 — code: guard `!saved`, then `saved.policyVersion < current.policyVersion`, then `saved.regime !== current.regime`, then the `now >= saved.optOutExpiry` check guarded by `current.regime === 'opt-out'` and a numeric-expiry check.
@@solution
function shouldShowBanner(saved, current, now) {
  if (!saved) return true;
  if (saved.policyVersion < current.policyVersion) return true;
  if (saved.regime !== current.regime) return true;
  if (current.regime === 'opt-out' && typeof saved.optOutExpiry === 'number' && now >= saved.optOutExpiry) return true;
  return false;
}

@@exercise Debug the multi-tab receipt race
A naive store uses last-write-wins: `store = incoming`. Two tabs then race — an old tab holding a v2 receipt writes it *after* a new tab saved a v3 receipt, and the stale v2 receipt silently re-authorises trackers. Write `mergeReceipts(current, incoming)` where a receipt is `{ policyVersion: number, decidedAt: number, categories: object }` or `null`. Rules: if either side is `null`, return the other. Otherwise the higher `policyVersion` wins regardless of `decidedAt`. On equal versions, the later `decidedAt` wins. On equal version and equal `decidedAt` (a duplicate delivery), keep `current` — the merge is idempotent.
@@starter
function mergeReceipts(current, incoming) {
  throw new Error("TODO: mergeReceipts");
}
@@tests
check(mergeReceipts(null, { policyVersion: 3, decidedAt: 100, categories: {} }).policyVersion, 3, "null current accepts the incoming receipt");
check(mergeReceipts({ policyVersion: 3, decidedAt: 100, categories: {} }, null).policyVersion, 3, "null incoming keeps the current receipt");
check(mergeReceipts({ policyVersion: 3, decidedAt: 100, categories: {} }, { policyVersion: 2, decidedAt: 999, categories: {} }).policyVersion, 3, "stale version from an old tab must not overwrite a newer policy, even if its decidedAt is later");
check(mergeReceipts({ policyVersion: 3, decidedAt: 100, categories: {} }, { policyVersion: 4, decidedAt: 50, categories: {} }).policyVersion, 4, "higher policy version wins even when its decidedAt is earlier");
check(mergeReceipts({ policyVersion: 3, decidedAt: 100, categories: { analytics: false } }, { policyVersion: 3, decidedAt: 200, categories: { analytics: true } }).categories.analytics, true, "same version: later decision wins");
check(mergeReceipts({ policyVersion: 3, decidedAt: 100, categories: { analytics: false } }, { policyVersion: 3, decidedAt: 100, categories: { analytics: true } }).categories.analytics, false, "exact duplicate delivery keeps current (idempotent)");
@@hint
Tier 1 — concept: receipts are versioned evidence, so a later-arriving receipt is not automatically a better one.
Tier 2 — approach: handle the empty cases first, then compare policy versions before timestamps — version outranks recency, and only within the same version does the later decision win; an exact tie changes nothing.
Tier 3 — code: `if (!current) return incoming; if (!incoming) return current; if (incoming.policyVersion !== current.policyVersion) return incoming.policyVersion > current.policyVersion ? incoming : current; return incoming.decidedAt > current.decidedAt ? incoming : current;`.
@@solution
function mergeReceipts(current, incoming) {
  if (!current) return incoming;
  if (!incoming) return current;
  if (incoming.policyVersion !== current.policyVersion) {
    return incoming.policyVersion > current.policyVersion ? incoming : current;
  }
  return incoming.decidedAt > current.decidedAt ? incoming : current;
}


@@text
## Try it, then Lab 4

Next: **Lab 4 — State Persistence, Versioning & Audit Logs** builds `saveConsent` / `shouldShowBanner` against edge cases, including a stale receipt.

Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, accept the banner, then press **Policy v… (bump)**. Expected: the stored receipt is flagged stale and non-essential trackers are treated as unconsented until you decide again — the versioning rule from this lesson, live.

