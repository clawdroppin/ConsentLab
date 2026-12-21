@@lesson adtech1_tcf_gpp TCF v2.2, GPP & the Consent String Economy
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
const purposes = { 1: "storage/access", 2: "basic ads", 3: "personalization" };
const features = { 1: "profile matching", 4: "precise geolocation" };
console.log("purpose 3:", purposes[3], "| feature 4:", features[4]);
// same integer keys, different meaning — never mix the maps
```

**3. Vendor lookup is a registry query, not a boolean.** Unknown vendor = denied by default:

```javascript
const gvl = new Map([["vendor-42", { purposes: [1, 2], status: "active" }]]);
function vendorAllowed(id, neededPurposes) {
  const v = gvl.get(id);
  return !!v && v.status === "active" && neededPurposes.every((p) => v.purposes.includes(p));
}
console.log(vendorAllowed("vendor-42", [1]), vendorAllowed("vendor-42", [3]), vendorAllowed("vendor-999", [1]));
```

**4. Framework version bumps invalidate consent basis.** Same re-prompt logic as your own policyVersion:

```javascript
function needsReconsent(savedTcVersion, currentTcVersion) { return savedTcVersion < currentTcVersion; }
console.log("tc 2 -> 2.2:", needsReconsent(2, 2.2)); // re-consent: encoded basis changed
console.log("tc 2.2 -> 2.2:", needsReconsent(2.2, 2.2)); // no prompt
```

**5. Strings are big — cookies are not.** A TCF string is hundreds of bytes to KBs; the 4KB cookie budget (web1) is why strings live in localStorage:

```javascript
const fakeString = "BO~a.9c_AAAAEP___3_AAPAABAEEE-".repeat(20);
console.log("string bytes:", fakeString.length, "| cookie budget: 4096 | fits?", fakeString.length < 4096);
```

**6. The decode ring, end to end.** Parse → look up vendors → check version → decide (helpers redefined here so this block stands alone):

```javascript
const parsePurposes = (list) => { if (!list) return []; const nums = list.split(",").map(Number); return nums.every((n) => Number.isInteger(n)) ? nums : []; };
const gvl = new Map([["vendor-42", { purposes: [1, 2], status: "active" }]]);
const vendorAllowed = (id, needed) => { const v = gvl.get(id); return !!v && v.status === "active" && needed.every((p) => v.purposes.includes(p)); };
const needsReconsent = (saved, current) => saved < current;
function audit(rawList, vendorId, savedTc, currentTc) {
  const purposes = parsePurposes(rawList);
  return { purposes, vendorOk: vendorAllowed(vendorId, purposes), needsReconsent: needsReconsent(savedTc, currentTc) };
}
console.log(audit("1,2", "vendor-42", 2, 2.2));
```

## TCF v2.2 in one page

The **TCF** (Transparency & Consent Framework, IAB Europe, v2.2 since 2023) governs consent for programmatic advertising in the EEA/UK. Core concepts:
- **Purposes** (legal bases for processing): e.g., Purpose 1 = storage/access, Purpose 2 = basic ads, Purpose 3 = personalization, Purpose 4 = content personalization, Purpose 7 = measurement, Special Purposes (SP) for limited data use / infrastructure.
- **Features**: the *how* — e.g., Feature 1 = match combined info to create profiles, Feature 4 = precise geolocation.
- **Vendors**: ~1,700 registered companies, each mapped to purposes/features they claim.
- **The consent string**: a base64url-encoded blob carrying the user's vendor purposes, publisher purposes, TC string (the TCF policy version), and a boolean for "eu consent" — plus an encoded "numAds" etc. Vendors decode it server-side to decide what they may do.
- **Maximum validity — 13 months (TCF 2.2 only)**: a TC string is valid for at most **13 months**; after that it is stale and must be re-consented / re-issued, even if your own `policyVersion` is unchanged. This 13-month cap is a TCF-only clock: it is not the US 12-month opt-out re-ask window (California opt-outs only), and neither duration sets how long you keep consent-record evidence — that retention is purpose-specific, per policy/DPA (law2).
- **GCID vs consent**: the string is the *legal* artifact; the Google Client ID cookie is the *technical* one. Consent Mode v2 (eng3) is the bridge for Google properties.

## GPP: the global container

The **Global Privacy Platform** (IAB, 2023+) generalizes this: one signal container with **sections** per regime — **USNat** (national state-law opt-outs, e.g., CA/CO/CT/VA/UT/TX with their own segment IDs), **USState** handling, **GPC passthrough**, and extensible sections for future laws. A CMP emits the right section per visitor regime; vendors read what applies. Knowing *which section* a signal lives in is the difference between a working opt-out and a compliance incident.

## Why strings matter to a CMP engineer

- **Debugging**: a vendor says "we didn't get consent" — you decode the string and check the vendor/purpose bit. Tools: IAB's TCF decoder, GPP debugger extension.
- **Emission correctness**: wrong TC string version, missing GPC section, or stale string = the exact failures DPAs and ad partners flag.
- **Storage**: strings are long (hundreds of bytes to KBs) → they belong in localStorage/IndexedDB, not cookies (web1's 4KB lesson applies).
- **Rotation**: TCF policy versions change; a string encoded under an old TC string must be re-consented when the framework version bumps — same versioning logic as policyVersion (eng2) — and every TC string goes stale at the 13-month maximum validity regardless of version.

## The vendor list is a moving target

Vendors get suspended, re-registered, or change purposes. A production CMP re-validates its vendor registry against the live GVL/TCF vendor list on a schedule — your Lab  registry idea, at ecosystem scale. Hardcoding vendor IDs is a bug you'll be asked to fix in interviews.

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
* 13 months (TCF 2.2 only)
- 12 months — that is the US opt-out re-ask window (California only)
- A blanket multi-year period — that sets no rule for consent evidence
- Forever, as long as the policy version is unchanged
? The 13-month cap is TCF-specific. The US 12-month rule only governs re-asking after an opt-out, and consent-record evidence retention is purpose-specific per policy/DPA (law2).

@@drill
Name the three core TCF concepts a vendor permission is built from (hint: the legal bases, the technical capabilities, and the companies).
= purposes, features, vendors
= legal bases (purposes), features, vendor list
? Purposes (legal bases), Features (capabilities), Vendors (companies) — the TCF triad.

@@flashcards
TCF :: IAB Transparency & Consent Framework — EEA/UK programmatic consent
TCF v2.2 :: current framework version (2023) — purposes, features, vendors
Consent string :: base64url blob carrying vendor/purpose permissions + TC version
GPP :: Global Privacy Platform — sectioned signal container (USNat, GPC, future)
USNat :: GPP section for US state-law opt-outs
GVL :: Global Vendor List — the live registry of TCF vendors
Purposes vs Features :: purposes = legal bases; features = technical capabilities
TC string :: the TCF policy-version identifier inside the consent string
TCF TC-string cap :: 13 months maximum validity (TCF 2.2 only) — stale after that, re-consent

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