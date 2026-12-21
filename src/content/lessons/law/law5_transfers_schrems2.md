@@lesson law5 International Transfers: Schrems II, SCCs & Why CMPs Care
@@concepts transfers, schrems2, sccs

@@objectives
- Decide whether a data flow is a restricted transfer (including remote access and vendor storage abroad) and which route applies: adequacy, SCCs plus transfer impact assessment, or the EU–US Data Privacy Framework.
- Explain the Schrems II rationale and why SCCs alone are no longer sufficient.
- Find transfer gaps in a vendor record: missing adequacy, missing SCCs, missing TIA.

@@text
You collected valid consent in Paris. Your analytics vendor stores the consent-linked data in a Virginia data center. Customer support at your Manila-based BPO can view the account. Nothing left the building — but GDPR treats all three as **restricted transfers**, because "transfer" follows the *data*, not the paperwork.

Articles 44–49 GDPR set the rules: personal data may leave the EEA only with a valid transfer mechanism. A CMP engineer who doesn't understand this can't answer the two questions every DPA asks about the consent stack: *where does consent-linked data go, and under what mechanism?*

## Learn it by running it

**1. What counts as a transfer?** Any remote *access* counts — a US engineer querying EEA logs, a vendor's dashboard hosted in California, cloud storage replicated outside the EEA:

```javascript
const scenarios = [
  { what: "EEA site sends events to US analytics vendor", transfer: true },
  { what: "Berlin office views data in the vendor's US-hosted dashboard", transfer: true },
  { what: "EEA data replicated to US cloud region for backups", transfer: true },
  { what: "Fully-EEA SaaS, no non-EEA access, no support access", transfer: false },
];
for (const s of scenarios) console.log(`${s.transfer ? "TRANSFER " : "no      "} — ${s.what}`);
```

**2. The three lawful routes.** After Schrems II, "we signed the SCCs" is no longer enough on its own — the mechanism must survive a case-by-case assessment:

```javascript
function transferRoute({ hasAdequacy, hasSCCs, hasBCRs, hasTIA }) {
  if (hasAdequacy) return "adequacy — no further steps";
  if (hasSCCs && hasTIA) return "SCCs + transfer impact assessment (+ supplementary measures if needed)";
  if (hasSCCs) return "SCCs alone — Schrems II violation risk: run a TIA";
  if (hasBCRs) return "binding corporate rules (intra-group only, NCA-approved)";
  return "NO valid mechanism — do not transfer";
}
console.log(transferRoute({ hasAdequacy: false, hasSCCs: true, hasTIA: false, hasBCRs: false }));
console.log(transferRoute({ hasAdequacy: true, hasSCCs: false, hasTIA: false, hasBCRs: false }));
```

**3. Adequacy is a short, specific list.** The Commission has decided these countries (and, since 2023, US companies *certified* under the EU-US Data Privacy Framework) receive EEA data automatically:

```javascript
const adequate = new Set([
  "Andorra", "Argentina", "Canada (commercial)", "Faroe Islands", "Guernsey", "Israel",
  "Isle of Man", "Japan", "Jersey", "New Zealand", "South Korea", "Switzerland",
  "Ukraine", "United Kingdom", "Uruguay", "US — Data Privacy Framework (certified companies only)",
]);
console.log("Tokyo vendor:", adequate.has("Japan") ? "adequate" : "needs SCCs");
console.log("Un-certified US vendor:", adequate.has("US") ? "adequate" : "NOT covered — DPF covers certified companies only");
```

*Snapshot (checked 2026-12-21): the list above is a snapshot, not a constant — adequacy decisions are renewed, amended and revoked. Ukraine is included on that snapshot basis; re-check the current Commission adequacy register before asserting any entry. Do not quote a duration or expiry for EU–UK adequacy: its duration was **UNVERIFIED** in the 2026-12-21 G1 re-check (EUR-Lex fetch returned empty).*

## Why a CMP engineer specifically cares

1. **Consent is personal data too.** A consent receipt (consent ID, timestamp, IP-derived region, vendor list) is personal data when linked to a user. Your CMP vendor's hosting region is a transfer decision.
2. **TCF strings travel.** The IAB TCF framework routes consent and vendor lists to hundreds of US-based adtech vendors. The vendor's DPA + SCC position is *your* compliance position — auditors ask for it.
3. **Sub-processors hide transfers.** Your CMP uses a CDN, the CDN uses a cloud provider, the cloud provider's support team sits anywhere. Every hop is a potential transfer — the sub-processor list is where transfers are found.
4. **Cookie syncs cross borders.** An EEA user's identifier synced to an APAC ad exchange is a transfer *and* a tracking event. Both need a basis.

## Schrems II in one paragraph

In July 2020 the CJEU killed Privacy Shield (again) and validated the Standard Contractual Clauses — but *conditioned* them on a **Transfer Impact Assessment**: you must examine the destination country's surveillance laws, document whether the importer can honor the contract, and add **supplementary measures** (strong encryption, pseudonymization, government-request transparency) where the law is weak. No TIA, no valid transfer — and a vendor list full of un-TIA'd SCCs is a launch blocker, not a footnote.

@@quiz
An EEA e-commerce site sends purchase events to a US marketing-analytics vendor that stores the data in the US. Is this a restricted transfer under GDPR?
* Yes — sending EEA personal data to a third country is a transfer, wherever the vendor is headquartered
- No — the vendor is a processor, so the controller remains responsible and no transfer rule applies
- Only if the vendor's website is accessible from the EEA
- Only if cookies are involved
? Processor status changes obligations (Art. 28 DPA required) but not the transfer analysis. Art. 44 applies to any disclosure/processing outside the EEA — including remote access.

@@quiz
After the Schrems II ruling, Standard Contractual Clauses alone are:
* Not sufficient — they must be paired with a case-by-case Transfer Impact Assessment and, where needed, supplementary measures
- Invalid — SCCs were struck down entirely
- Valid for EU countries but not for US vendors
- Only valid if signed before any data leaves the EEA
? The CJEU upheld SCCs but added the TIA + supplementary-measures condition. "SCCs signed, never assessed" is the most common transfer violation found in audits.

@@quiz
The EU-US Data Privacy Framework (2023) provides an adequacy decision covering:
* US companies that self-certify compliance with the DPF principles — uncertified companies still need SCCs + TIA
- All US companies, certified or not
- Only US tech giants with dedicated privacy teams
- No US companies — it was struck down by the CJEU
? DPF is an adequacy decision for *certified* organizations. The certification list is public; check it before treating a US vendor as "adequate". (The framework's future is politically contested — audits still ask for the fallback SCCs + TIA.)

@@drill
Name the 2023 EU adequacy decision that covers US companies which self-certify compliance with its principles.
= Data Privacy Framework
= EU-US Data Privacy Framework
= DPF
= EU-US DPF
? The EU-US Data Privacy Framework (DPF), adopted by the Commission in July 2023 after the CJEU's Schrems II ruling (2020) invalidated Privacy Shield — following the US Executive Order 14086 and Data Protection Review Court safeguards. (The later Lata v European Parliament challenge, dismissed in 2024, was a challenge *to* the DPF, not the rationale for adopting it; there is no "GDPR Modernization" event.)

@@flashcards
restricted transfer :: any disclosure or remote access of EEA personal data from a third country — follows the data, not the paperwork
adequacy decision :: Commission finding that a country (or certified framework) offers essentially equivalent protection — data flows without extra safeguards
SCCs :: Standard Contractual Clauses — the EU Commission's template contract for transfers, valid post-Schrems II only with a TIA
TIA :: Transfer Impact Assessment — documented case-by-case analysis of destination-country law, required alongside SCCs
BCRs :: Binding Corporate Rules — NCA-approved intra-group transfer rules for multinational companies
Schrems II :: 2020 CJEU ruling killing Privacy Shield and conditioning SCCs on TIAs + supplementary measures
DPF :: EU-US Data Privacy Framework — July 2023 adequacy decision for US companies that self-certify; adopted after Schrems II invalidated Privacy Shield (US EO 14086 safeguards)
supplementary measures :: extra safeguards (encryption, pseudonymization) added when a TIA finds the destination law weak

@@exercise Warm-up: Is this a transfer?
Write `isRestrictedTransfer(fromRegion, toRegion, adequateCountries)` returning `true` when personal data moves from an EEA country (a member-state code like `"FR"` or `"DE"`, or the region tags `"EU"`/`"EEA"`) to a country NOT in the adequacy list. Transfers *within* the EEA are never restricted.
@@starter
function isRestrictedTransfer(fromRegion, toRegion, adequateCountries) {
  throw new Error("TODO: implement isRestrictedTransfer");
}
@@tests
check(isRestrictedTransfer("EU", "US", ["Japan", "UK"]), true, "EU -> uncertified US = transfer");
check(isRestrictedTransfer("EEA", "Japan", ["Japan", "UK"]), false, "EEA -> adequate country = fine");
check(isRestrictedTransfer("EU", "FR", ["Japan"]), false, "intra-EU is never a restricted transfer");
check(isRestrictedTransfer("US", "EU", ["Japan"]), false, "incoming data is not an EEA-out transfer");
@@hint
Define the EEA codes as a `Set`: `"EU"`, `"EEA"`, the 27 member states (AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE) and EFTA members IS, LI, NO. Return `false` if the origin isn't in the set, or if the destination is (intra-EEA). Otherwise return whether the destination is missing from `adequateCountries`.
@@solution
const EEA = new Set(["EU", "EEA", "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO"]);
function isRestrictedTransfer(fromRegion, toRegion, adequateCountries) {
  if (!EEA.has(fromRegion)) return false;
  if (EEA.has(toRegion)) return false;
  return !adequateCountries.includes(toRegion);
}
@@exercise The transfer-route engine
Write `transferRoute({ hasAdequacy, hasSCCs, hasBCRs, hasTIA })` returning exactly one of: `"adequacy"` (adequacy wins), `"sccs-plus-tia"` (SCCs AND a TIA), `"sccs-incomplete"` (SCCs but no TIA), `"bcrs"`, or `"none"` (no valid mechanism). Check adequacy first, then the SCC+TIA pair, then bare SCCs, then BCRs.
@@starter
function transferRoute(ctx) {
  throw new Error("TODO: implement transferRoute");
}
@@tests
check(transferRoute({ hasAdequacy: true, hasSCCs: false, hasBCRs: false, hasTIA: false }), "adequacy", "adequacy wins");
check(transferRoute({ hasAdequacy: false, hasSCCs: true, hasBCRs: false, hasTIA: true }), "sccs-plus-tia", "SCCs + TIA");
check(transferRoute({ hasAdequacy: false, hasSCCs: true, hasBCRs: false, hasTIA: false }), "sccs-incomplete", "SCCs without TIA");
check(transferRoute({ hasAdequacy: false, hasSCCs: false, hasBCRs: true, hasTIA: false }), "bcrs", "BCRs as fallback");
check(transferRoute({ hasAdequacy: false, hasSCCs: false, hasBCRs: false, hasTIA: false }), "none", "nothing = do not transfer");
@@hint
Five early returns in priority order. `"sccs-incomplete"` is the dangerous middle case — SCCs exist but Schrems II isn't satisfied, so the route is invalid until a TIA is done.
@@solution
function transferRoute(ctx) {
  if (ctx.hasAdequacy) return "adequacy";
  if (ctx.hasSCCs && ctx.hasTIA) return "sccs-plus-tia";
  if (ctx.hasSCCs) return "sccs-incomplete";
  if (ctx.hasBCRs) return "bcrs";
  return "none";
}
@@exercise Find the transfer gaps in a vendor record
Write `vendorTransferGaps(vendor)` where vendor is `{ region, adequateCountries, hasSCCs, hasTIA }`. Return an array of problem strings: `"restricted-transfer"` if the vendor is outside the EEA and outside adequacy; plus `"missing-sccs"` if a restricted transfer has no SCCs; plus `"missing-tia"` if SCCs exist but no TIA. A compliant vendor returns `[]`.
@@starter
function vendorTransferGaps(vendor) {
  throw new Error("TODO: implement vendorTransferGaps");
}
@@tests
check(vendorTransferGaps({ region: "FR", adequateCountries: [], hasSCCs: false, hasTIA: false }), [], "EEA vendor: no gaps");
const gaps1 = vendorTransferGaps({ region: "US", adequateCountries: ["Japan"], hasSCCs: false, hasTIA: false });
check(gaps1, ["restricted-transfer", "missing-sccs"], "US vendor, no SCCs");
const gaps2 = vendorTransferGaps({ region: "US", adequateCountries: [], hasSCCs: true, hasTIA: false });
check(gaps2, ["restricted-transfer", "missing-tia"], "SCCs but no TIA");
check(vendorTransferGaps({ region: "Japan", adequateCountries: ["Japan"], hasSCCs: false, hasTIA: false }), [], "adequate country: no gaps");
check(vendorTransferGaps({ region: "US", adequateCountries: [], hasSCCs: true, hasTIA: true }), ["restricted-transfer"], "fully documented US vendor: only the transfer itself");
@@hint
Build the result array incrementally. `isEEA` = region is in the EEA `Set` (`"EU"`, `"EEA"`, member-state codes, IS/LI/NO). A restricted transfer is `!isEEA` and the vendor's region is missing from its adequacy list. Then layer the SCC/TIA checks on top.
@@solution
const EEA = new Set(["EU", "EEA", "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO"]);
function vendorTransferGaps(vendor) {
  const gaps = [];
  const isEEA = EEA.has(vendor.region);
  const restricted = !isEEA && !vendor.adequateCountries.includes(vendor.region);
  if (restricted) gaps.push("restricted-transfer");
  if (restricted && !vendor.hasSCCs) gaps.push("missing-sccs");
  if (restricted && vendor.hasSCCs && !vendor.hasTIA) gaps.push("missing-tia");
  return gaps;
}

@@text
## Sources & check date

Checked **2026-12-21**. GDPR Chapter V, CJEU Schrems II (C-311/18), Commission SCCs and the EU–US Data Privacy Framework adequacy decision. Adequacy decisions are renewed, amended, and revoked — re-check the current Commission adequacy register; do not quote an EU–UK duration (UNVERIFIED in this check).
