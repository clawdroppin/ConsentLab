@@lesson adtech1_tcf_gpp TCF v2.4, GPP & the Consent String Economy
@@concepts tcf, gpp, iab, strings
@@text
The open web's consent economy runs on two standardized strings: the **TCF consent string** (Europe) and the **GPP string** (global, US-state-aware). If you can read, emit, and debug these, you can operate any major CMP. This lesson is the decode ring.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Parse a consent list fail-closed.** Any malformed part poisons the whole list — that's the pattern vendors use when decoding:

```javascript
function parsePurposes(list) {
  if (!list) return [];
  const parts = list.split(",");
  const nums = parts.map(Number);
  return nums.every((n) => Number.isInteger(n)) ? nums : [];
}
console.log(parsePurposes("1,2"), parsePurposes(""), parsePurposes("1,x"));
```

**2. Purposes ≠ features.** Purposes are legal bases; features are technical capabilities. Keep them in separate namespaces:

```javascript
// Names are the live GVL (vendorListVersion 190, 2026-12-17), not aliases.
const purposes = {
  1: "Store and/or access information on a device",
  2: "Use limited data to select advertising",
  3: "Create profiles for personalised advertising",
};
const features = {
  1: "Match and combine data from other data sources",
  2: "Link different devices",
  3: "Identify devices based on information transmitted automatically",
};
console.log("purpose 3:", purposes[3], "| feature 1:", features[1]);
// same integer keys, different meaning — never mix the maps
// Precise geolocation is NOT a feature: it is Special Feature 1,
// "Use precise geolocation data", and needs its own opt-in.
```

**3. Vendor lookup is a registry query, not a boolean.** Unknown vendor = denied by default:

```javascript
const gvl = new Map([[347, { purposes: [1, 2], status: "active" }]]);
function vendorAllowed(id, neededPurposes) {
  const v = gvl.get(id);
  return !!v && v.status === "active" && neededPurposes.every((p) => v.purposes.includes(p));
}
console.log(vendorAllowed(347, [1]), vendorAllowed(347, [3]), vendorAllowed(999, [1]));
// Vendor IDs are plain numbers in the GVL and in the TC string —
// there is no "vendor-42" alias form.
```

**4. Framework version bumps invalidate consent basis.** Same re-prompt logic as your own policyVersion:

```javascript
function needsReconsent(savedTcVersion, currentTcVersion) { return savedTcVersion < currentTcVersion; }
console.log("tc 2.3 -> 2.4:", needsReconsent(2.3, 2.4)); // re-consent: encoded basis changed
console.log("tc 2.4 -> 2.4:", needsReconsent(2.4, 2.4)); // no prompt
```

**5. Strings are big — cookies are not.** A TCF string is hundreds of bytes to KBs; the 4KB cookie budget (web1) is why strings live in localStorage:

```javascript
// A real-shaped TC string from the consent-string spec: dot-separated
// base64url segments — Core String.Disclosed Vendors.Publisher TC.
// (Disclosed Vendors is mandatory since TCF 2.3; Publisher TC is optional.)
const tcString = "CQSbk4AQSbk4ANwAAAENAwCgAAAAAAAAAAYgACPAAAAA.IDKQA4AAgAKAGQAygAAA.YAAAAAAAAAAA";
console.log("segments:", tcString.split(".").length, "| bytes:", tcString.length, "| cookie budget: 4096 | fits?", tcString.length < 4096);
// That is one short example. Real strings grow with the vendor bitmap,
// so do not assume every TC string fits in a cookie.
```

**6. The decode ring, end to end.** Parse → look up vendors → check version → decide (helpers redefined here so this block stands alone):

```javascript
const parsePurposes = (list) => { if (!list) return []; const nums = list.split(",").map(Number); return nums.every((n) => Number.isInteger(n)) ? nums : []; };
const gvl = new Map([[347, { purposes: [1, 2], status: "active" }]]);
const vendorAllowed = (id, needed) => { const v = gvl.get(id); return !!v && v.status === "active" && needed.every((p) => v.purposes.includes(p)); };
const needsReconsent = (saved, current) => saved < current;
function audit(rawList, vendorId, savedTc, currentTc) {
  const purposes = parsePurposes(rawList);
  return { purposes, vendorOk: vendorAllowed(vendorId, purposes), needsReconsent: needsReconsent(savedTc, currentTc) };
}
console.log(audit("1,2", 347, 2.3, 2.4));
```

## TCF v2.4 in one page

The **TCF** (Transparency & Consent Framework, IAB Europe; v2.4, May 2026) governs consent for programmatic advertising in the EEA/UK. The version history matters: 2.3 (Apr 2025) made the Disclosed Vendors segment mandatory, and 2.2 (May 2023) removed legitimate interest for Purposes 3–6. Names below are the live GVL (`vendorListVersion` 190, 2026-12-17) — re-check before asserting them in production; the GVL changes weekly.

- **Purposes** (the *why* — 11 in the live GVL): 1 **Store and/or access information on a device**, 2 **Use limited data to select advertising**, 3 **Create profiles for personalised advertising**, 4 **Use profiles to select personalised advertising**, 5 **Create profiles to personalise content**, 6 **Use profiles to select personalised content**, 7 **Measure advertising performance**, 8 **Measure content performance**, 9 **Understand audiences through statistics or combinations of data from different sources**, 10 **Develop and improve services**, 11 **Use limited data to select content**.
- **Special Purposes** (legal-interest-only, not consent toggles): 1 **Ensure security, prevent and detect fraud, and fix errors**, 2 **Deliver and present advertising and content**, 3 **Save and communicate privacy choices**.
- **Features** (the *how* — currently 3): 1 **Match and combine data from other data sources**, 2 **Link different devices**, 3 **Identify devices based on information transmitted automatically**.
- **Special Features** (highest sensitivity — each needs its own opt-in in `specialFeatureOptins`): 1 **Use precise geolocation data** (radius under 500 m), 2 **Identify devices based on information actively requested** (device scanning). Precise geolocation is a *special feature*, not Purpose 10 and not Feature 4 — there is no Feature 4 in the live GVL.
- **Vendors**: registered companies in the GVL, each declaring the purposes, special purposes, features, and special features they claim, on a consent or legitimate-interest basis. There is no stable vendor count to quote — it changes weekly; read the live GVL instead of hardcoding a figure.
- **The TC string**: dot-separated base64url segments — **Core String** (vendor/purpose consent and legitimate-interest bits, plus `created`/`lastUpdated` day-level timestamps, CMP and GVL versions), **Disclosed Vendors** (mandatory since 2.3), and an optional **Publisher TC** segment. It carries per-vendor consent and per-purpose consent/legitimate-interest state; vendors decode it to decide what they may do.
- **Purpose 1 is not exempt from the vendor gate.** "Store and/or access information on a device" still needs `vendorConsents[vendorId] === 1` plus purpose coverage (purpose consent, or legitimate interest where the vendor declared Purpose 1 on that basis). A string with no vendor consent for a vendor does **not** fire that vendor for Purpose 1 — the old "Purpose 1 is automatic" shortcut is wrong. The same two-gate shape applies to every purpose; legitimate interest covers only Purposes 1, 2, 7, 8, 9, 10, and 11 (it was removed for 3–6 in 2.2).
- **Maximum validity — 13 months**: re-surface consent at least every **13 months**; a TC string older than that is stale and must be re-consented / re-issued, even if your own `policyVersion` is unchanged. This is a TCF-only clock: it is not the US 12-month opt-out re-ask window (California opt-outs only), and neither duration sets how long you keep consent-record evidence — that retention is purpose-specific, per policy/DPA (law2).
- **GCID vs consent**: the string is the *legal* artifact; the Google Client ID cookie is the *technical* one. Consent Mode v2 (eng3) is the bridge for Google properties.

## GPP: the global container

The **Global Privacy Platform** (IAB, 2023+) generalizes this: one signal container with **sections** per regime — **USNat** (national state-law opt-outs, e.g., CA/CO/CT/VA/UT/TX with their own segment IDs), **USState** handling, **GPC passthrough**, and extensible sections for future laws. A CMP emits the right section per visitor regime; vendors read what applies. Knowing *which section* a signal lives in is the difference between a working opt-out and a compliance incident.

## Why strings matter to a CMP engineer

- **Debugging**: a vendor says "we didn't get consent" — you decode the string and check the vendor/purpose bit. Tools: IAB's TCF decoder, GPP debugger extension.
- **Emission correctness**: wrong TC string version, missing GPC section, or stale string = the exact failures DPAs and ad partners flag.
- **Storage**: strings are long (hundreds of bytes to KBs) → they belong in localStorage/IndexedDB, not cookies (web1's 4KB lesson applies).
- **Rotation**: TCF policy versions change; a string encoded under an old version must be re-consented when the framework version bumps (2.3 → 2.4 included) — same versioning logic as policyVersion (eng2) — and every TC string goes stale at the 13-month maximum validity regardless of version.

## The vendor list is a moving target

Vendors get suspended, re-registered, or change purposes. A production CMP re-validates its vendor registry against the live GVL/TCF vendor list on a schedule — your Lab  registry idea, at ecosystem scale. Hardcoding vendor IDs is a bug you'll be asked to fix in interviews.

*Sources / checked 2026-12-21: IAB Tech Lab consent-string spec, version history (2.4, May 2026; 2.3, Apr 2025; 2.2, May 2023) — `github.com/InteractiveAdvertisingBureau/GDPR-Transparency-and-Consent-Framework`; live GVL `vendorListVersion` 190, `lastUpdated` 2026-12-17 — `vendor-list.consensu.org/v3/purposes-en.json`. Purpose/feature names above are from that GVL file; re-check before reusing them elsewhere.*

@@quiz
What does the TCF consent string primarily carry?
* The user's consent state — vendor/purpose permissions, TC policy version, and regime flags — decodable by any vendor
- The user's IP address
- A session cookie value
- The page URL
? The string IS the consent artifact for programmatic ads; vendors decode it server-side to decide permitted processing.

@@quiz
GPP's USNat section exists to:
* Carry US national/state-law opt-out signals in a standardized container
- Store North American user names
- Encode TCF purposes for the US
- Replace GPC entirely
? USNat is the GPP section for US state privacy laws (CA, CO, CT, VA, UT, TX...) — standardized opt-out segments.

@@quiz
A TCF policy version bumps (new TC string). What must your CMP do for existing consent records?
* Treat it like a policyVersion bump — re-consent, because the encoded consent basis changed
- Nothing; strings are backwards compatible forever
- Delete all users
- Switch to GPP only
? Framework version changes invalidate prior consent basis — same re-prompt logic as your own policyVersion (eng2).

@@quiz
Which duration is the maximum validity of a TCF TC string?
* 13 months — re-surface consent at least every 13 months; older strings are stale
- 12 months — that is the US opt-out re-ask window (California only)
- A blanket multi-year period — that sets no rule for consent evidence
- Forever, as long as the policy version is unchanged
? The 13-month cap is TCF-specific. The US 12-month rule only governs re-asking after an opt-out, and consent-record evidence retention is purpose-specific per policy/DPA (law2).

@@quiz
A decoded TC string has `purposeConsents["1"] = 1` but `vendorConsents["347"] = 0`. May vendor 347 store/access information on the device?
* No — Purpose 1 still needs the vendor gate; vendor consent is missing
- Yes — Purpose 1 is legitimate-interest by design and bypasses the vendor gate
- Yes — purpose consent alone is enough
- Yes — if the string is less than 13 months old
? Purpose 1 ("Store and/or access information on a device") uses the same two gates as every purpose: vendor consent AND purpose coverage. There is no automatic Purpose-1 bypass.

@@drill
Name the three core TCF concepts a vendor permission is built from (hint: the legal bases, the technical capabilities, and the companies).
= purposes, features, vendors
= legal bases (purposes), features, vendor list
? Purposes (legal bases), Features (capabilities), Vendors (companies) — the TCF triad.

@@flashcards
TCF :: IAB Transparency & Consent Framework — EEA/UK programmatic consent
TCF v2.4 :: current framework version (May 2026) — purposes, special purposes, features, special features, vendors
Consent string :: dot-separated base64url segments: Core String.Disclosed Vendors[.Publisher TC] carrying vendor/purpose consent + legitimate-interest bits
GPP :: Global Privacy Platform — sectioned signal container (USNat, GPC, future)
USNat :: GPP section for US state-law opt-outs
GVL :: Global Vendor List — the live registry of TCF vendors (names checked 2026-12-21, vendorListVersion 190)
Purposes vs Features :: purposes = the why (legal bases); features = the how (technical capabilities)
Purpose 1 :: "Store and/or access information on a device" — still gated on vendor consent, no bypass
Purpose 10 :: "Develop and improve services" — not geolocation
Special Feature 1 :: "Use precise geolocation data" — own opt-in in specialFeatureOptins
TC string :: the TCF consent string (Core String + Disclosed Vendors + optional Publisher TC)
TCF TC-string cap :: 13 months maximum validity — re-surface at least every 13 months; stale after that, re-consent

@@exercise Warm-up: Parse a purpose list
Consent strings encode purposes as comma-separated integers (`"1,2"`). Write `parsePurposes(list)` that takes such a string and returns an array of integers — but only when every part is a valid integer; any malformed input (`""`, `"x"`, `"1,x"`) returns an empty array.
@@starter
function parsePurposes(list) {
  throw new Error("TODO: implement parsePurposes");
}
@@tests
check(JSON.stringify(parsePurposes("1,2")), JSON.stringify([1, 2]), "two purposes");
check(JSON.stringify(parsePurposes("0")), JSON.stringify([0]), "single purpose");
check(JSON.stringify(parsePurposes("")), JSON.stringify([]), "empty string");
check(JSON.stringify(parsePurposes("x")), JSON.stringify([]), "non-numeric");
check(JSON.stringify(parsePurposes("1,x")), JSON.stringify([]), "partially malformed");
check(JSON.stringify(parsePurposes("1.5")), JSON.stringify([]), "floats are not integers");
@@hint
Split on `,`, map with `Number`, then check `Number.isInteger` on every part — all must pass or return `[]`.
@@solution
function parsePurposes(list) {
  if (!list) return [];
  const parts = list.split(",");
  const nums = parts.map(Number);
  return nums.every(Number.isInteger) ? nums : [];
}
@@exercise Warm-up: Validate a vendor id
TCF vendor ids follow the pattern `vendor` followed by one or more digits. Write `isValidVendorId(id)` that returns `true` only when `id` matches that pattern exactly (case-sensitive, no extra characters).
@@starter
function isValidVendorId(id) {
  throw new Error("TODO: implement isValidVendorId");
}
@@tests
check(isValidVendorId("vendor1"), true, "simple id");
check(isValidVendorId("vendor1234"), true, "multi-digit id");
check(isValidVendorId("Vendor1"), false, "case-sensitive");
check(isValidVendorId("vendor"), false, "no digits");
check(isValidVendorId("vendor1x"), false, "trailing junk");
check(isValidVendorId(""), false, "empty");
@@hint
A regular expression: `/^vendor\d+$/` and `.test(id)`. The capstone uses this exact test to drop malformed segments.
@@solution
function isValidVendorId(id) {
  return /^vendor\d+$/.test(id);
}
@@exercise Write a minimal consent-string decoder
Write `decodeConsentString(str)` that takes a semicolon-separated string like `"vendor1:1,2;vendor2:0,1;tc:9"` and returns `{ vendors: { [id]: number[] }, tcVersion: number }`. Rules: split on `;` into segments; entries of form `vendorN:a,b` map vendor id → array of purpose numbers (as numbers); an entry `tc:N` sets tcVersion. Ignore malformed entries (no colon, non-numeric purposes, or a vendor id that doesn't match `vendor<digits>`). Return vendors as an object keyed by vendor id string.
@@starter
function decodeConsentString(str) {
  throw new Error("TODO: decodeConsentString");
}
@@tests
const s = "vendor1:1,2;vendor2:0,1;tc:9";
const d = decodeConsentString(s);
check(d.vendors['vendor1'] !== undefined, true, "vendor1 present");
check(JSON.stringify(d.vendors['vendor1']), JSON.stringify([1, 2]), "vendor1 purposes");
check(JSON.stringify(d.vendors['vendor2']), JSON.stringify([0, 1]), "vendor2 purposes");
check(d.tcVersion, 9, "tc version");
const bad = decodeConsentString("garbage;vendor1:x;tc:x");
check(bad.vendors['vendor1'], undefined, "malformed vendor dropped");
check(bad.tcVersion, undefined, "malformed tc dropped");
@@hint
Split on ';' first, then each segment on ':'. Validate parts before assigning. Purposes split on ',' and Number() them.
@@solution
function decodeConsentString(str) {
  const vendors = {};
  let tcVersion;
  for (const seg of str.split(';')) {
    const parts = seg.split(':');
    if (parts.length < 2) continue;
    if (parts[0] === 'tc') {
      const n = Number(parts[1]);
      if (Number.isInteger(n)) tcVersion = n;
      continue;
    }
    if (!/^vendor\d+$/.test(parts[0])) continue;
    const purposes = parts.slice(1).join(',').split(',').map(Number);
    if (purposes.length && purposes.every((n) => Number.isInteger(n))) {
      vendors[parts[0]] = purposes;
    }
  }
  return { vendors, tcVersion };
}
@@exercise Check the 13-month TC-string cap
A TC string must be re-surfaced at least every 13 months. Write `isTcStringFresh(ageMonths)` that returns `true` only when `ageMonths` is a finite number from 0 to 13 inclusive. Negative ages, ages over 13, non-numbers, and non-finite values are stale — fail closed.
@@starter
function isTcStringFresh(ageMonths) {
  throw new Error("TODO: implement isTcStringFresh");
}
@@tests
check(isTcStringFresh(0), true, "fresh string");
check(isTcStringFresh(6), true, "six months old");
check(isTcStringFresh(13), true, "exactly 13 months");
check(isTcStringFresh(14), false, "over the cap");
check(isTcStringFresh(24), false, "well over the cap");
check(isTcStringFresh(-1), false, "negative age");
check(isTcStringFresh("13"), false, "string is not a number");
check(isTcStringFresh(NaN), false, "NaN is not finite");
@@hint
Guard with `typeof ageMonths === 'number' && Number.isFinite(ageMonths)`, then check `ageMonths >= 0 && ageMonths <= 13`.
@@solution
function isTcStringFresh(ageMonths) {
  return typeof ageMonths === 'number' && Number.isFinite(ageMonths) && ageMonths >= 0 && ageMonths <= 13;
}