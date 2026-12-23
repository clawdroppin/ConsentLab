@@lesson adtech2_rtb_identity RTB, Cookie Sync & Identity Resolution
@@concepts rtb, cookie-sync, identity, dsp

@@objectives
- Trace an RTB bid request and cookie sync as consent-governed data flows, not as neutral plumbing.
- Apply more than one gate before a bid request leaves: storage, purpose/vendor, ad_user_data for hashed identifiers, and regime rules.
- Strip identifiers safely and rank post-cookie identity options without overstating any single key.

@@text
## Prerequisites

- Required: **adtech1** (TCF/GPP decoded decisions — the consent strings that travel *inside* a bid request) and **eng3** (Consent Mode `ad_user_data` — the distinct hashed-PII transmission switch).
- Optional: **law2** (ROPA — every hop below is a processing activity) and **web1** (storage/access consent before any cookie read or write).
- Japan's Art. 31 matching rule is named once, as a forward reference: Japan is stage 6, after this lesson. Do not treat it as taught here — decide the EU/US cases first, then read the Japan gate as "matching needs consent; a plain external send is notice-first" and confirm it in japan2/japan5.

## Why it matters

A bid request leaves your page in under 100 ms and takes identifiers, a consent string, the page URL, and the visitor's IP with it to an exchange and then to DSPs. If your filter strips identifiers on one flag — say, `marketing` — while the request still carries a hashed email because a second gate (`ad_user_data`) was never checked, you have leaked the most identifying field in the payload while the audit log shows "blocked". Consent here is per gate, per purpose, per regime: this lesson makes each gate executable, on an OpenRTB-shaped request, so the leak is visible in the tests rather than in an audit finding.

## Worked example: one request, three gates, regime first

Run each block, then read the prose — the code is the concept. The request below is OpenRTB-shaped (`id`, `site`, `device`, `bidfloor`), not a toy `{ cookieId: "abc" }`. The email hash is a realistic SHA-256 hex shape (an example value, not computed here); the demo hash in block 1 is **not** SHA-256 and must never leave this lesson.

**1. Strip without mutating — and never confuse a demo hash with SHA-256.**

```javascript
const request = {
  id: "req_9f2c-41ad", bidfloor: 1.25,
  site: { page: "https://shopdemo.example/product/42" },
  device: { ua: "Mozilla/5.0", ip: "203.0.113.7" },
  user: { ids: [{ source: "exchange-1", id: "u_8f3a1c" }], email_hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" },
  regs: { gpp: "DBAAQgAAAAAAAAAA~BAAQgAAAAAAAAAA", gpp_sid: "8", usp: "1YNN" },
};
function stripEmailHash(req) {
  const out = { ...req, user: { ...req.user } };
  delete out.user.email_hash;
  return out;
}
const stripped = stripEmailHash(request);
console.log("hash present after strip?", "email_hash" in stripped.user, "| original untouched:", "email_hash" in request.user);

// Demo-only, non-cryptographic hash (djb2-style). Weak, and NOT SHA-256:
// a dictionary attack recovers low-entropy emails from it instantly.
const demoHash = (s) => "h:" + [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) >>> 0, 5381);
console.log("demoHash is a teaching stub only — production uses SHA-256 (or a keyed HMAC), normalized input first");
```

**2. The bid request IS the consent decision — regime and GPC first, then per-gate.**

```javascript
function filterBidRequest(request, consent, region, gpc) {
  if (region === "US" && gpc === true) {
    // Applicable-state sale/share opt-out: identifiers stay home, the GPP signal itself may travel.
    return { ...request, user: null };
  }
  if (!consent.personalization) { // EU storage/purpose gate
    const out = { ...request, user: null, regs: { ...request.regs } };
    delete out.regs.gpp; // no identifier-bearing consent payload without the purpose grant
    return out;
  }
  const out = { ...request, user: { ...request.user } };
  if (!consent.identityResolution || !consent.userDataTransmission) delete out.user.email_hash; // a hash needs BOTH gates
  return out;
}
const all = { personalization: true, identityResolution: true, userDataTransmission: true };
console.log("EU all gates:", !!filterBidRequest(request, all, "EU", false).user?.email_hash);
console.log("EU no identityResolution:", !!filterBidRequest(request, { ...all, identityResolution: false }, "EU", false).user?.email_hash);
console.log("CA + GPC:", filterBidRequest(request, all, "US", true).user); // null — GPC wins over consent flags
```

**3. Cookie syncs map IDs across vendors — each hop is a storage/access event.**

```javascript
const idGraph = new Map([["exchange-1", "dsp-7"], ["dsp-7", "dataprovider-3"]]);
function followChain(start, hops) {
  let id = start; const path = [id];
  for (let i = 0; i < hops; i++) { const next = idGraph.get(id); if (!next) break; id = next; path.push(id); }
  return path;
}
console.log(followChain("exchange-1", 5)); // every hop sees the referrer chain and IP
```

## Real-Time Bidding in 60 seconds

1. User loads a page carrying an ad slot.
2. The slot's description is broadcast to ad exchanges (Prebid/OpenRTB-style): URL, sizes, user identifiers (cookie IDs, GPP/TCF strings, GPC).
3. **DSPs** (demand-side platforms) score the impression in <100ms and bid.
4. Highest bid wins; the creative renders. The user's browser may receive a **cookie sync** / pixel from the winner.

What this means for consent: the bid request *is* a transfer of user-associated data to third parties. In EU, without consent, the bid request must carry no user identifiers (contextual only); with consent, it carries the identity graph. Your CMP's consent string/GPP section is literally a field in the bid request — `regs.gpp` above, with `gpp_sid` saying which state section governs it.

## One flag is not consent

A single `consentGranted` boolean is a teaching simplification, and it misleads in four ways. Real gating is per-flow, per-purpose, and per-regime:

- **Storage/access gate (ePrivacy):** each cookie set/read and each cookie sync needs consent *before it runs*, independently of what the auction later decides. A sync firing because "the user consented to marketing" while storage was never granted is still a violation.
- **Purpose/vendor gate (GDPR + TCF/GPP):** a bid request discloses identifiers to specific vendors for specific purposes. Consent to one purpose (say, measurement) does not authorize identifiers for targeting, and the consent string itself must accurately reflect the granular choices — not a global on/off.
- **User-data transmission gate (Consent Mode `ad_user_data`):** sending hashed, user-provided data (email, phone) to a platform is a *distinct* switch from `ad_personalization` / `ad_storage`. Identity resolution on hashed PII needs both the identity-resolution purpose and this transmission switch; either one off means the hash stays home. A hash is pseudonymous personal data, not anonymized data, so this gate is a legal decision, not a technical nicety.
- **Regime gate (US / Japan):** in the US this is usually an opt-out regime (sale/share, GPC) rather than EU-style prior consent, and in Japan it is notice-first for external sends with consent only for the Art. 31 matching use — the same bid request is governed three different ways depending on where the user is. There is no universal "consent gate" to flip. (Japan detail: forward reference only — see Prerequisites.)

The filter exercise at the end encodes these gates on the OpenRTB shape above. The audit view below follows the same rule: check each hop against *its own* gate.

## Cookie sync & the identity graph

A **cookie sync** is a redirect chain that maps one vendor's ID to another's (your exchange ID ↔ DSP ID ↔ data-provider ID). The result is the **identity graph**: a many-to-one mapping of device/browser identifiers used for frequency capping, audience targeting, and cross-site retargeting.

Consent engineering implications:
- Cookie syncs are **storage + access** events → ePrivacy consent required in EU *before* any sync runs.
- Syncs leak: each hop sees the referrer chain and IPs. A "blocked" tracker that still participates in a sync chain is a classic audit finding.
- **Identity resolution** vendors (LiveRamp, ID5, Tapad...) exist precisely to rebuild identity after third-party cookie deprecation — they operate on first-party + hashed-email + consented-signal data. Your consent object must say whether identity resolution is permitted (it's a purpose, not a technicality).

## Post-third-party-cookie identity

With Chrome's third-party cookie phasebacks (reversed in 2024-25, but state laws + Safari ITP + Firefox ETP keep pressure on):
- **First-party context** wins: server-side tagging (adtech3) moves syncs behind your domain.
- **Hashed PII** (email → SHA-256) becomes the stable key — which is why CAPI/enhanced conversions exist, and why *consent for user-data transmission* (`ad_user_data` in Consent Mode) is a distinct legal switch. Hashing does not anonymize: a SHA-256 of an email is still personal (pseudonymous) data, linkable by anyone who can guess the input, so it needs the same basis/consent discipline as the raw value — plus retention and access limits. Do not present a demo hash (block 1) as SHA-256; the algorithm and the normalization (lowercase/trim *before* hashing) are both part of the key.
- **Platform-cooked identity** (Google's signed IDs, Meta's) shifts power to platforms — a strategic reason CMPs must track which identity source a vendor uses.

Ranking post-cookie options is a decision, not a list: first-party context is strongest, then hashed PII (only with both gates above), then platform identity — and fingerprinting sits last, consent-only. adtech5 turns that ranking into an eligibility exercise with freshness and browser support; here the filter exercise proves the gates, and the sync exercise proves the regime gate.

## The audit view

When auditing an ad stack, trace one user journey end-to-end: page load → bid request (what identifiers?) → sync chain (who maps whom?) → render → conversion pixel. Every hop is a processing activity for ROPA (law2). The CMP's job: ensure each hop fires only when the corresponding consent purpose is granted — and that the audit log proves it.

## Misconceptions, named

- **"Contextual bidding sends nothing about the user."** Correction: identifier-free is not disclosure-free — the request still carries page URL, IP, referrer, and the consent string itself.
- **"A hash is anonymous."** Correction: SHA-256 of a low-entropy email is pseudonymous and dictionary-reversible. It needs the same basis, retention, and access discipline as the raw value, plus the `ad_user_data` switch.
- **"If marketing is consented, the sync may run."** Correction: a sync is a storage/access event with its own gate. Marketing consent does not substitute for storage consent in the EU.
- **"GPC is a US-only detail."** Correction: GPC is an applicable-state opt-out (CA and other states on phased schedules). In the EU it has no opt-out force; treating it as a global veto blocks lawful traffic, and ignoring it in CA leaks sale/share data.
- **"Japan needs EU-style prior consent for every external send."** Correction: Japan is notice-first for external sends; consent is required only for the Art. 31 *matching* use. Forward reference — confirm in japan2/japan5.

## Decision scenario — work it before the quizzes

An OpenRTB request from a California visitor arrives with `user.email_hash` set, `regs.gpp_sid: "8"` (usca), and `Sec-GPC: 1`. Consent flags read: personalization true, identityResolution true, userDataTransmission true. A teammate says "all three gates pass, ship it". Which gate did they miss, and what should the request carry? The quizzes use the same shape with the GPC header moved to France, or with one of the three gates flipped — the answer changes by gate, not by keyword.

@@quiz
A California visitor sends `Sec-GPC: 1` on a bid request whose consent flags are all true (personalization, identityResolution, userDataTransmission). What may the request carry?
* No user identifiers — the applicable-state sale/share opt-out beats all three consent flags
- The hashed email, because identityResolution and userDataTransmission both pass
- All identifiers, because consent flags override GPC
- Contextual fields only, but the GPP string must be deleted too
? GPC is checked first for an applicable state: it is an opt-out of sale/share, not a consent grant to be outvoted by flags. The hash option applies the two transmission gates but misses the regime gate; the "consent overrides" option reverses the precedence; and the GPP-deletion option over-strips — the GPP signal itself may travel (it records the opt-out), only the identifiers stay home.

@@quiz
An EU visitor granted personalization and userDataTransmission, but **not** identityResolution. The OpenRTB request carries `user.ids` and `user.email_hash`. What should the filter keep?
* The `ids` array, but strip `email_hash` — a hash needs identityResolution AND userDataTransmission
- Everything, because personalization covers identity use
- Nothing, because any missing gate strips the whole user object
- Only `email_hash`, because userDataTransmission is the decisive switch
? Hashed-PII identity resolution needs both switches. The "personalization covers it" option collapses three gates into one; the strip-everything option over-applies a gate that only governs the hash; and the hash-only option inverts the rule — the hash is the field that needs the most gates, not the least.

@@quiz
A hashed email (SHA-256) is sent to a platform for identity resolution. Which description is correct?
* Pseudonymous personal data — still personal, linkable by dictionary attack, needing basis, retention limits, and the `ad_user_data` switch
- Anonymous data — hashing removes it from personal-data law
- Anonymous data, provided the hash is long enough
- Personal data only if the platform can reverse it with the original database
? Length does not anonymize a low-entropy input: anyone who can guess the email can recompute its hash and link it. The "needs the database" option narrows pseudonymity to a technicality — linkability by guessing is enough. The correct option keeps purpose, access, retention, and the transmission switch attached to the hash.

@@quiz
A cookie sync fires for an EU visitor who granted marketing but never granted storage/access. What is the audit finding?
* The sync is itself a storage/access event — marketing consent does not substitute for the storage gate
- No finding: marketing consent covers the sync chain
- No finding: syncs only leak referrer data, not cookies
- A finding only if the sync sets a third-party cookie
? ePrivacy gates the storage/access act itself, before any purpose question. The "covers it" option substitutes a purpose grant for a storage grant; the referrer option understates the act (syncs set/read cookies across domains); and the third-party-only option misses that first-party storage is gated too.

@@quiz
The same bid request, but the visitor is geolocated to France and sends `Sec-GPC: 1`. EU consent for personalization is granted. What changes because of GPC?
* Nothing — GPC has no opt-out force in the EU; the granted personalization consent governs
- All identifiers strip, because GPC is a global opt-out
- The GPP section must be removed from the request
- Hashed PII strips, because GPC blocks `ad_user_data` everywhere
? GPC's force is state-gated. In France the EU consent gates decide; the global-veto, GPP-removal, and `ad_user_data` options all treat GPC as a worldwide switch, which is exactly the misconception adtech1 and adtech4 probe from the header side.

@@drill
Decide each hop from the facts (do not reuse the previous answer): (1) EU visitor, storage granted, marketing denied — may a cookie sync run? (2) US visitor, `Sec-GPC: 1` — may a marketing pixel fire? (3) Japan visitor, notice published, no consent — may a plain external send of the cookie value run, and may the recipient match it to personal data?
= block the sync (storage gate needs purpose match — marketing denied), block the pixel (GPC opt-out), allow the plain send (notice-first) but block matching (Art. 31 needs consent)
= block sync, block pixel, send allowed, matching blocked
? Hop (1) fails because the sync's purpose (marketing) is denied even though storage is granted — one gate passing is not enough. Hop (2) is the regime gate. Hop (3) splits notice from consent: a plain external send is notice-first, but Art. 31 matching is the consent-gated use. Answering "all blocked" or "all allowed" from a single flag misses each split.

@@flashcards
An impression auction must finish in under 100 ms before the page renders an ad. What process is that, and what is it called? :: Real-time bidding: sub-100ms auctions for each impression, run as the page loads. The deadline is why identity signals travel with the request — there is no time for a second consent round-trip mid-auction.
An exchange receives an OpenRTB-shaped impression with identifiers and consent signals from many bidders. What is that payload? :: An OpenRTB-shaped impression broadcast to exchanges: identifiers plus consent signals sent to many bidders at once. Because consent signals ride with the bid, a wrong signal is disclosed to every bidder, not just one vendor.
An advertiser buys impressions through a platform that bids on its behalf. Which side of the auction is that? :: The demand-side platform (DSP): it buys impressions on behalf of advertisers. Confusing DSP and SSP inverts who represents whom — and who must gate on consent.
A publisher sells its inventory through a platform that represents the supply side. What is that platform? :: The supply-side platform (SSP): it sells publisher inventory to bidders. The publisher's consent decisions must reach the SSP before it can sell the impression honestly.
Two vendors exchange redirect hops to map each other's IDs onto one user. What is this, and why does it need consent? :: Cookie syncing: a redirect chain mapping vendor IDs onto one user. Each hop is storage/access and a third-party disclosure, so it needs the same consent basis as any tracker — a sync chain is an audit red flag, not plumbing.
A vendor links many identifiers — cookie IDs, emails, device IDs — into one many-to-one person record for targeting. What is that structure? :: An identity graph: a many-to-one mapping of identifiers used for targeting and frequency control. Building it is processing of personal data; the graph's edges are only as lawful as the consent behind each identifier.
Third-party cookies are gone, so a vendor rebuilds identity from hashed email and first-party data. What is that process called? :: Vendor identity rebuilding post-third-party-cookie, from hashed email and first-party data. Rebuilding identity does not escape consent: a hashed email is still pseudonymous personal data, so the rebuild needs a basis and a retention limit.
Analytics is denied, so you bid on page content, IP and referrer with no user identifiers. What fallback is that, and what still leaks? :: The no-consent contextual fallback: bid on page content, IP and referrer with no user identifiers. It still sends page, IP and referrer signals — 'no identifiers' is not 'no data', so keep the fallback minimal and disclosed.
You want to transmit hashed user-provided data for ads, but marketing consent alone does not cover it. Which separate switch governs that, and what else is required? :: A distinct Consent Mode switch for transmitting hashed user-provided data (ad_user_data in the Google mapping), separate from marketing consent. Identity resolution needs that switch AND the relevant identity purpose — one without the other must not send the hash.
You hash an email with SHA-256 and call it anonymous. Why is that wrong, and what do you still need? :: A hash is pseudonymous personal data, not anonymous: dictionary attacks can reverse common emails. It still needs a lawful basis, retention limit and, in the Google mapping, the ad_user_data switch. Calling it anonymous drops every safeguard.
A bid request from California carries GPC, but the same bid in the EU does not. How do you evaluate the signal, and when does it apply? :: Evaluate applicability first: GPC is an applicable-state sale/share opt-out, checked before consent flags, and inert in the EU. A state-blind GPC check would suppress EU bids the visitor never opted out of — or miss California bids that must be suppressed.
In Japan you match cookie-derived data to a platform's personal data, while another send is a plain external transmission. Which needs consent and which is notice-first? :: Matching cookie-derived related information to personal data needs consent (Art. 31: recipient obtains it, source confirms and records); a plain external transmission is notice-first under the external-transmission rules. Publication never substitutes for Art. 31 consent.

@@exercise Strip one identifier without mutating
The bid-request filter removes fields without mutating the input. Write `stripEmailHash(user)` that takes a `user` object shaped like `{ ids: [{ source, id }], email_hash }` and returns a NEW object identical to the input but WITHOUT the `email_hash` key. The input object must be unchanged.
@@starter
function stripEmailHash(user) {
  throw new Error("TODO: implement stripEmailHash");
}
@@tests
const user = { ids: [{ source: "exchange-1", id: "u_8f3a1c" }], email_hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" };
const out = stripEmailHash(user);
check(JSON.stringify(out.ids), JSON.stringify([{ source: "exchange-1", id: "u_8f3a1c" }]), "ids kept — stripping the hash must not drop the cookie id");
check(out.email_hash, undefined, "email_hash stripped");
check(user.email_hash !== undefined, true, "input not mutated — the filter must never touch the caller's object");
check(out === user, false, "new object returned");
@@hint
Tier 1 — concept: the filter is a pure transformation — the caller's request must be reusable after the call.
Tier 2 — approach: build a shallow copy of the user object first, then remove the field from the copy only.
Tier 3 — code: `const out = { ...user }; delete out.email_hash; return out;`
@@solution
function stripEmailHash(user) {
  const out = { ...user };
  delete out.email_hash;
  return out;
}
@@exercise Write a bid-request consent filter
Write `filterBidRequest(request, consent, region, gpc)` returning a *new* request object. `request` is OpenRTB-shaped: `{ id, site, device, user: { ids, email_hash }, regs: { gpp, gpp_sid, usp } }`. `consent` = `{ personalization, identityResolution, userDataTransmission }` (three distinct gates). `region` is `'EU'` or `'US'`; `gpc` is a boolean. Rules, in order: (1) if `region === 'US'` and `gpc === true`, set `user` to `null` (applicable-state sale/share opt-out) and keep `regs` untouched; (2) else if `!consent.personalization`, set `user` to `null` and delete `regs.gpp` (no identifier-bearing payload without the purpose grant); (3) otherwise keep `user.ids`, but delete `user.email_hash` when `!consent.identityResolution` OR `!consent.userDataTransmission` — a hash needs both gates. Keep everything only when all three gates pass. Never mutate the input, at any depth you touch.
@@starter
function filterBidRequest(request, consent, region, gpc) {
  throw new Error("TODO: filterBidRequest");
}
@@tests
const req = { id: "req_9f2c", site: { page: "https://shopdemo.example/product/42" }, device: { ip: "203.0.113.7" }, user: { ids: [{ source: "exchange-1", id: "u_8f3a1c" }], email_hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" }, regs: { gpp: "DBAAQgAAAAAAAAAA~BAAQgAAAAAAAAAA", gpp_sid: "8", usp: "1YNN" } };
const all = { personalization: true, identityResolution: true, userDataTransmission: true };
const caGpc = filterBidRequest(req, all, "US", true);
check(caGpc.user, null, "CA + GPC strips user entirely even with all consent flags true — regime gate runs first");
check(caGpc.regs.gpp !== undefined, true, "GPC keeps regs.gpp — the signal itself may travel, only identifiers stay home");
const euNone = filterBidRequest(req, { personalization: false, identityResolution: false, userDataTransmission: false }, "EU", false);
check(euNone.user, null, "EU without personalization strips user (contextual only)");
check(euNone.regs.gpp, undefined, "EU without personalization deletes regs.gpp — no identifier-bearing payload without the purpose grant");
check(req.user.ids[0].id, "u_8f3a1c", "input not mutated at depth");
const noIdRes = filterBidRequest(req, { personalization: true, identityResolution: false, userDataTransmission: true }, "EU", false);
check(noIdRes.user.ids.length, 1, "ids kept when only identityResolution fails");
check(noIdRes.user.email_hash, undefined, "email_hash stripped without identityResolution — a hash needs BOTH gates");
const noTransmit = filterBidRequest(req, { personalization: true, identityResolution: true, userDataTransmission: false }, "EU", false);
check(noTransmit.user.email_hash, undefined, "email_hash stripped without ad_user_data, even with identityResolution");
const full = filterBidRequest(req, all, "EU", false);
check(full.user.email_hash !== undefined, true, "email_hash kept only when all three gates pass");
check(full.regs.gpp !== undefined, true, "regs kept when all gates pass");
const frGpc = filterBidRequest(req, all, "EU", true);
check(frGpc.user.email_hash !== undefined, true, "EU + GPC: GPC is inert, consent gates decide — do not apply the US branch to the EU");
@@hint
Tier 1 — concept: check the regime (US + GPC) before any consent flag, and treat the hashed email as needing two gates, not one.
Tier 2 — approach: branch in the order stated — GPC, then personalization, then the hash — copying `user` and `regs` before deleting anything from them.
Tier 3 — code: for the hash branch, `if (!consent.identityResolution || !consent.userDataTransmission) delete out.user.email_hash;`
@@solution
function filterBidRequest(request, consent, region, gpc) {
  if (region === "US" && gpc === true) {
    return { ...request, user: null };
  }
  if (!consent.personalization) {
    const out = { ...request, user: null, regs: { ...request.regs } };
    delete out.regs.gpp;
    return out;
  }
  const out = { ...request, user: { ...request.user } };
  if (!consent.identityResolution || !consent.userDataTransmission) delete out.user.email_hash;
  return out;
}
@@exercise Decide a cookie sync by regime
Write `shouldSync(facts)` returning a boolean for whether a cookie sync (exchange → DSP hop) may run. `facts` = `{ region: 'EU'|'US'|'JP', storageGranted, marketingGranted, gpc, noticePublished, isMatching }`. Rules, derived from the facts, not pre-digested: EU requires `storageGranted` AND `marketingGranted` (a sync is a storage/access event *and* a marketing purpose — one grant is not enough). US blocks when `gpc === true`; otherwise `marketingGranted` suffices (opt-out regime). JP: a plain external send (`isMatching === false`) is allowed when `noticePublished === true` (notice-first); matching (`isMatching === true`) additionally requires `marketingGranted` as the consent stand-in. Anything else fails closed.
@@starter
function shouldSync(facts) {
  throw new Error("TODO: shouldSync");
}
@@tests
check(shouldSync({ region: "EU", storageGranted: true, marketingGranted: true, gpc: false, noticePublished: false, isMatching: false }), true, "EU: storage AND marketing both granted — the sync may run");
check(shouldSync({ region: "EU", storageGranted: false, marketingGranted: true, gpc: false, noticePublished: false, isMatching: false }), false, "EU: marketing grant does not substitute for the storage gate — sync is storage/access first");
check(shouldSync({ region: "EU", storageGranted: true, marketingGranted: false, gpc: false, noticePublished: false, isMatching: false }), false, "EU: storage grant does not substitute for the marketing purpose");
check(shouldSync({ region: "US", storageGranted: false, marketingGranted: true, gpc: true, noticePublished: false, isMatching: false }), false, "US + GPC blocks the sync even with marketing granted — regime gate first");
check(shouldSync({ region: "US", storageGranted: false, marketingGranted: true, gpc: false, noticePublished: false, isMatching: false }), true, "US opt-out: marketing grant without GPC allows the sync");
check(shouldSync({ region: "JP", storageGranted: false, marketingGranted: false, gpc: false, noticePublished: true, isMatching: false }), true, "JP plain external send is notice-first — published notice suffices, no consent needed");
check(shouldSync({ region: "JP", storageGranted: false, marketingGranted: false, gpc: false, noticePublished: true, isMatching: true }), false, "JP matching needs consent — notice alone does not authorise Art. 31 matching");
check(shouldSync({ region: "JP", storageGranted: false, marketingGranted: false, gpc: false, noticePublished: false, isMatching: false }), false, "JP without a published notice fails closed");
check(shouldSync({ region: "JP", storageGranted: false, marketingGranted: true, gpc: false, noticePublished: true, isMatching: true }), true, "JP matching with notice + consent grant may run");
@@hint
Tier 1 — concept: each regime splits the decision differently — EU needs two gates, the US needs the absence of an opt-out, Japan splits plain sends from matching.
Tier 2 — approach: branch on region first; inside EU test both grants, inside US test the opt-out signal, inside JP test notice, then matching.
Tier 3 — code: `if (facts.region === "EU") return facts.storageGranted === true && facts.marketingGranted === true;`
@@solution
function shouldSync(facts) {
  if (facts.region === "EU") {
    return facts.storageGranted === true && facts.marketingGranted === true;
  }
  if (facts.region === "US") {
    if (facts.gpc === true) return false;
    return facts.marketingGranted === true;
  }
  if (facts.region === "JP") {
    if (facts.noticePublished !== true) return false;
    if (facts.isMatching === true) return facts.marketingGranted === true;
    return true;
  }
  return false;
}

@@text
## Try it, then adtech3 and Lab 10

There is no lab immediately after this lesson — next is **adtech3 (Server-Side Tagging, CAPI & sGTM)**, then **Lab 10 — Server-side consent relay** grades the same per-signal, per-vendor decisions server-side, where `analytics_storage` and `ad_storage` are checked separately rather than collapsed into one flag. Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and open DevTools → Network. Expected: identifier-bearing trackers stay BLOCKED until you decide. The sandbox models the region gate, not OpenRTB payloads — adtech3 and Lab 10 are where the payload-level stripping is graded.

@@text
## Sources & check date

Checked **2026-12-21**. Real-time bidding and cookie-sync behaviour as described by exchange and DSP documentation in the lesson; identity practices change with vendor and browser policy. This lesson is a teaching model of consent gates, not a legal determination for a specific vendor or exchange.
