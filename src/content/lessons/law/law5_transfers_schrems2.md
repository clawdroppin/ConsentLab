@@lesson law5 International Transfers: Schrems II, SCCs & Why CMPs Care
@@concepts transfers, schrems2, sccs

@@objectives
- Decide whether a data flow is a restricted transfer (including remote access and vendor storage abroad) and which route applies: adequacy, SCCs plus transfer impact assessment, or the EU–US Data Privacy Framework.
- Explain the Schrems II rationale and why SCCs alone are no longer sufficient.
- Find transfer gaps in a vendor record: missing adequacy, missing SCCs, missing TIA.

@@text
You collected valid consent in Paris. Your analytics vendor stores the consent-linked data in a Virginia data center. Customer support at your Manila-based BPO can view the account. Nothing left the building — but GDPR treats all three as **restricted transfers**, because "transfer" follows the *data*, not the paperwork.

Articles 44–49 GDPR set the rules: personal data may leave the EEA only with a valid transfer mechanism. A CMP engineer who doesn't understand this can't answer the two questions every DPA asks about the consent stack: *where does consent-linked data go, and under what mechanism?*

## Prerequisites
- Required: **law1_consent_legality** (consent is a processing basis, not a transfer mechanism) and **law2_gdpr_principles** (Chapter V overview, ROPA recipients). The distinction this lesson drills is law1/law2's — do not skip it.
- Optional: law4 (adequacy in the global map) for the country-level view.
- Nothing is locked: continue without law1/law2, but re-read law2's transfer section first if "consent covers transfers" sounds plausible to you.

## Why it matters
A vendor list full of un-TIA'd SCCs is a launch blocker, not a footnote — and it is invisible in the banner. The consent flow can be perfect while the consent-linked data itself (receipt, vendor list, IP-derived region) travels to a US dashboard with no SCCs, no TIA, and a support team that can view it from anywhere. That is exactly the flow the opening scenario describes, and it is the flow auditors find first.

## Which rule applies, where, and to whom — scope first
Chapter V is scoped by *origin*, not by vendor headquarters and not by consent:

1. **Origin.** A transfer is triggered when personal data leaves the EEA — by sending, storage abroad, *or remote access* (a US engineer querying EEA logs, a BPO viewing accounts from Manila). Intra-EEA flows are never restricted transfers.
2. **Mechanism, per flow.** Adequacy, BCRs, SCCs + TIA, or a derogation must attach to the specific flow. Consent (law1) authorises processing; it never replaces a Chapter V mechanism.
3. **Destination law, for SCCs.** After Schrems II, the SCC route requires a case-by-case Transfer Impact Assessment of the destination's surveillance law, plus supplementary measures where the law is weak. Adequacy and BCRs are independent routes — they do not need a TIA to be valid.

A vendor record that answers only "we have SCCs" has answered one of three scope questions. The exercises below force all three.

## Named misconceptions (corrected here, probed below)
- **"Consent covers transfers."** Consent is a processing basis; Chapter V governs the movement of data out of the EEA. Valid consent + no SCCs = unlawful transfer.
- **"SCCs alone suffice."** Post-Schrems II, SCCs need a TIA (and supplementary measures where needed). "SCCs signed, never assessed" is the most common transfer violation found in audits.
- **"The DPF covers all US companies."** Adequacy applies to *certified* companies only. An uncertified US vendor still needs SCCs + TIA.
- **"A processor is exempt."** Processor status changes obligations (Art. 28 DPA required) but not the transfer analysis — Art. 44 applies to disclosures by processors too.
- **"BCRs are a fallback after SCCs."** BCRs are an independent Art. 47 route (intra-group, NCA-approved). In this lesson's model, a valid BCR route is recognised before SCCs — checking SCCs first would mislabel a BCR vendor whose SCCs lack a TIA.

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

**2. The three lawful routes.** After Schrems II, "we signed the SCCs" is no longer enough on its own — the mechanism must survive a case-by-case assessment. BCRs are an independent route, recognised here before SCCs:

```javascript
function transferRoute({ hasAdequacy, hasBCRs, hasSCCs, hasTIA }) {
  if (hasAdequacy) return "adequacy — no further steps";
  if (hasBCRs) return "binding corporate rules (intra-group only, NCA-approved) — independent route, no TIA needed";
  if (hasSCCs && hasTIA) return "SCCs + transfer impact assessment (+ supplementary measures if needed)";
  if (hasSCCs) return "SCCs alone — Schrems II violation risk: run a TIA";
  return "NO valid mechanism — do not transfer";
}
console.log(transferRoute({ hasAdequacy: false, hasBCRs: false, hasSCCs: true, hasTIA: false }));
console.log(transferRoute({ hasAdequacy: true, hasBCRs: false, hasSCCs: false, hasTIA: false }));
```

**3. Adequacy is a short, specific list.** The Commission has decided these countries (and, since 2023, US companies *certified* under the EU-US Data Privacy Framework) receive EEA data automatically. House convention for this lesson: country codes throughout (`JP`, `GB`, `CH`, …), matched exactly — never mix names and codes in one list:

```javascript
const adequate = new Set(["AD", "AR", "FO", "GG", "IM", "IS", "JE", "JP", "NZ", "KR", "CH", "UA", "GB", "UY", "CA"]);
console.log("Tokyo vendor:", adequate.has("JP") ? "adequate" : "needs SCCs");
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
? Processor status changes obligations (Art. 28 DPA required) but not the transfer analysis. Art. 44 applies to any disclosure/processing outside the EEA — including remote access. "Only if the website is accessible from the EEA" confuses a website's audience with a data flow; "only if cookies are involved" confuses one collection mechanism with the transfer itself.

@@quiz
After the Schrems II ruling, Standard Contractual Clauses alone are:
* Not sufficient — they must be paired with a case-by-case Transfer Impact Assessment and, where needed, supplementary measures
- Invalid — SCCs were struck down entirely
- Valid for EU countries but not for US vendors
- Only valid if signed before any data leaves the EEA
? The CJEU upheld SCCs but added the TIA + supplementary-measures condition. "SCCs signed, never assessed" is the most common transfer violation found in audits. SCCs were not struck down (that was Privacy Shield), their validity is not limited by vendor country, and signing before transfer is good practice, not the Schrems II test — the TIA is.

@@quiz
The EU-US Data Privacy Framework (2023) provides an adequacy decision covering:
* US companies that self-certify compliance with the DPF principles — uncertified companies still need SCCs + TIA
- All US companies, certified or not
- Only US tech giants with dedicated privacy teams
- No US companies — it was struck down by the CJEU
? DPF is an adequacy decision for *certified* organizations. The certification list is public; check it before treating a US vendor as "adequate". (The framework's future is politically contested — audits still ask for the fallback SCCs + TIA.) "All US companies" erases the certification gate, "tech giants only" invents a size test, and the CJEU struck down Privacy Shield (2020), not the DPF.

@@quiz
Jurisdiction selection: a Berlin controller's support BPO in **Manila** views account data hosted in the EEA, and a **Tokyo** vendor (adequate country) receives the same data by export. Which flows need a Chapter V mechanism?
* Manila remote access: yes — remote access is a transfer. Tokyo export: no — Japan is on the adequacy list (snapshot, checked 2026-12-21)
- Neither — remote viewing is not a transfer, and Japan needs SCCs
- Both — every non-EEA involvement needs SCCs + TIA
- Manila only if the BPO is a processor
? Chapter V turns on EEA *origin* and third-country involvement, not on paperwork or on where the support team sits. Remote access from Manila is a disclosure/processing outside the EEA, so a mechanism (adequacy for the Philippines does not exist here, so SCCs + TIA) is required. Japan's adequacy decision removes the mechanism need for the Tokyo export — though adequacy is a snapshot, re-check the register. Processor status never removes the transfer analysis.

@@drill
Name the 2023 EU adequacy decision that covers US companies which self-certify compliance with its principles.
= Data Privacy Framework
= EU-US Data Privacy Framework
= DPF
= EU-US DPF
? The EU-US Data Privacy Framework (DPF), adopted by the Commission in July 2023 after the CJEU's Schrems II ruling (2020) invalidated Privacy Shield — following the US Executive Order 14086 and Data Protection Review Court safeguards. (The later Lata v European Parliament challenge, dismissed in 2024, was a challenge *to* the DPF, not the rationale for adopting it; there is no "GDPR Modernization" event.) A drill answer of "Privacy Shield" names the framework Schrems II killed, not the 2023 replacement.

@@flashcards
EEA personal data is disclosed or remotely accessed from a third country. What makes that a restricted transfer, regardless of paperwork? :: Any disclosure or remote access of EEA personal data from a third country is a Chapter V restricted transfer. It follows the data, not the paperwork — a 'processor' label or a contract does not remove the transfer character.
A country or certified framework offers essentially equivalent protection. What Commission finding lets data flow without extra safeguards? :: A Commission adequacy finding — for a country or a certified framework — lets data flow without SCCs or TIAs. Adequacy is a Commission determination, not a vendor's self-assessment.
You use the EU Commission's template contract for a third-country transfer. What else is required post-Schrems II? :: Standard Contractual Clauses are the Commission template, but post-Schrems II they are valid only with a Transfer Impact Assessment and supplementary measures where the destination law is weak. The template alone no longer survives.
SCCs alone do not survive a weak destination law. What documented, case-by-case assessment must accompany them? :: A Transfer Impact Assessment: a documented, case-by-case analysis of destination-country law and its practical effect on the transfer. It must be specific to the destination and the transfer, not a boilerplate paragraph.
A multinational wants intra-group transfers under NCA-approved rules. What are those rules called, and what approves them? :: Binding Corporate Rules: NCA-approved intra-group transfer rules for multinationals. The supervisory authority approves them; a self-written internal policy is not a BCR.
Privacy Shield fell and SCCs became conditional in 2020. Which CJEU ruling did that, and what conditions did it impose? :: Schrems II (C-311/18, 2020) invalidated Privacy Shield and conditioned SCCs on TIAs plus supplementary measures. The ruling, not a policy change, is why template-only transfers stopped surviving.
US companies self-certify under the July 2023 EU-US framework adopted after Privacy Shield fell. What safeguards and decision underpin it? :: The EU-US Data Privacy Framework: a July 2023 adequacy decision for US companies that self-certify, underpinned by US EO 14086 safeguards. Adopted after Schrems II invalidated Privacy Shield — certification is the condition of adequacy.
A TIA finds the destination law weak. What extra safeguards can be added alongside SCCs? :: Supplementary measures such as encryption and pseudonymisation, chosen to neutralise the specific weakness the TIA found. The safeguard must match the risk: encryption with keys held outside the destination, not a generic checkbox.
Chapter V turns on EEA origin, including remote access. Why are vendor headquarters, consent or cookie involvement not the test? :: Chapter V is triggered by EEA-origin personal data moving to a third country, including remote access. Vendor headquarters, the visitor's consent, or whether a cookie was involved do not change that test — a consented transfer to a third country is still a Chapter V transfer.

@@text
## Worked example — run one TIA before you code it
Trace this case by hand; the TIA exercise below changes the load-bearing facts. An EEA controller transfers *identifiable* purchase events to a US vendor under SCCs. The TIA examines US surveillance law: government access powers exist that can override the SCC promises. Supplementary measures? The data is plaintext and the vendor's engineers can read it — encryption with vendor-held keys would not help, because the party the law can compel is the party holding the keys. Decision: **SCCs alone fail; add encryption with keys held only by the EEA controller, or pseudonymise so the vendor cannot re-identify** — then re-run the TIA. Change one fact — the data is already pseudonymised and the controller alone holds the re-identification key — and the same destination can pass with SCCs + TIA + that measure.

```javascript
// Worked trace — destination law is weak; the question is whether a
// supplementary measure removes the importer's exposure to compulsion.
function tiaVerdict(f) {
  if (f.pseudonymised && f.keyHolder === "controller") return "supports SCCs + TIA";
  if (f.encrypted && f.keyHolder === "controller") return "supports SCCs + TIA";
  return "SCCs alone fail — add a controller-held-key measure or do not transfer";
}
console.log(tiaVerdict({ pseudonymised: false, encrypted: false, keyHolder: "vendor" }));
// -> SCCs alone fail (plaintext, vendor can read it)
console.log(tiaVerdict({ pseudonymised: true, encrypted: false, keyHolder: "controller" }));
// -> supports SCCs + TIA (vendor cannot re-identify)
```

Note what the TIA does *not* check: consent validity (law1), purpose (law2), or whether SCCs were signed. It judges the destination law and the measure's effectiveness against it.

@@exercise Warm-up: Is this a transfer?
Write `isRestrictedTransfer(fromRegion, toRegion, adequateCountries)` returning `true` when personal data moves from an EEA country (a member-state code like `"FR"` or `"DE"`, or the region tags `"EU"`/`"EEA"`) to a country NOT in the adequacy list. Transfers *within* the EEA are never restricted. `adequateCountries` uses the same code form as `toRegion` (house convention: codes throughout).
@@starter
function isRestrictedTransfer(fromRegion, toRegion, adequateCountries) {
  throw new Error("TODO: implement isRestrictedTransfer");
}
@@tests
check(isRestrictedTransfer("EU", "US", ["JP", "GB"]), true, "EU -> uncertified US = transfer");
check(isRestrictedTransfer("EEA", "JP", ["JP", "GB"]), false, "EEA -> adequate country = fine");
check(isRestrictedTransfer("EU", "FR", ["JP"]), false, "intra-EU is never a restricted transfer");
check(isRestrictedTransfer("US", "EU", ["JP"]), false, "incoming data is not an EEA-out transfer");
check(isRestrictedTransfer("DE", "PH", []), true, "DE -> Philippines (no adequacy) = transfer, even without any vendor list");
check(isRestrictedTransfer("JP", "US", []), false, "JP origin is not an EEA origin — Chapter V does not apply");
check(isRestrictedTransfer("EU", "GB", ["JP"]), true, "GB without adequacy in the list = transfer (check the register, do not assume)");
@@hint
Tier 1 — concept: Chapter V turns on EEA origin to a non-EEA destination; adequacy, not consent or vendor status, removes the restriction.
Tier 2 — approach: return false when the origin is not EEA, and false when the destination is itself EEA; otherwise the answer is whether the destination is missing from the adequacy list.
Tier 3 — code: build the EEA `Set` ("EU", "EEA", the 27 member states, IS/LI/NO); guard origin, guard destination, then `return !adequateCountries.includes(toRegion)`.
@@solution
const EEA = new Set(["EU", "EEA", "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO"]);
function isRestrictedTransfer(fromRegion, toRegion, adequateCountries) {
  if (!EEA.has(fromRegion)) return false;
  if (EEA.has(toRegion)) return false;
  return !adequateCountries.includes(toRegion);
}
@@exercise The transfer-route engine
Write `transferRoute(ctx)` where `ctx` is `{ hasAdequacy, hasSCCs, hasBCRs, hasTIA }` (`hasBCRs` means approved, NCA-approved BCRs), returning exactly one of: `"adequacy"` (adequacy wins), `"bcrs"` (BCRs — an independent route, recognised before SCCs), `"sccs-plus-tia"` (SCCs AND a TIA), `"sccs-incomplete"` (SCCs but no TIA), or `"none"` (no valid mechanism). Check adequacy first, then BCRs, then the SCC+TIA pair, then bare SCCs.
@@starter
function transferRoute(ctx) {
  throw new Error("TODO: implement transferRoute");
}
@@tests
check(transferRoute({ hasAdequacy: true, hasSCCs: false, hasBCRs: false, hasTIA: false }), "adequacy", "adequacy wins");
check(transferRoute({ hasAdequacy: false, hasBCRs: true, hasSCCs: true, hasTIA: false }), "bcrs", "BCR vendor with bare SCCs: BCR route is independent — not sccs-incomplete");
check(transferRoute({ hasAdequacy: false, hasBCRs: true, hasSCCs: false, hasTIA: false }), "bcrs", "BCRs as standalone route");
check(transferRoute({ hasAdequacy: false, hasBCRs: false, hasSCCs: true, hasTIA: true }), "sccs-plus-tia", "SCCs + TIA");
check(transferRoute({ hasAdequacy: false, hasBCRs: false, hasSCCs: true, hasTIA: false }), "sccs-incomplete", "SCCs without TIA");
check(transferRoute({ hasAdequacy: false, hasBCRs: false, hasSCCs: false, hasTIA: false }), "none", "nothing = do not transfer");
check(transferRoute({ hasAdequacy: false, hasBCRs: false, hasSCCs: false, hasTIA: true }), "none", "a TIA alone, with no mechanism, is not a route");
@@hint
Tier 1 — concept: adequacy and BCRs are standalone routes; only the SCC route carries the Schrems II TIA condition.
Tier 2 — approach: five early returns in priority order — adequacy, BCRs, SCC+TIA pair, bare SCCs, none. BCRs before SCCs matters: a BCR vendor must not be mislabelled for missing a TIA.
Tier 3 — code: `if (ctx.hasAdequacy) return "adequacy"; if (ctx.hasBCRs) return "bcrs"; if (ctx.hasSCCs && ctx.hasTIA) return "sccs-plus-tia"; if (ctx.hasSCCs) return "sccs-incomplete"; return "none";`
@@solution
function transferRoute(ctx) {
  if (ctx.hasAdequacy) return "adequacy";
  if (ctx.hasBCRs) return "bcrs";
  if (ctx.hasSCCs && ctx.hasTIA) return "sccs-plus-tia";
  if (ctx.hasSCCs) return "sccs-incomplete";
  return "none";
}
@@exercise Judge a TIA's supplementary measures
Write `tiaSupportsTransfer(facts)` returning `"supported"` or `"insufficient"`. `facts` is `{ destinationRisk: "weak" | "adequate", pseudonymised: boolean, encrypted: boolean, keyHolder: "controller" | "vendor" | "none" }`. Rules: when `destinationRisk === "adequate"`, the SCC route is supported regardless of measures (the TIA found no destination-law problem to mitigate). When `destinationRisk === "weak"`, the transfer is supported only if a controller-held-key measure removes the importer's exposure: `pseudonymised === true && keyHolder === "controller"`, or `encrypted === true && keyHolder === "controller"`. Vendor-held keys do not help — the compelled party is the key holder.
@@starter
function tiaSupportsTransfer(facts) {
  throw new Error("TODO: implement tiaSupportsTransfer");
}
@@tests
check(tiaSupportsTransfer({ destinationRisk: "adequate", pseudonymised: false, encrypted: false, keyHolder: "none" }), "supported", "adequate destination: no supplementary measure needed");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: true, encrypted: false, keyHolder: "controller" }), "supported", "pseudonymised, controller holds the key");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: false, encrypted: true, keyHolder: "controller" }), "supported", "encrypted, controller holds the key");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: false, encrypted: true, keyHolder: "vendor" }), "insufficient", "vendor-held key: the compelled party can decrypt — not a supplementary measure");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: true, encrypted: false, keyHolder: "vendor" }), "insufficient", "pseudonymisation with a vendor-held re-identification key still exposes the data");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: false, encrypted: false, keyHolder: "none" }), "insufficient", "plaintext to a weak-law destination: SCCs alone fail");
check(tiaSupportsTransfer({ destinationRisk: "weak", pseudonymised: false, encrypted: true, keyHolder: "none" }), "insufficient", "encrypted but no key holder stated: cannot demonstrate the measure works");
@@hint
Tier 1 — concept: a TIA judges the destination law plus whether a measure actually removes the importer's exposure to compulsion — key custody is the load-bearing fact.
Tier 2 — approach: split on destination risk first; for a weak destination, require a measure (pseudonymised or encrypted) *and* controller key custody together — either alone is insufficient.
Tier 3 — code: `if (facts.destinationRisk === "adequate") return "supported";` then require `(facts.pseudonymised || facts.encrypted) && facts.keyHolder === "controller"`.
@@solution
function tiaSupportsTransfer(facts) {
  if (facts.destinationRisk === "adequate") return "supported";
  if ((facts.pseudonymised === true || facts.encrypted === true) && facts.keyHolder === "controller") return "supported";
  return "insufficient";
}
@@exercise Find the transfer gaps in a vendor record
Write `vendorTransferGaps(vendor)` where vendor is `{ region, adequateCountries, hasSCCs, hasTIA }` (region and adequacy entries use the same code form, e.g. `"US"`, `"JP"`). Return an array of problem strings: `"restricted-transfer"` if the vendor is outside the EEA and outside adequacy; plus `"missing-sccs"` if a restricted transfer has no SCCs; plus `"missing-tia"` if SCCs exist but no TIA. A compliant vendor returns `[]`.
@@starter
function vendorTransferGaps(vendor) {
  throw new Error("TODO: implement vendorTransferGaps");
}
@@tests
check(vendorTransferGaps({ region: "FR", adequateCountries: [], hasSCCs: false, hasTIA: false }), [], "EEA vendor: no gaps");
const gaps1 = vendorTransferGaps({ region: "US", adequateCountries: ["JP"], hasSCCs: false, hasTIA: false });
check(gaps1, ["restricted-transfer", "missing-sccs"], "US vendor, no SCCs");
const gaps2 = vendorTransferGaps({ region: "US", adequateCountries: [], hasSCCs: true, hasTIA: false });
check(gaps2, ["restricted-transfer", "missing-tia"], "SCCs but no TIA");
check(vendorTransferGaps({ region: "JP", adequateCountries: ["JP"], hasSCCs: false, hasTIA: false }), [], "adequate country: no gaps");
check(vendorTransferGaps({ region: "US", adequateCountries: [], hasSCCs: true, hasTIA: true }), ["restricted-transfer"], "fully documented US vendor: only the transfer itself");
check(vendorTransferGaps({ region: "PH", adequateCountries: ["JP", "GB"], hasSCCs: true, hasTIA: true }), ["restricted-transfer"], "Philippines has no adequacy in the list: SCCs+TIA leaves only the transfer itself");
check(vendorTransferGaps({ region: "PH", adequateCountries: [], hasSCCs: false, hasTIA: true }), ["restricted-transfer", "missing-sccs"], "a TIA without SCCs does not cure a missing mechanism");
@@hint
Tier 1 — concept: gaps layer — first whether the flow is a restricted transfer at all (EEA origin excluded, adequacy excludes), then whether the SCC route is complete.
Tier 2 — approach: build the result array incrementally; only add the SCC/TIA problems when the transfer is restricted, and only add `"missing-tia"` when SCCs exist.
Tier 3 — code: EEA `Set` membership plus `vendor.adequateCountries.includes(vendor.region)` decides `restricted`; then `if (restricted && !vendor.hasSCCs) ...` and `if (restricted && vendor.hasSCCs && !vendor.hasTIA) ...`.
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
## Try it, then Lab 5 and Lab 11
Next: **Lab 5 — Regional Geo-Logic: Opt-In vs Opt-Out** (region selection for the cookie gate), then **Lab 11 — Global Regime Scenario Audit** audits vendor and regime scenarios across this track — the graded version of the vendor-record exercise above.

Sandbox check (exploratory, not credited): set the region to **EU** and leave consent unset — expected: BLOCKED, and the Audit Log shows the consent-linked data has no non-EEA destination in this build. The sandbox models the region gate, not SCCs or TIAs; do not read its BLOCKED state as transfer compliance. Lab 11 is where transfer gaps are graded.

## Sources & check date

Checked **2026-12-21**. GDPR Chapter V, CJEU Schrems II (C-311/18), Commission SCCs and the EU–US Data Privacy Framework adequacy decision. Adequacy decisions are renewed, amended, and revoked — re-check the current Commission adequacy register; do not quote an EU–UK duration (UNVERIFIED in this check).
