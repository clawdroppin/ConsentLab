@@lesson adtech2_rtb_identity RTB, Cookie Sync & Identity Resolution
@@concepts rtb, cookie-sync, identity, dsp

@@objectives
- Trace an RTB bid request and cookie sync as consent-governed data flows, not as neutral plumbing.
- Apply more than one gate before a bid request leaves: storage, purpose/vendor, ad_user_data for hashed identifiers, and regime rules.
- Strip identifiers safely and rank post-cookie identity options without overstating any single key.

@@text
Behind every "personalized ad" is a milliseconds-scale auction and a messy identity graph. A CMP engineer doesn't run the exchange, but must understand what the signals do — because every sync and every bid is a data flow your consent state must govern.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Strip without mutating.** Bid-request filters must never touch the original object — immutability first:

```javascript
const identifiers = { cookieId: "abc", emailHash: "deadbeef", gpp: false };
function stripEmail(ids) {
  const out = { ...ids };
  delete out.emailHash;
  return out;
}
const stripped = stripEmail(identifiers);
console.log("stripped:", stripped, "| original untouched:", "emailHash" in identifiers);
```

**2. The bid request IS the consent decision.** Same auction, two payloads — identifiers only with consent:

```javascript
function bidRequest(userIds, consentGranted) {
  return { page: "/product/1", identifiers: consentGranted ? userIds : null };
}
console.log("EU, no consent:", bidRequest({ cookieId: "abc" }, false));
console.log("EU, consented:", bidRequest({ cookieId: "abc" }, true));
// Teaching simplification: one boolean stands in for several distinct gates
// (see "One flag is not consent" below). And "no identifiers" is not "no
// data": the bid request still discloses the page URL, IP, referrer, and
// consent string itself — contextual bidding is identifier-free, not
// disclosure-free.
```

**3. Cookie syncs map IDs across vendors.** Each hop is a storage/access event — model the chain:

```javascript
const idGraph = new Map([["exchange-1", "dsp-7"], ["dsp-7", "dataprovider-3"]]);
function followChain(start, hops) {
  let id = start; const path = [id];
  for (let i = 0; i < hops; i++) { const next = idGraph.get(id); if (!next) break; id = next; path.push(id); }
  return path;
}
console.log(followChain("exchange-1", 5)); // every hop leaks referrer/IP metadata
```

**4. Hashed PII is the post-cookie identity key.** Simulate the stable key (real life: SHA-256):

```javascript
const fakeHash = (s) => "h:" + [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) >>> 0, 5381);
const user = { email: "user@example.com" };
console.log("identity key:", fakeHash(user.email.toLowerCase().trim()), "- normalized BEFORE hashing");
```

**5. Trace the journey, produce the ROPA.** Every hop is a processing activity:

```javascript
function traceJourney() {
  return [
    { stage: "page load", activity: "storage/access", consentNeeded: true },
    { stage: "bid request", activity: "data transfer to exchanges", consentNeeded: "identifiers only" },
    { stage: "cookie sync", activity: "cross-domain storage", consentNeeded: true },
    { stage: "conversion pixel", activity: "measurement", consentNeeded: "purpose 7" },
  ];
}
console.log(traceJourney().length, "processing activities to register in ROPA");
```

## Real-Time Bidding in 60 seconds

1. User loads a page carrying an ad slot.
2. The slot's description is broadcast to ad exchanges (Prebid/OpenRTB-style): URL, sizes, user identifiers (cookie IDs, GPP/TCF strings, GPC).
3. **DSPs** (demand-side platforms) score the impression in <100ms and bid.
4. Highest bid wins; the creative renders. The user's browser may receive a **cookie sync** / pixel from the winner.

What this means for consent: the bid request *is* a transfer of user-associated data to third parties. In EU, without consent, the bid request must carry no user identifiers (contextual only); with consent, it carries the identity graph. Your CMP's consent string/GPP section is literally a field in the bid request.

## One flag is not consent

A single `consentGranted` boolean — the shape of the code above — is a teaching simplification, and it misleads in four ways. Real gating is per-flow, per-purpose, and per-regime:

- **Storage/access gate (ePrivacy):** each cookie set/read and each cookie sync needs consent *before it runs*, independently of what the auction later decides. A sync firing because "the user consented to marketing" while the sync's purpose was never granted is still a violation.
- **Purpose/vendor gate (GDPR + TCF/GPP):** a bid request discloses identifiers to specific vendors for specific purposes. Consent to one purpose (say, measurement) does not authorize identifiers for targeting, and the consent string itself must accurately reflect the granular choices — not a global on/off.
- **User-data transmission gate (Consent Mode `ad_user_data`):** sending hashed, user-provided data (email, phone) to a platform is a *distinct* switch from `ad_personalization` / `ad_storage`. Identity resolution on hashed PII needs both the identity-resolution purpose and this transmission switch; either one off means the hash stays home. A hash is pseudonymous personal data, not anonymized data, so this gate is a legal decision, not a technical nicety.
- **Regime gate (US / Japan):** in the US this is usually an opt-out regime (sale/share, GPC) rather than EU-style prior consent, and in Japan it is notice-first for external sends with consent only for the Art. 31 matching use — the same bid request is governed three different ways depending on where the user is. There is no universal "consent gate" to flip.

The filter exercise at the end encodes three of these gates (`personalization`, `identityResolution`, `userDataTransmission`) so the distinction is executable, not just prose. The audit view below follows the same rule: check each hop against *its own* gate.

## Cookie sync & the identity graph

A **cookie sync** is a redirect chain that maps one vendor's ID to another's (your exchange ID ↔ DSP ID ↔ data-provider ID). The result is the **identity graph**: a many-to-one mapping of device/browser identifiers used for frequency capping, audience targeting, and cross-site retargeting.

Consent engineering implications:
- Cookie syncs are **storage + access** events → ePrivacy consent required in EU *before* any sync runs.
- Syncs leak: each hop sees the referrer chain and IPs. A "blocked" tracker that still participates in a sync chain is a classic audit finding.
- **Identity resolution** vendors (LiveRamp, ID5, Tapad...) exist precisely to rebuild identity after third-party cookie deprecation — they operate on first-party + hashed-email + consented-signal data. Your consent object must say whether identity resolution is permitted (it's a purpose, not a technicality).

## Post-third-party-cookie identity

With Chrome's third-party cookie phasebacks (reversed in 2024-25, but state laws + Safari ITP + Firefox ETP keep pressure on):
- **First-party context** wins: server-side tagging (adtech3) moves syncs behind your domain.
- **Hashed PII** (email → SHA-256) becomes the stable key — which is why CAPI/enhanced conversions exist, and why *consent for user-data transmission* (ad_user_data in Consent Mode) is a distinct legal switch. Hashing does not anonymize: a SHA-256 of an email is still personal (pseudonymous) data, linkable by anyone who can guess the input, so it needs the same basis/consent discipline as the raw value — plus retention and access limits.
- **Platform-cooked identity** (Google's signed IDs, Meta's) shifts power to platforms — a strategic reason CMPs must track which identity source a vendor uses.

## The audit view

When auditing an ad stack, trace one user journey end-to-end: page load → bid request (what identifiers?) → sync chain (who maps whom?) → render → conversion pixel. Every hop is a processing activity for ROPA (law2). The CMP's job: ensure each hop fires only when the corresponding consent purpose is granted — and that the audit log proves it.

@@quiz
In an RTB auction, what is the bid request from a consent perspective?
* A transfer of user-associated data (identifiers, consent strings) to third parties — governed by consent purposes
- Purely anonymous network noise
- A server-to-server call with no user data
- A cookie set by the exchange
? Bid requests carry identifiers and consent signals; in EU without consent they must be identifier-free (contextual only) — but still disclose page, IP, referrer, and the consent string, so contextual is not zero-disclosure. Which identifiers may go to which vendor for which purpose is a granular TCF/GPP decision, not one global flag.

@@quiz
Why are cookie syncs a consent problem in the EU?
* They are storage/access events requiring prior consent, and each hop leaks referrer/IP data
- They are too slow
- They violate GDPR Article 9
- They cannot be blocked
? ePrivacy covers any storage/access — syncs set/read cookies across domains, so they need consent before firing, and the redirect chain leaks metadata.

@@quiz
After third-party cookie restrictions, what becomes the stable identity key for conversion measurement?
* Hashed first-party data (e.g., SHA-256 of email) and server-side identifiers
- Third-party cookies, unchanged
- The IP address alone
- Nothing — measurement is impossible
? Hashed PII + first-party/server-side identity replaced third-party cookies as the measurement backbone (CAPI, enhanced conversions). A hash of an email is still pseudonymous personal data — it needs its own basis/consent (the ad_user_data switch), not a free pass because it looks encoded.

@@drill
Name the three parties in a basic RTB chain (the side with the user's attention, the side buying, and the marketplace).
= publisher, demand-side platform (DSP/advertiser), ad exchange (SSP side)
= publisher, advertiser/DSP, exchange
? Publisher (supply), DSP/advertiser (demand), exchange/SSP (marketplace).

@@flashcards
RTB :: real-time bidding — sub-100ms auctions for each impression
Bid request :: the impression + identifiers + consent signals broadcast to exchanges
DSP :: demand-side platform — buys impressions on behalf of advertisers
SSP :: supply-side platform — sells publisher inventory
Cookie sync :: redirect chain mapping vendor IDs — storage/access, needs consent
Identity graph :: many-to-one mapping of identifiers used for targeting/frequency
Identity resolution :: vendor rebuilding identity post-3rd-party-cookie (hashed email, first-party)
Contextual bidding :: bid requests without user identifiers — the no-consent fallback; still sends page/IP/referrer/consent string
ad_user_data :: distinct Consent Mode switch for transmitting hashed user-provided data — identity resolution needs it AND the identity purpose

@@exercise Warm-up: Strip one identifier
The bid-request filter removes fields without mutating the input. First, practice the strip: write `stripEmail(identifiers)` that takes `{ cookieId, emailHash, gpp }` and returns a NEW object identical to the input but WITHOUT the `emailHash` key. The input object must be unchanged.
@@starter
function stripEmail(identifiers) {
  throw new Error("TODO: implement stripEmail");
}
@@tests
const id = { cookieId: "abc", emailHash: "x", gpp: "DBAENA" };
const out = stripEmail(id);
check(out.cookieId, "abc", "cookieId kept");
check(out.gpp, "DBAENA", "gpp kept");
check(out.emailHash, undefined, "emailHash stripped");
check(id.emailHash, "x", "input not mutated");
check(out === id, false, "new object returned");
@@hint
Copy with spread, then `delete` on the copy: `const out = { ...identifiers }; delete out.emailHash; return out;`
@@solution
function stripEmail(identifiers) {
  const out = { ...identifiers };
  delete out.emailHash;
  return out;
}
@@exercise Warm-up: Count identifiers safely
Bid requests may carry `identifiers: null` (stripped) or omit it entirely. Write `countIdentifiers(request)` that returns the number of keys in `request.identifiers`, or `0` when it is `null`/`undefined` — never throw.
@@starter
function countIdentifiers(request) {
  throw new Error("TODO: implement countIdentifiers");
}
@@tests
check(countIdentifiers({ identifiers: { cookieId: "a", emailHash: "b", gpp: "c" } }), 3, "three identifiers");
check(countIdentifiers({ identifiers: null }), 0, "null identifiers");
check(countIdentifiers({}), 0, "missing key");
check(countIdentifiers({ identifiers: {} }), 0, "empty object");
@@hint
`request.identifiers ? Object.keys(request.identifiers).length : 0`.
@@solution
function countIdentifiers(request) {
  return request.identifiers ? Object.keys(request.identifiers).length : 0;
}
@@exercise Write a bid-request consent filter
Write `filterBidRequest(request, consent)` returning a *new* request object with user-identifying fields stripped when consent is missing. `request` = `{ site: 'shopdemo.example', identifiers: { cookieId: 'abc', emailHash: 'x', gpp: 'DBAENA' }, consentStrings: { tcf: 'CPxxx' } }`. `consent` = `{ personalization: boolean, identityResolution: boolean, userDataTransmission: boolean }` — three distinct gates, not one: `personalization` is the purpose gate, `identityResolution` permits identity matching on the hash, and `userDataTransmission` (Consent Mode `ad_user_data`) permits sending hashed user-provided data at all. Rules: if `!consent.personalization` → remove `identifiers` entirely (set to null) and remove `consentStrings.tcf`. Otherwise keep `cookieId` and `gpp`, but remove `emailHash` when `!consent.identityResolution` OR `!consent.userDataTransmission` — a hash needs both gates. Keep everything only when all three are true. Never mutate the input.
@@starter
function filterBidRequest(request, consent) {
  throw new Error("TODO: filterBidRequest");
}
@@tests
const req = { site: 'shopdemo.example', identifiers: { cookieId: 'abc', emailHash: 'x', gpp: 'DBAENA' }, consentStrings: { tcf: 'CPxxx' } };
const none = filterBidRequest(req, { personalization: false, identityResolution: false, userDataTransmission: false });
check(none.identifiers, null, "no personalization strips identifiers");
check(none.consentStrings.tcf, undefined, "tcf removed");
check(req.identifiers.cookieId, 'abc', "input not mutated");
const partial = filterBidRequest(req, { personalization: true, identityResolution: false, userDataTransmission: true });
check(partial.identifiers.cookieId, 'abc', "cookieId kept");
check(partial.identifiers.gpp, 'DBAENA', "gpp kept");
check(partial.identifiers.emailHash, undefined, "emailHash stripped without identityResolution");
const noTransmission = filterBidRequest(req, { personalization: true, identityResolution: true, userDataTransmission: false });
check(noTransmission.identifiers.cookieId, 'abc', "cookieId kept without userDataTransmission");
check(noTransmission.identifiers.emailHash, undefined, "emailHash stripped without ad_user_data");
const full = filterBidRequest(req, { personalization: true, identityResolution: true, userDataTransmission: true });
check(full.identifiers.emailHash, 'x', "emailHash kept only when all three gates pass");
check(full.consentStrings.tcf, 'CPxxx', "tcf kept");
@@hint
Deep-copy with spread; branch on `personalization` first, then delete `emailHash` unless BOTH `identityResolution` and `userDataTransmission` are true. Never mutate the original.
@@solution
function filterBidRequest(request, consent) {
  const out = { ...request };
  if (!consent.personalization) {
    out.identifiers = null;
    out.consentStrings = { ...request.consentStrings };
    delete out.consentStrings.tcf;
    return out;
  }
  out.identifiers = { ...request.identifiers };
  if (!consent.identityResolution || !consent.userDataTransmission) delete out.identifiers.emailHash;
  return out;
}

@@text
## Sources & check date

Checked **2026-12-21**. Real-time bidding and cookie-sync behaviour as described by exchange and DSP documentation in the lesson; identity practices change with vendor and browser policy. This lesson is a teaching model of consent gates, not a legal determination for a specific vendor or exchange.
