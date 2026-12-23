@@lesson adtech1_tcf_gpp TCF v2.4, GPP & the Consent String Economy
@@concepts tcf, gpp, iab, strings

@@objectives
- Keep the four layers apart: TCF consent string (Europe), GPP container, legacy 4-character USP, and the GPC browser signal.
- Decode a TC string, enforce Purpose 1's vendor-consent gate, and apply the 13-month TC-string validity cap.
- Interpret a legacy USP string such as 1YNN and explain why GPC in France does not override valid TCF consent.

@@text
## Prerequisites

- Required: **web1** (the 4 KB cookie budget — why long consent strings live in localStorage) and **eng2** (policy versions and receipts — the same re-prompt idea as a TCF version bump).
- Optional: **eng3** (Consent Mode v2 — the Google bridge, named once below) and **law2** (why evidence retention is purpose-specific, not set by the 13-month clock).
- Nothing here requires Labs 8–9 yet; they grade the decoded-object decisions this lesson builds.

## Why it matters

A vendor tells you "we never received consent for Purpose 3". Your banner log says the user accepted everything. Both can be true: the TC string you emitted had `vendorConsents["347"] = 0` while `purposeConsents["3"] = 1`, and the vendor gate comes first. If you cannot decode the string segment by segment and read the decoded Core fields in order — vendor gate, then purpose coverage — you cannot find that bug, and you will "fix" it by re-prompting users who already consented. The same failure in the US layers looks like searching a raw GPP string for the character `7` and calling that a section lookup. This lesson is the decode ring: read the artifact, decide in gate order, fail closed on anything malformed.

## Worked example: decode before you decide

Run each block, then read the prose — the code is the concept. Block 1 is the whole lesson in miniature: segment the raw string, then apply the two gates to a **decoded** Core String. (Bit-decoding the base64url segments is library work; what you reason about, and what Labs 8–9 grade, is the segment structure plus the decoded fields.)

**1. Segment the raw string, then gate on decoded fields.**

```javascript
const tcString = "CQSbk4AQSbk4ANwAAAENAwCgAAAAAAAAAAYgACPAAAAA.IDKQA4AAgAKAGQAygAAA.YAAAAAAAAAAA";
function tcSegmentKinds(raw) {
  const parts = raw.split(".");
  if (parts.length < 2 || parts.some((p) => !p)) return [];
  return ["core", "disclosed-vendors", "publisher-tc"].slice(0, parts.length);
}
console.log("segments:", tcSegmentKinds(tcString)); // 3 segments, in order

// A decoded Core String (as a real decoder returns it) for one vendor:
const decoded = { vendorConsents: { "347": 1 }, purposeConsents: { "3": 1, "1": 1 }, purposeLegitInterests: {} };
const LI_PURPOSES = new Set([1, 2, 7, 8, 9, 10, 11]);
function canFire(decoded, vendorId, purpose) {
  if (!decoded || !Number.isInteger(purpose) || purpose < 1 || purpose > 11) return false;
  if (decoded.vendorConsents?.[String(vendorId)] !== 1) return false;      // gate 1: vendor
  if (decoded.purposeConsents?.[String(purpose)] === 1) return true;        // gate 2a: consent
  return LI_PURPOSES.has(purpose) && decoded.purposeLegitInterests?.[String(purpose)] === 1; // gate 2b: LI, only where LI survives
}
console.log("347, Purpose 3:", canFire(decoded, 347, 3));   // true — both gates pass
console.log("999, Purpose 1:", canFire(decoded, 999, 1));   // false — Purpose 1 still needs the vendor gate
console.log("347, Purpose 4:", canFire(decoded, 347, 4));   // false — no purpose coverage at all
```

**2. USP is four characters, read by position.**

```javascript
function readUsp(s) {
  return { version: s[0], offered: s[1], saleOptOut: s[2], shareOptOut: s[3] };
}
console.log("1YNN:", readUsp("1YNN")); // offered, opted out of NEITHER — not an opt-out
console.log("1YYN:", readUsp("1YYN")); // offered, sale opt-out = Y
```

**3. GPP: split on `~` at the wire; look sections up only after decoding.**

```javascript
// Shape-only example (section payloads abbreviated): the wire operation is the split.
// Never search the raw text for a section id or an "optedOut" field — decoding is per-section.
const gppRaw = "DBAAQgAAAAAAAAAA~BAAQgAAAAAAAAAA~CAAQgAAAAAAAAAA";
console.log("wire sections:", gppRaw.split("~").length); // 3 — header first, then sections

// Decisions happen on the decoded payload, not the raw string:
const decodedGpp = { header: { type: 3, version: 1 }, sections: { "7": { optedOut: false }, "8": { optedOut: true } } };
console.log("usNat (7) opted out?", decodedGpp.sections["7"].optedOut); // false — presence is not an opt-out
console.log("usca (8) opted out?", decodedGpp.sections["8"].optedOut);  // true — read the state section, not USNat
```

## TCF v2.4 in one page

The **TCF** (Transparency & Consent Framework, IAB Europe; v2.4, May 2026) governs consent for programmatic advertising in the EEA/UK. The version history matters: 2.3 (Apr 2025) made the Disclosed Vendors segment mandatory, and 2.2 (May 2023) removed legitimate interest for Purposes 3–6. Names below are the live GVL (`vendorListVersion` 190, 2026-12-17) — re-check before asserting them in production; the GVL changes weekly.

- **Purposes** (the *why* — 11 in the live GVL): 1 **Store and/or access information on a device**, 2 **Use limited data to select advertising**, 3 **Create profiles for personalised advertising**, 4 **Use profiles to select personalised advertising**, 5 **Create profiles to personalise content**, 6 **Use profiles to select personalised content**, 7 **Measure advertising performance**, 8 **Measure content performance**, 9 **Understand audiences through statistics or combinations of data from different sources**, 10 **Develop and improve services**, 11 **Use limited data to select content**.
- **Special Purposes** (legal-interest-only, not consent toggles): 1 **Ensure security, prevent and detect fraud, and fix errors**, 2 **Deliver and present advertising and content**, 3 **Save and communicate privacy choices**.
- **Features** (the *how* — currently 3): 1 **Match and combine data from other data sources**, 2 **Link different devices**, 3 **Identify devices based on information transmitted automatically**.
- **Special Features** (highest sensitivity — each needs its own opt-in in `specialFeatureOptins`): 1 **Use precise geolocation data** (radius under 500 m), 2 **Identify devices based on information actively requested** (device scanning). Precise geolocation is a *special feature*, not Purpose 10 and not Feature 4 — there is no Feature 4 in the live GVL.
- **Vendors**: registered companies in the GVL, each declaring the purposes, special purposes, features, and special features they claim, on a consent or legitimate-interest basis. There is no stable vendor count to quote — it changes weekly; read the live GVL instead of hardcoding a figure.
- **The TC string**: dot-separated base64url segments — **Core String** (vendor/purpose consent and legitimate-interest bits, plus `created`/`lastUpdated` day-level timestamps, CMP and GVL versions), **Disclosed Vendors** (mandatory since 2.3), and an optional **Publisher TC** segment. It carries per-vendor consent and per-purpose consent/legitimate-interest state; vendors decode it to decide what they may do. Vendor IDs are plain numbers in the GVL and in the TC string — there is no `vendor-42` alias form, and purpose numbers run 1–11 only (purpose 0 is not a purpose).
- **Purpose 1 is not exempt from the vendor gate.** "Store and/or access information on a device" still needs `vendorConsents[vendorId] === 1` plus purpose coverage (purpose consent, or legitimate interest where the vendor declared Purpose 1 on that basis). A string with no vendor consent for a vendor does **not** fire that vendor for Purpose 1 — the old "Purpose 1 is automatic" shortcut is wrong. The same two-gate shape applies to every purpose; legitimate interest covers only Purposes 1, 2, 7, 8, 9, 10, and 11 (it was removed for 3–6 in 2.2).
- **Maximum validity — 13 months**: re-surface consent at least every **13 months**; a TC string older than that is stale and must be re-consented / re-issued, even if your own `policyVersion` is unchanged. This is a TCF-only clock: it is not the US 12-month opt-out re-ask window (California opt-outs only), and neither duration sets how long you keep consent-record evidence — that retention is purpose-specific, per policy/DPA (law2).
- **GCID vs consent**: the string is the *legal* artifact; the Google Client ID cookie is the *technical* one. Consent Mode v2 (eng3) is the bridge for Google properties.

## Three US layers — do not merge them

US signals travel in three distinct layers. Each has its own format, and a parser or gate written for one layer does not apply to another.

### Layer 1 — Legacy USP: the 4-character string

The **US Privacy String (USP)** is a fixed 4-character, version-1 string. It is the *legacy* national signal, now carried (deprecated) as GPP section 6 (`uspv1`).

| Position | Meaning |
|---|---|
| char 0 — `1` | version |
| char 1 — `Y`/`N` | the business **offers** a sale/share opt-out mechanism |
| char 2 — `Y`/`N` | the user **has opted out of sale** |
| char 3 — `Y`/`N` | the user **has opted out of share** (cross-context behavioral advertising) |

Canonical example — `1YNN`: version 1, opt-out offered, and the user has opted out of **neither** sale nor share. Char 1 is *offered*, not *opted out*: `1YNN` is not an opt-out, and `1YYN` (char 2 = `Y`) is. A malformed USP (wrong length, non-`1` version, non-`Y`/`N` flags) is untrustworthy — fail closed.

### Layer 2 — GPP 1.0: the versioned container

The **Global Privacy Platform** (IAB; core specification **1.0**, final September 2022, clarifications November 2023 — there is no GPP 1.1 core) generalizes this into one container: a **required header**, then **sections** joined by `~`, with dot-separated subsections. On the wire, sections are Fibonacci-encoded base64url — each section is decoded independently with a real GPP decoder, and field lookups happen on the decoded payload, never by searching raw traffic. Section IDs are versioned per section spec (the IDs below are the current registry, 1–27):

- **3** — the GPP header itself (required; type 3, version 1).
- **2** — `tcfeuv2` (TCF v2 for the EEA/UK) and **5** — `tcfcav1` (TCF for Canada).
- **6** — `uspv1`, the deprecated legacy USP above.
- **7** — `usnat`: the **MSPA US National** signal. It is a *single* common signal for MSPA signatories — not a set of per-state opt-outs, and not a catch-all for every US state law.
- **8–27** — individual US state sections, one per state (e.g. 8 `usca`, 9 `usva`, 10 `usco`, 11 `usut`, 12 `usct`, 16 `ustx`, 17 `usde`). A visitor's state law is read from *its* section, not from USNat.

A CMP emits the header plus the sections that apply to the visitor's regime; vendors read what applies. Knowing *which section* a signal lives in is the difference between a working opt-out and a compliance incident. A decoded GPP payload whose header version is 1.1, that carries the deprecated section 6, or that contains an unknown section id is not a usable signal — fail closed rather than guessing.

### Layer 3 — GPC: a browser signal, not a section

**Global Privacy Control** is not a GPP section and not part of either string above. It is a reusable browser signal — `navigator.globalPrivacyControl` in JavaScript and the `Sec-GPC: 1` request header on the wire — that a GPP payload may reference as a subsection. Legally it is an **applicable-state opt-out of sale/sharing**: California requires honoring it as a valid opt-out, and other states recognize universal opt-out mechanisms on phased-in, state-specific schedules. It is **not a global override**: it has no statutory opt-out force in the EU or Japan, and it says nothing about consent for analytics. Gate on *state applicability first*, then on the signal — never let a bare `gpc === true` veto every regime.

## Misconceptions, named

- **"Purpose 1 is automatic."** Correction: Purpose 1 uses the same two gates as every purpose — vendor consent plus purpose coverage. A missing vendor bit blocks it (worked example, block 1).
- **"Legitimate interest covers any purpose."** Correction: LI was removed for Purposes 3–6 in TCF 2.2. It survives only for 1, 2, 7, 8, 9, 10, 11. An LI bit for Purpose 3 is not coverage.
- **"1YNN means the user opted out."** Correction: char 1 is *offered*. `1YNN` opted out of neither; the opt-outs live in chars 2 and 3.
- **"The US 12-month rule is the TCF cap."** Correction: 13 months is the TCF validity cap; 12 months is a US (California) opt-out re-ask window. Different clocks, different regimes.
- **"GPC is a GPP section / a global veto."** Correction: GPC is a browser signal with opt-out force only in applicable US states. In France it changes nothing about valid TCF consent.
- **"I can grep the raw GPP string for section 7."** Correction: sections are independently Fibonacci-encoded. Split on `~` for wire shape, decode each section, then look fields up in the decoded payload.
- **"Vendor ids are `vendor-42` strings."** Correction: GVL vendor ids are plain numbers (347, 512…). Keying decoded maps by alias strings is the bug Labs 8–9 will not accept.

## Decision scenario — work it before the quizzes

A decoded Core String arrives for vendor **512**: `vendorConsents: { "512": 1 }`, `purposeConsents: { "3": 0, "7": 0 }`, `purposeLegitInterests: { "3": 1, "7": 1 }`, and the string is 14 months old. A support ticket asks: may vendor 512 fire for Purpose 3, for Purpose 7, and in general? Do not answer from keywords — apply gate order (vendor, then purpose coverage, then freshness) and name which gate blocks each case. The quizzes below use the same shape with different vendors, purposes, and ages; the exercises make you encode the order.

## Why strings matter to a CMP engineer

- **Debugging**: a vendor says "we didn't get consent" — you decode the string and check the vendor/purpose bit. Tools: IAB's TCF decoder, GPP debugger extension.
- **Emission correctness**: wrong TC string version, missing GPP header/section, or stale string = the exact failures DPAs and ad partners flag. (GPC is a browser signal, not a section to emit.)
- **Storage**: strings are long (hundreds of bytes to KBs) → they belong in localStorage/IndexedDB, not cookies (web1's 4KB lesson applies).
- **Rotation**: TCF policy versions change; a string encoded under an old version must be re-consented when the framework version bumps (2.3 → 2.4 included) — same versioning logic as policyVersion (eng2) — and every TC string goes stale at the 13-month maximum validity regardless of version.

@@quiz
A decoded Core String has `vendorConsents: { "512": 1 }`, `purposeConsents: { "7": 0 }`, and `purposeLegitInterests: { "7": 1 }`. May vendor 512 fire for Purpose 7 (Measure advertising performance)?
* Yes — the vendor gate passes, and legitimate interest is valid coverage for Purpose 7
- No — `purposeConsents["7"]` is 0, so purpose coverage is missing
- No — legitimate interest never counts as purpose coverage
- Yes — a vendor consent alone authorizes every purpose
? The vendor gate passes first. Purpose coverage is consent OR legitimate interest, and Purpose 7 is one of the purposes where LI survives (1, 2, 7–11). The purpose-consent-only option ignores the LI bit; the "LI never counts" option overgeneralises the 2.2 removal, which hit Purposes 3–6; and the vendor-alone option skips gate 2 entirely.

@@quiz
A visitor's legacy USP string is `1YNY`. What has the user actually done?
* Opted out of share (cross-context behavioral advertising) only — sale opt-out is N
- Opted out of sale only, because the third character is the sale flag
- Opted out of both sale and share, because two flags are Y
- Refused the opt-out mechanism entirely, because the second character is Y
? Read by position: char 1 = offered (Y), char 2 = sale opt-out (N), char 3 = share opt-out (Y). The sale-only option swaps chars 2 and 3; the both-opted-out option counts the "offered" flag as an opt-out; and the refusal option mistakes "offered" for "refused" — `1YNN` (neither) is the baseline, not a refusal.

@@quiz
A decoded GPP payload is valid (header type 3, version 1) with `sections: { "7": { optedOut: false }, "8": { optedOut: true } }`. A California visitor sends no GPC. May a seller fire marketing for this visitor?
* No — the California section (8) is opted out, even though USNat (7) is not
- Yes — USNat (7) is the US signal and it says not opted out
- Yes — a valid header means the payload authorizes firing
- No — section 8 is present, so any presence of a state section blocks firing
? State law is read from the visitor's own state section: usca (8) is opted out, so marketing blocks. The USNat option uses the wrong section — USNat is a single MSPA national signal, not a per-state override. The header option confuses payload validity with consent. The presence option blocks on section existence instead of its `optedOut` value.

@@quiz
A TC string is 14 months old, but every vendor and purpose bit needed is granted and the TC policy version is current. May the vendor fire on it?
* No — the string is past the 13-month maximum validity and is stale, whatever the bits say
- Yes — all required bits are granted, so the string is usable
- Yes — the policy version is unchanged, so consent is still current
- No — only because the US 12-month re-ask window has passed
? Freshness is a separate gate from the bits: past 13 months the string must be re-surfaced, even with perfect grants and an unchanged version. The bits-only option ignores the clock; the version option conflates framework version with age; the 12-month option applies the wrong regime's clock to a TCF string.

@@quiz
A visitor in France sends `Sec-GPC: 1` and holds valid TCF consent for a marketing vendor. What changes?
* Nothing legally — GPC has no opt-out force in France, so the TCF consent still governs
- Marketing blocks, because `Sec-GPC: 1` is a universal opt-out
- Marketing blocks, because GPC must be emitted as a GPP section in the TC string
- Marketing fires because GPC grants analytics consent
? GPC's opt-out force is state-gated: it applies where a US state's law recognises it, not in the EU. The universal-veto option drops the applicability check; the GPP-section option confuses a browser signal with a container section; and the last option inverts the signal — GPC says opt out of sale/sharing, it never grants consent.

@@quiz
A decoded Core String has `vendorConsents: { "347": 1 }`, `purposeConsents: { "1": 0 }`, and `purposeLegitInterests: { "1": 1 }`. May vendor 347 store/access information on the device (Purpose 1)?
* Yes — vendor gate passes and legitimate interest is valid coverage for Purpose 1
- No — `purposeConsents["1"]` is 0, and Purpose 1 needs purpose consent specifically
- No — legitimate interest was removed for every purpose in TCF 2.2
- Yes — Purpose 1 is automatic and needs neither gate
? Purpose 1 is gated like every purpose, but LI is valid coverage for it (LI survives for 1, 2, 7–11; only 3–6 lost it). The purpose-consent-only option ignores the LI bit; the "all LI removed" option overstates 2.2; and the automatic option is the Purpose-1-bypass misconception the vendor gate exists to defeat.

@@drill
Decide from this decoded Core String: `vendorConsents: { "347": 0, "512": 1 }`, `purposeConsents: { "1": 1, "3": 1 }`, `purposeLegitInterests: { "1": 1 }`. For each pair — 347/Purpose 1, 512/Purpose 3, 512/Purpose 1 — say fire or block, and name the gate.
= block 347/Purpose 1 (no vendor consent), fire 512/Purpose 3, fire 512/Purpose 1
= 347/1 block, 512/3 fire, 512/1 fire
? Vendor gate first: 347 has no vendor consent, so Purpose 1's purpose consent (and even its LI bit) cannot rescue it — the Purpose-1-bypass error. 512 passes the vendor gate and both purposes are consented. A purpose-only reading fires 347 wrongly; a vendor-only reading blocks 512 wrongly.

@@flashcards
A European publisher must tell each ad vendor whether it may run, in a format every vendor decodes the same way. Which framework and vocabulary supplies that? :: The IAB Transparency & Consent Framework (TCF, IAB Europe) for the EEA/UK: a shared consent vocabulary so every vendor decodes the same string the same way. Without a common vocabulary, each vendor interprets consent differently and the gate diverges.
A vendor's docs cite an older framework version for purposes, features and vendors. Which version is current, and what does it cover? :: TCF v2.4 (May 2026) is current, covering purposes, special purposes, features, special features and vendors. A string encoded under an old version must be re-consented when the framework version bumps — version drift invalidates the signal, not just the label.
Your CMP must emit one portable string carrying vendor consent, purpose consent and legitimate-interest bits. How is that TC string structured? :: Dot-separated base64url segments in fixed order: Core String, then Disclosed Vendors (mandatory since TCF 2.3), then optional Publisher TC. The Core String carries vendor/purpose consent and legitimate-interest bits; a missing or empty segment means fail closed, never guess.
You must serve US state signals and the EU TC string through one required header. Which umbrella platform, and how are its sections joined and decoded? :: The Global Privacy Platform (GPP) 1.0: a required header plus versioned sections (IDs 1-27), joined with '~' and decoded per section. GPP is the umbrella; there is no GPP 1.1 core — teaching one would corrupt the string.
A GPP payload has a section 7 signal covering many US states at once instead of per-state opt-outs. What is that section? :: GPP section 7, the single MSPA US National common signal: one national signal covering many states at once, not per-state opt-outs. Per-state detail lives in sections 8-27 — conflating the national signal with state sections misreads the opt-outs.
You need a separate GPP section for Colorado and Texas, not one US-wide flag. Which section range is per-state, and what are a couple of examples? :: GPP sections 8-27, one per state — e.g. 8 usca, 10 usco, 12 usct, 16 ustx. A US-wide flag cannot express that a visitor opted out in Colorado but not Texas, so state sections are the granularity the gate needs.
A legacy US signal arrives as exactly four characters before GPP section 6 is retired. What does each character encode? :: The legacy 4-character US Privacy String (deprecated GPP section 6, uspv1): version, offered, sale opt-out, share opt-out. It is deprecated and section 6 is being retired — decode it for legacy traffic, but do not build new signals on it.
You decode a legacy USP string as 1YNN. What has the user actually done? :: Version 1, opt-out offered, opted out of neither sale nor share — not an opt-out. Reading only the 'Y' as an opt-out inverts the signal and would suppress sale/share the user never opted out of.
A browser sends navigator.globalPrivacyControl = true in the US but not in Berlin. What kind of signal is this, and is it a GPP section or a global override? :: A browser signal (navigator.globalPrivacyControl / Sec-GPC: 1), an applicable-state sale/share opt-out. It is not a GPP section and not a global override: it is inert in the EU/Japan and state-gated in the US.
Your vendor gate must check against the live registry of TCF vendors rather than a hard-coded list. Which registry, and how fresh was it at the last check? :: The Global Vendor List: the live registry of TCF vendors (vendorListVersion 190, last updated 2026-12-17, names checked 2026-12-21). A hard-coded list goes stale weekly — gate against the live list and re-check before asserting vendor names in production.
A teammate treats 'use precise geolocation' as a purpose. Why is that the wrong bucket, and how do purposes and features differ? :: Purposes are the why (legal bases for processing); features are the how (technical capabilities). Precise geolocation is a capability — a feature — not a purpose, so gating it as purpose consent applies the wrong test.
A vendor argues Purpose 1, 'store and/or access information on a device', bypasses its vendor consent. Does it? :: No. Purpose 1 still requires vendor consent: both gates must pass — vendor consent AND purpose coverage. A purpose covering the act does not rescue a vendor the visitor never consented to.
A teammate maps precise geolocation to Purpose 10. What does Purpose 10 actually cover? :: Purpose 10 is 'Develop and improve services' — not geolocation. Mapping geolocation to it hides a capability behind a purpose and lets the tag fire on the wrong basis; geolocation belongs in special features.
You need a separate opt-in just for precise geolocation, distinct from purpose consent. Where does it live? :: In specialFeatureOptins, under 'Use precise geolocation data': an own opt-in distinct from purpose consent. Without it, purpose consent alone must not unlock precise location.
Decoded core: vendor 347 consent is 0 but Purpose 3 consent is 1. May vendor 347 fire? :: No — block. The vendor gate runs before purpose coverage: vendorConsents[347] = 0 fails first, so Purpose 3 consent cannot rescue an un-consented vendor. Legitimate interest for Purpose 3 would also fail, since LI was removed for Purposes 3-6 in TCF 2.2.

@@exercise Name the segments of a TC string
A raw TC string is dot-separated base64url segments in fixed order: Core String, then Disclosed Vendors (mandatory since TCF 2.3), then optional Publisher TC. Write `tcSegmentKinds(raw)` returning `["core", "disclosed-vendors"]` for a two-segment string, `["core", "disclosed-vendors", "publisher-tc"]` for three, and `[]` for anything malformed (not a string, fewer than two segments, or any empty segment) — fail closed, never guess a missing segment.
@@starter
function tcSegmentKinds(raw) {
  throw new Error("TODO: implement tcSegmentKinds");
}
@@tests
check(JSON.stringify(tcSegmentKinds("CQSbk4AQSbk4ANwAAAENAwCgAAAAAAAAAAYgACPAAAAA.IDKQA4AAgAKAGQAygAAA")), JSON.stringify(["core", "disclosed-vendors"]), "two segments: core + mandatory Disclosed Vendors");
check(JSON.stringify(tcSegmentKinds("CQSbk4AQSbk4ANwAAAENAwCgAAAAAAAAAAYgACPAAAAA.IDKQA4AAgAKAGQAygAAA.YAAAAAAAAAAA")), JSON.stringify(["core", "disclosed-vendors", "publisher-tc"]), "three segments: publisher-tc is optional, not required");
check(JSON.stringify(tcSegmentKinds("only-one-segment")), JSON.stringify([]), "one segment: missing mandatory Disclosed Vendors — fail closed");
check(JSON.stringify(tcSegmentKinds("core.")), JSON.stringify([]), "empty trailing segment is malformed, not a publisher-tc segment");
check(JSON.stringify(tcSegmentKinds(null)), JSON.stringify([]), "null input fails closed, does not throw");
check(JSON.stringify(tcSegmentKinds("a.b.c.d")), JSON.stringify(["core", "disclosed-vendors", "publisher-tc"]), "extra segments beyond the known three are ignored, order preserved");
@@hint
Tier 1 — concept: segment order is fixed, and a missing mandatory segment means the string is unusable rather than "probably fine".
Tier 2 — approach: first reject non-strings and empty segments, then map position to kind, capping at the three known kinds.
Tier 3 — code: `const parts = raw.split(".");` then check `parts.length < 2 || parts.some((p) => !p)` before slicing the kind names.
@@solution
function tcSegmentKinds(raw) {
  if (typeof raw !== "string") return [];
  const parts = raw.split(".");
  if (parts.length < 2 || parts.some((p) => !p)) return [];
  return ["core", "disclosed-vendors", "publisher-tc"].slice(0, Math.min(parts.length, 3));
}
@@exercise Decide a vendor fire from a decoded Core String
Write `canFire(decoded, vendorId, purpose)` for a decoded Core String shaped like `{ vendorConsents: { "347": 1 }, purposeConsents: { "1": 1 }, purposeLegitInterests: { "1": 1 }, specialFeatureOptins: {} }`. Gate order: (1) `decoded` must be an object and `purpose` an integer in 1–11, else `false`; (2) vendor gate — `vendorConsents[String(vendorId)]` must be `1`, else `false` (Purpose 1 included); (3) purpose coverage — `purposeConsents[String(purpose)] === 1`, or legitimate interest where `purpose` is one of 1, 2, 7, 8, 9, 10, 11 and `purposeLegitInterests[String(purpose)] === 1`. Anything else is `false`. This is the Lab 8 decision shape — change one load-bearing fact from the worked example (LI for Purpose 3) and the answer flips.
@@starter
function canFire(decoded, vendorId, purpose) {
  throw new Error("TODO: implement canFire");
}
@@tests
check(canFire({ vendorConsents: { "347": 1 }, purposeConsents: { "3": 1 }, purposeLegitInterests: {} }, 347, 3), true, "vendor + purpose consent fires (re-read the two gates)");
check(canFire({ vendorConsents: { "347": 0 }, purposeConsents: { "3": 1 }, purposeLegitInterests: {} }, 347, 3), false, "vendor consent missing blocks even when purpose is granted — vendor gate first");
check(canFire({ vendorConsents: { "347": 0 }, purposeConsents: { "1": 1 }, purposeLegitInterests: {} }, 347, 1), false, "Purpose 1 without vendor consent blocks — no Purpose-1 bypass");
check(canFire({ vendorConsents: { "347": 1 }, purposeConsents: { "1": 0 }, purposeLegitInterests: { "1": 1 } }, 347, 1), true, "Purpose 1 with vendor consent + LI fires — LI survives for Purpose 1");
check(canFire({ vendorConsents: { "347": 1 }, purposeConsents: { "7": 0 }, purposeLegitInterests: { "7": 1 } }, 347, 7), true, "Purpose 7 with LI fires — LI survives for 7-11");
check(canFire({ vendorConsents: { "347": 1 }, purposeConsents: { "3": 0 }, purposeLegitInterests: { "3": 1 } }, 347, 3), false, "Purpose 3 with LI only blocks — LI was removed for Purposes 3-6 in TCF 2.2");
check(canFire({ vendorConsents: { "347": 1 }, purposeConsents: { "0": 1 }, purposeLegitInterests: {} }, 347, 0), false, "purpose 0 is not a purpose — range-check 1-11, do not trust the map");
check(canFire(null, 347, 3), false, "null decoded string fails closed, does not throw");
check(canFire({ vendorConsents: { "512": 1 }, purposeConsents: { "3": 1 }, purposeLegitInterests: {} }, 347, 3), false, "unknown vendor id blocks — a grant for another vendor does not transfer");
@@hint
Tier 1 — concept: two gates in order — vendor first, then purpose coverage — and legitimate interest is not coverage for every purpose.
Tier 2 — approach: validate the decoded object and the purpose range, test the vendor bit, then test purpose consent, then test LI only for the purposes where LI survives.
Tier 3 — code: `const LI_PURPOSES = new Set([1, 2, 7, 8, 9, 10, 11]);` then `decoded.vendorConsents?.[String(vendorId)] !== 1` returns false before any purpose check.
@@solution
function canFire(decoded, vendorId, purpose) {
  if (!decoded || typeof decoded !== "object") return false;
  if (!Number.isInteger(purpose) || purpose < 1 || purpose > 11) return false;
  if (decoded.vendorConsents?.[String(vendorId)] !== 1) return false;
  if (decoded.purposeConsents?.[String(purpose)] === 1) return true;
  const LI_PURPOSES = new Set([1, 2, 7, 8, 9, 10, 11]);
  return LI_PURPOSES.has(purpose) && decoded.purposeLegitInterests?.[String(purpose)] === 1;
}
@@exercise Decode a legacy USP string
Write `parseUSP(str)` returning `{ valid, version, saleOptOutOffered, userOptedOutSale, userOptedOutShare }`. A USP is exactly 4 characters: version `1`, then three `Y`/`N` flags (offered, sale opt-out, share opt-out). Malformed input — not a string, wrong length, version other than `1`, or any flag other than `Y`/`N` — returns `{ valid: false }` with no other fields and never throws. This matches the Lab 9 shape, including the `1YNN` baseline.
@@starter
function parseUSP(str) {
  throw new Error("TODO: implement parseUSP");
}
@@tests
check(JSON.stringify(parseUSP("1YNN")), JSON.stringify({ valid: true, version: 1, saleOptOutOffered: true, userOptedOutSale: false, userOptedOutShare: false }), "1YNN: offered, opted out of neither — char 1 is offered, not an opt-out");
check(JSON.stringify(parseUSP("1YYN")), JSON.stringify({ valid: true, version: 1, saleOptOutOffered: true, userOptedOutSale: true, userOptedOutShare: false }), "1YYN: sale opt-out in char 2 only");
check(JSON.stringify(parseUSP("1YNY")), JSON.stringify({ valid: true, version: 1, saleOptOutOffered: true, userOptedOutSale: false, userOptedOutShare: true }), "1YNY: share opt-out in char 3 only");
check(JSON.stringify(parseUSP("1NNN")), JSON.stringify({ valid: true, version: 1, saleOptOutOffered: false, userOptedOutSale: false, userOptedOutShare: false }), "1NNN: not offered, no opt-outs — valid, not an error");
check(JSON.stringify(parseUSP("1XNN")), JSON.stringify({ valid: false }), "invalid flag char fails closed");
check(JSON.stringify(parseUSP("2YNN")), JSON.stringify({ valid: false }), "version other than 1 fails closed");
check(JSON.stringify(parseUSP("1YN")), JSON.stringify({ valid: false }), "wrong length fails closed");
check(JSON.stringify(parseUSP(null)), JSON.stringify({ valid: false }), "null fails closed, does not throw");
@@hint
Tier 1 — concept: position is meaning — char 1 is "offered", chars 2 and 3 are the two opt-outs — and malformed strings are untrustworthy, not partially readable.
Tier 2 — approach: validate shape first (string, length, version, flag alphabet), then map each character to its named field.
Tier 3 — code: guard with `if (typeof str !== "string" || str.length !== 4 || str[0] !== "1") return { valid: false };` then check every flag with `/^[YN]$/`.
@@solution
function parseUSP(str) {
  if (typeof str !== "string" || str.length !== 4 || str[0] !== "1") return { valid: false };
  if (!/^[YN]$/.test(str[1]) || !/^[YN]$/.test(str[2]) || !/^[YN]$/.test(str[3])) return { valid: false };
  return {
    valid: true,
    version: 1,
    saleOptOutOffered: str[1] === "Y",
    userOptedOutSale: str[2] === "Y",
    userOptedOutShare: str[3] === "Y",
  };
}
@@exercise Split a raw GPP string and validate a decoded GPP payload
Two functions, one wire lesson: (1) `splitGppSections(raw)` — the only wire-level operation taught here — returns the raw `~`-joined sections unchanged (an array), or `[]` for non-strings and empty input. Do not decode fields from the raw text. (2) `parseGPP(decoded)` validates a decoded payload shaped like `{ header: { type: 3, version: 1 }, sections: { "7": { optedOut: false }, "8": { optedOut: true } } }` and returns `{ valid: false }` unless the header is exactly type 3 / version 1, `sections` is an object, and every section id is an integer 1–27 other than 6 (the deprecated `uspv1` must not drive decisions). When valid, return `{ valid: true, type: 3, version: 1, usNat, usCa, sections }` with `usNat`/`usCa` set to the section 7 / 8 objects, or `null` when that section is absent.
@@starter
function splitGppSections(raw) {
  throw new Error("TODO: implement splitGppSections");
}
function parseGPP(decoded) {
  throw new Error("TODO: implement parseGPP");
}
@@tests
check(JSON.stringify(splitGppSections("DBAAQgAAAAAAAAAA~BAAQgAAAAAAAAAA~CAAQgAAAAAAAAAA")), JSON.stringify(["DBAAQgAAAAAAAAAA", "BAAQgAAAAAAAAAA", "CAAQgAAAAAAAAAA"]), "wire shape: split on ~ only, sections returned raw and un-decoded");
check(JSON.stringify(splitGppSections("only-one")), JSON.stringify(["only-one"]), "single section returns as a one-element array");
check(JSON.stringify(splitGppSections("")), JSON.stringify([]), "empty raw string has no sections");
check(JSON.stringify(splitGppSections(null)), JSON.stringify([]), "null fails closed, does not throw");
check(parseGPP({ header: { type: 3, version: 1 }, sections: { "7": { optedOut: false }, "8": { optedOut: true } } }).valid, true, "header type 3 version 1 with state sections is valid");
check(parseGPP({ header: { type: 3, version: 1 }, sections: { "7": { optedOut: false }, "8": { optedOut: true } } }).usCa.optedOut, true, "usCa reads section 8, not USNat section 7");
check(parseGPP({ header: { type: 3, version: 1 }, sections: { "7": { optedOut: false } } }).usCa, null, "absent state section is null, not an invented opt-out");
check(parseGPP({ header: { type: 3, version: 1.1 }, sections: { "7": { optedOut: false } } }).valid, false, "header version 1.1 fails closed — GPP core is 1.0 only, no 1.1 core exists");
check(parseGPP({ header: { type: 3, version: 1 }, sections: { "6": { optedOut: false }, "8": { optedOut: false } } }).valid, false, "deprecated section 6 (uspv1) must not drive decisions — fail closed");
check(parseGPP({ header: { type: 3, version: 1 }, sections: { "99": { optedOut: false } } }).valid, false, "unknown section 99 fails closed — do not ignore sections you do not recognise");
check(parseGPP(null).valid, false, "null payload fails closed, does not throw");
@@hint
Tier 1 — concept: the wire split and the field decision are separate steps; a payload is usable only when its header and every section are recognised.
Tier 2 — approach: split the raw string first; for the decoded payload, check the header exactly, then walk every section id and reject deprecated or unknown ids before exposing any section.
Tier 3 — code: `const id = Number(key); if (!Number.isInteger(id) || id < 1 || id > 27 || id === 6) return { valid: false };`
@@solution
function splitGppSections(raw) {
  if (typeof raw !== "string" || raw === "") return [];
  return raw.split("~");
}
function parseGPP(decoded) {
  if (!decoded || typeof decoded !== "object") return { valid: false };
  if (!decoded.header || decoded.header.type !== 3 || decoded.header.version !== 1) return { valid: false };
  if (!decoded.sections || typeof decoded.sections !== "object") return { valid: false };
  for (const key of Object.keys(decoded.sections)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > 27 || id === 6) return { valid: false };
  }
  return {
    valid: true,
    type: 3,
    version: 1,
    usNat: decoded.sections["7"] ?? null,
    usCa: decoded.sections["8"] ?? null,
    sections: decoded.sections,
  };
}
@@exercise Check the 13-month TC-string cap
A TC string must be re-surfaced at least every 13 months. Write `isTcStringFresh(ageMonths)` that returns `true` only when `ageMonths` is a finite number from 0 to 13 inclusive. Negative ages, ages over 13, non-numbers, and non-finite values are stale — fail closed. This cap is TCF-only; do not substitute the US 12-month opt-out re-ask window.
@@starter
function isTcStringFresh(ageMonths) {
  throw new Error("TODO: implement isTcStringFresh");
}
@@tests
check(isTcStringFresh(0), true, "fresh string");
check(isTcStringFresh(6), true, "six months old");
check(isTcStringFresh(13), true, "exactly 13 months — boundary is inclusive");
check(isTcStringFresh(14), false, "over the 13-month cap, even if every grant bit is set");
check(isTcStringFresh(24), false, "well over the cap");
check(isTcStringFresh(-1), false, "negative age fails closed");
check(isTcStringFresh("13"), false, "string is not a number — do not coerce a receipt field");
check(isTcStringFresh(NaN), false, "NaN is not finite");
@@hint
Tier 1 — concept: freshness is a type-and-range check, not a truthiness check — a string that looks numeric is not a number.
Tier 2 — approach: first require a finite number, then test the inclusive 0–13 window.
Tier 3 — code: `typeof ageMonths === 'number' && Number.isFinite(ageMonths) && ageMonths >= 0 && ageMonths <= 13`.
@@solution
function isTcStringFresh(ageMonths) {
  return typeof ageMonths === 'number' && Number.isFinite(ageMonths) && ageMonths >= 0 && ageMonths <= 13;
}

@@text
## Try it, then Lab 8 — and Lab 9

Next: **Lab 8 — IAB TCF 2.4: Vendor & Purpose Decoding** grades `canFire` and `isTcStringFresh` on decoded Core Strings in exactly the shape above, including the Purpose-1-without-vendor trap and the Purpose-3-LI trap. **Lab 9** then grades `parseUSP` and `parseGPP` on the same decoded-payload shapes, plus state-gated firing. Sandbox check (exploratory, not credited): set the region to **EU/EEA · Opt-in**, reset consent, and open DevTools → Network. Expected: consent-linked trackers stay BLOCKED until you decide. The sandbox models the region gate, not TC-string decoding — Lab 8 is where the decode is graded.

@@text
## Sources & check date

Checked **2026-12-21**. IAB Tech Lab consent-string spec, version history (2.4, May 2026; 2.3, Apr 2025; 2.2, May 2023) — `github.com/InteractiveAdvertisingBureau/GDPR-Transparency-and-Consent-Framework`; live GVL `vendorListVersion` 190, `lastUpdated` 2026-12-17 — `vendor-list.consensu.org/v3/purposes-en.json`. Purpose/feature names above are from that GVL file; re-check before reusing them elsewhere. GPP: IAB Global Privacy Platform core Consent String Specification, version history (1.0 only, final 2022-09-28; clarifications 2023-11-03) and Section Information (section IDs 1–27; 6 = uspv1 deprecated, 7 = usnat MSPA, 8–27 = US state sections) — `github.com/InteractiveAdvertisingBureau/Global-Privacy-Platform`. No GPP 1.1 core exists; do not teach one.
