@@lesson japan3_cross_border Cross-Border Transfers: Article 28 Deep Dive
@@concepts cross-border, article-28, ekkyo-ido, kijun-goutai-seido, disclosure

@@objectives
- Apply Article 28: equivalent-level countries (EU/EEA and UK as checked 2026-12-21) and 基準適合体制 (ABECs) need no Article 28 consent; otherwise disclose and obtain specific consent.
- Handle foreign 委託 (cloud processors) separately from third-party provision, and keep purpose, supervision, and records duties in both cases.
- Build an Article 28 transfer gate that fails closed on missing disclosure or consent.


@@text
## Prerequisites

- Required: **japan1** (個人データ vs. 個人関連情報, 委託 supervision) and **japan2** (Art. 31 matching — the other consent trigger).
- Optional: **audit5** (SCC/TIA discipline — the GDPR analogue for transfers).
- Forward link: **japan4** covers processed information that can move abroad without consent.

## Why it matters

A consent obtained *without* the Article 28(2) disclosure — country, that country's protection system, the recipient's measures — is defective, however pretty the banner. And a pure foreign cloud processor is not the same legal animal as a US SaaS using your data for its own products: treating them identically either over-blocks storage or under-protects a real transfer. This lesson makes you judge disclosure sufficiency and the processor/own-purpose branch from the facts, not from a flag that says `disclosureGiven`.

## Worked example: disclosure first, consent second

Run this trace. Consent is checked *after* disclosure completeness — order is the rule, not a detail.

```javascript
function art28Check(flow) {
  const disclosureComplete =
    typeof flow.disclosure?.country === "string" && flow.disclosure.country.trim() &&
    typeof flow.disclosure?.system === "string" && flow.disclosure.system.trim() &&
    typeof flow.disclosure?.measures === "string" && flow.disclosure.measures.trim();
  const consentValid = flow.consentGiven === true && flow.givenAfterDisclosure === true;
  return { disclosureComplete, consentValid, allowed: disclosureComplete && consentValid };
}
console.log(art28Check({ disclosure: { country: "United States", system: "sectoral/FTC patchwork, no omnibus law", measures: "encryption + access controls" }, consentGiven: true, givenAfterDisclosure: true }));
console.log(art28Check({ disclosure: { country: "United States", system: "", measures: "encryption" }, consentGiven: true, givenAfterDisclosure: false }));
```

The second exercise below generalises this: it derives the frame (entrustment vs. adequacy vs. Article 28 consent) from the recipient's actual use, and checks disclosure completeness from the disclosure object itself.

@@text
This is the one place Japan's regime is *genuinely strict* — and the reason a "we just use AWS us-east-1 / a US SaaS / Google Analytics" architecture needs a real consent flow. **Article 28** (外国にある第三者への提供 — provision to a third party located in a foreign country) sits right after the domestic third-party-provision rule (Article 27) and adds a layer on top: if the recipient is **outside Japan**, consent alone is not enough — you must also **disclose, before asking**, information about the destination country and the recipient's safeguards.

No 2026 amendment had been shown enacted or in force at the time this lesson was last checked: the PPC decided a reform policy under the triennial review on **9 January 2026**, and a policy decision is not an enacted amendment. What follows therefore describes the **Article 28 core as stable since the 2020 rewrite** (in force April 2022), pending verification of an enacted text at the PPC — not a 2026 amendment. (Japan reviews the APPI on a roughly three-year cycle.)

@@text
## The rule (Article 28(1))

When a 個人情報取扱事業者 provides **個人データ** (personal data) to a **第三者 located in a foreign country**, it must, **except in the cases of Article 27(1)** (statutory obligation, protection of life/body/property where consent is difficult, public health, etc.), obtain the data subject's **prior consent** — and that consent must specifically be **consent to the provision to a foreign third party** (外国にある第三者への提供を認める旨の同意), not just generic consent.

Two things are *outside* the consent requirement:

1. **同等水準国 (equivalent-level countries)** — foreign countries designated by PPC rule as having a protection level **equivalent to Japan's**. As checked on 2026-12-21 this was **the EU/EEA and the UK**, via the Japan–EU mutual adequacy arrangement (January 2019) and the UK's subsequent inclusion — re-check the current PPC designation list before relying on it. Data flowing to a designated country needs **no Article 28 consent**; purpose limits, records, and processor supervision still apply.
2. **基準適合体制 (system meeting standards / 相当措置)** — a foreign third party that has **established a system meeting PPC-rule standards equivalent to Japan's security-management measures** (the substance of Articles 20–22: security control, supervision, etc.). The consent requirement is lifted **only where the recipient's system actually meets those standards** and that basis is documented — it is not a label a recipient can claim. This is Japan's functional analogue of GDPR's SCCs — the mechanism by which a foreign processor (or partner) can lawfully receive data **without per-user consent**, subject to that confirmation.

@@text
## The disclosure duty (Article 28(2)) — the part everyone forgets

Even when you *are* relying on consent, you must **first inform the data subject** of three things (specified by PPC rule), *before* obtaining that consent:

1. **移転先国の名称** — the **name of the destination country**.
2. **当該国の個人情報保護制度に関する情報** — information about **that country's personal-information protection system** (e.g. does it have a privacy law? a supervisory authority? is there a framework equivalent to Japan's? — for the US, for instance, the absence of a single omnibus law and the sectoral/FTC patchwork is material).
3. **当該第三者が講ずる個人情報保護措置** — the **protective measures the recipient will take** with the data.

This is a **pre-consent transparency step**, not a post-hoc notice. A consent obtained *without* it is defective. In CMP terms: your Article 28 consent flow must render a disclosure block (country + system summary + recipient safeguards) *before* the accept button — which is exactly the kind of thing a naive EU-style banner does *not* do.

@@text
## 委託 (entrustment) to a foreign cloud — the nuance

When the foreign recipient is a **pure processor** — a 委託先 (e.g. a hyperscale cloud) that stores/processes **only on your instructions** and never uses the data for its own purposes — the analysis shifts: it is not a "third party" receiving data for its own ends, so the full Article 28 consent-and-disclosure regime is not the operative frame. Instead you rely on **委託 supervision (Article 25)** and must ensure and **document equivalent-level protection** of the data abroad; the 基準適合体制 route exists precisely so foreign recipients can *demonstrate* that equivalent protection. This is a qualified branch, not an "allow": purpose limits (Articles 17–18), supervision, records, and equivalent-protection confirmation **survive** first-party/server-side handling, and if the recipient exceeds your instructions or uses the data for its own purposes, the Article 28 consent-and-disclosure frame returns.

The strict frame bites when the foreign party **uses the data for its own purposes** — a US analytics vendor building its own audience graphs, a global SaaS that mines your customers' data, an ad platform receiving your personal data. There, Article 28(1) consent + Article 28(2) disclosure apply in full (unless adequacy or 基準適合体制).

@@text
## What this means for your CMP

For a global service with Japanese users, the cross-border decision tree per data flow is:

1. **Is it 個人データ (personal data)?** If it is only 個人関連情報 (a standalone cookie ID), Article 28 does **not** apply — only 外部送信規律 notice (and Article 31 if matched). *This is why GA is usually a notice problem, not an Article 28 problem.*
2. **Is the recipient foreign?** If domestic, Article 28 is irrelevant (but Articles 27/18 still apply).
3. **Adequate country (EU/UK, as checked 2026-12-21) or a confirmed 基準適合体制?** → no Article 28 consent needed. Document the basis — and purpose limits, supervision, and records still apply.
4. **Otherwise** → run a **consent flow that first shows the Article 28(2) disclosure** (country, system, recipient measures), then captures specific consent to foreign provision. Record it (Article 29/30).

@@quiz
A Japanese site sends user personal data to a US analytics vendor that will use it for its own purposes. The vendor is NOT in an adequate country and has no 基準適合体制. What is required?
* Prior consent specific to foreign provision, PLUS pre-consent disclosure of the country, its protection system, and the vendor's safeguards (Art. 28)
- Consent only — disclosure is optional
- Nothing — personal data can freely flow to the US
- Only a privacy-policy update, no consent
? Article 28(1) requires consent to *foreign* provision, and Article 28(2) requires the three disclosures BEFORE consent is obtained. Both are mandatory absent adequacy or 基準適合体制. "Consent only" drops the disclosure that makes the consent valid; "nothing — personal data can freely flow" treats foreign provision like domestic provision; and a privacy-policy update is not consent at all, let alone consent specific to foreign provision.

@@quiz
Which foreign destinations currently enjoy "equivalent-level country" (同等水準国) status under APPI, requiring NO Article 28 consent?
* The EU/EEA and the UK
- The United States and Canada
- Japan and South Korea
- Any country with a GDPR-like law
? Only the EU/EEA and UK, via the Japan–EU mutual adequacy arrangement (2019) and the UK's inclusion. The US and Canada are not designated, and "any country with a GDPR-like law" is not the test — designation is by PPC rule, not by resemblance. Japan itself is the origin, not a destination; South Korea is not on the 2026-12-21 list. Hence the strict Article 28 flow for US vendors.

@@quiz
What is 基準適合体制 (system meeting standards)?
* A foreign recipient's system meeting PPC-rule standards equivalent to Japan's security measures, which lifts the Article 28 consent requirement
- A Japanese government certification for domestic companies
- The opt-out filing (届出) procedure
- A cookie-consent banner standard
? 基準適合体制 (相当措置) is Japan's SCC-like mechanism: a foreign third party that demonstrates equivalent protection can receive data without per-user consent. It is the practical route for foreign processors/partners. It is not a Japanese government certification for domestic companies, not the opt-out filing (届出) procedure for domestic provision, and not a cookie-consent banner standard — three different instruments in three different places in the law.

@@quiz
A pure foreign cloud processor (委託先) that stores data only on your instructions, never for its own purposes, is primarily governed by…
* Entrustment supervision (Art. 25) + documented equivalent-level protection abroad — not the full Article 28 consent-and-disclosure frame, but purpose, supervision, and record duties survive
- Article 28 consent + disclosure, exactly like any third party
- No rules at all
- Only 外部送信規律
? When the foreign party is a pure processor that does not use data for its own ends, the frame shifts to 委託 supervision and documented equivalent-protection assurance (often evidenced via 基準適合体制). Purpose, supervision, and record duties survive; the strict consent+disclosure frame returns if the recipient exceeds instructions or uses data for its own purposes. "Article 28 consent + disclosure, exactly like any third party" applies the wrong frame to a pure processor; "no rules at all" drops the duties that survive; and "only 外部送信規律" confuses the external-transmission lens (related information) with the personal-data entrustment frame.

@@drill
Name the three items that must be disclosed BEFORE obtaining Article 28 consent.
= the name of the destination country (移転先国の名称)
= information about that country's personal-information protection system
= the protective measures the recipient will take (当該第三者が講ずる個人情報保護措置)
? Article 28(2) + PPC rule: country name, that country's system, recipient's safeguards — all disclosed before consent, or the consent is defective. A recipient name alone, or a generic "data may be transferred abroad" sentence, covers at most one of the three items; the system description (e.g. the US sectoral/FTC patchwork) is a separate, required item.

@@drill
Give two routes that avoid the Article 28 per-user consent requirement for a foreign transfer of personal data.
= the destination is an equivalent-level country (EU/EEA or UK)
= the recipient has a 基準適合体制 (system meeting Japan's standards)
? Adequacy (EU/UK) and 基準適合体制 are the two consent-free routes for a transfer. Article 27(1) statutory exceptions (e.g. a legal obligation) also sit outside the requirement, but they are not transfer mechanisms — and the opt-out filing (届出) is a domestic Art. 27(2) route, not a cross-border one.

@@flashcards
You send personal data to a third party in a foreign country. What consent and pre-consent disclosure are required, unless an exception applies? :: Prior consent SPECIFIC to foreign provision, plus pre-consent disclosure under Art. 28(2): destination country, that country's protection system, and the recipient's safeguards. Generic consent or disclosure after consent does not satisfy Art. 28.
Which countries were equivalent-level as checked on 2026-12-21, so no Article 28 consent is needed — and which duties still apply? :: As checked 2026-12-21, only the EU/EEA and the UK were 同等水準国 (Japan-EU mutual adequacy 2019, plus the UK). No Art. 28 consent is needed for them — but purpose, record and supervision duties still apply. Re-check the PPC list.
A foreign recipient claims a PPC-rule system meeting standards lifts the consent requirement. When does that actually hold? :: Only where the foreign recipient's system actually meets PPC-rule standards equivalent to Japan's security measures (the substance of Arts. 20-22) and the basis is documented — Japan's SCC-like route. A bare claim of a system, undocumented, does not lift consent.
You ask for foreign-provision consent without first telling the user the destination, its protection system and the recipient's safeguards. Why is that consent defective? :: Art. 28(2) disclosure must come BEFORE consent: (1) destination country name, (2) that country's protection system, (3) the recipient's safeguards. Consent obtained without this pre-disclosure is defective, however clear the yes/no was.
A pure foreign processor uses data only on your instructions. Is that the full Article 28 consent frame, or entrustment supervision, and what survives? :: A pure foreign processor (data only on your instructions) is governed by 委託 supervision (Art. 25) plus documented equivalent-protection assurance, not the full Art. 28 consent frame. Purpose, supervision and records survive; the strict frame targets foreign parties using data for their own purposes.
A standalone cookie ID (related information, not personal data) crosses the border via GA. Does Article 28 apply, or is it a notice problem? :: A standalone cookie ID (個人関連情報, not 個人情報) does NOT trigger Art. 28 — only the 外部送信規律 notice (and Art. 31 if matched). That is why GA is a notice problem, not an Art. 28 problem.
You obtain generic consent and then send personal data abroad. Why is that insufficient for Article 28? :: Art. 28 consent must be specifically 'consent to provision to a foreign third party'. Generic consent covers the processing, not the foreign destination — the specificity requirement is what makes the consent valid for the transfer.
A PPC reform policy was decided on 9 January 2026. Was an enacted 2026 amendment shown in force at the 2026-12-21 check, and what structure does the lesson still teach? :: No: no 2026 amendment had been shown enacted or in force at the 2026-12-21 check. The Art. 28 consent + adequacy + 基準適合体制 + disclosure structure taught here is the 2020-rewrite core, pending verification of an enacted text.

@@exercise The Article 28 transfer gate
Write `canTransfer(t)` — the cross-border decision for one data flow. `t` has flags `{ isPersonalData, toForeign, adequate, equivalentSystem, consentGiven, disclosureGiven }` (booleans, missing → false). Return `{ allowed, needsConsent, needsDisclosure }`:
- If it is **not personal data** OR **not foreign** → Article 28 doesn't apply: `{ allowed: true, needsConsent: false, needsDisclosure: false }`.
- If it **is personal data to a foreign country** AND (`adequate` OR `equivalentSystem`) → no consent needed: `{ allowed: true, needsConsent: false, needsDisclosure: false }`.
- Otherwise → consent AND disclosure are both required; `allowed` is `true` only when **both** `consentGiven` and `disclosureGiven` are true. (`needsConsent`/`needsDisclosure` are `true`.)
This exercise models only the Article 28 gate. It does not model 委託 supervision, purpose limits (Arts. 17–18), record-keeping, or the equivalent-protection confirmation that survive the "no consent" branches above.
@@starter
function canTransfer(t) {
  throw new Error("TODO: implement canTransfer");
}
@@tests
check(canTransfer({ isPersonalData: false, toForeign: true }), { allowed: true, needsConsent: false, needsDisclosure: false }, "related info (GA-like): Art. 28 doesn't apply");
check(canTransfer({ isPersonalData: true, toForeign: false }), { allowed: true, needsConsent: false, needsDisclosure: false }, "domestic: Art. 28 doesn't apply");
check(canTransfer({ isPersonalData: true, toForeign: true, adequate: true }), { allowed: true, needsConsent: false, needsDisclosure: false }, "EU/UK adequacy: no consent");
check(canTransfer({ isPersonalData: true, toForeign: true, equivalentSystem: true }), { allowed: true, needsConsent: false, needsDisclosure: false }, "基準適合体制: no consent");
check(canTransfer({ isPersonalData: true, toForeign: true, consentGiven: true, disclosureGiven: true }), { allowed: true, needsConsent: true, needsDisclosure: true }, "US vendor WITH consent + disclosure: allowed");
check(canTransfer({ isPersonalData: true, toForeign: true, consentGiven: true, disclosureGiven: false }), { allowed: false, needsConsent: true, needsDisclosure: true }, "consent WITHOUT disclosure: defective -> blocked");
check(canTransfer({ isPersonalData: true, toForeign: true }), { allowed: false, needsConsent: true, needsDisclosure: true }, "no consent, no disclosure: blocked");
@@hint
Tier 1 - concept: Article 28 applies only to personal data going foreign, and adequacy or a confirmed equivalent system removes the consent duty — not the other duties.
Tier 2 - approach: guard the two "doesn't apply" cases first, then the two consent-free routes, then fail closed unless both consent and disclosure are present.
Tier 3 - code: `if (!t.isPersonalData || !t.toForeign) return { allowed: true, needsConsent: false, needsDisclosure: false };` then `allowed: t.consentGiven === true && t.disclosureGiven === true`.
@@solution
function canTransfer(t) {
  if (!t.isPersonalData || !t.toForeign) return { allowed: true, needsConsent: false, needsDisclosure: false };
  if (t.adequate === true || t.equivalentSystem === true) return { allowed: true, needsConsent: false, needsDisclosure: false };
  return {
    allowed: t.consentGiven === true && t.disclosureGiven === true,
    needsConsent: true,
    needsDisclosure: true,
  };
}

@@exercise Derive the frame: processor, adequacy, or Article 28?
The gate above takes `adequate` and `equivalentSystem` as given flags. Now derive the frame from facts. Write `classifyTransfer(flow)` where `flow` is:

```javascript
{ isPersonalData, toForeign, recipientUse: 'only-on-instructions'|'own-purpose'|'exceeds-instructions',
  adequate, equivalentSystemConfirmed,
  disclosure: { country, system, measures }, consentGiven, givenAfterDisclosure }
```

Return `{ frame, allowed, needsConsent, needsDisclosure, disclosureComplete }`:
- Not personal data, or not foreign → `frame: 'not-applicable'`, `allowed: true`, both needs flags `false`.
- Personal data, foreign, `recipientUse === 'only-on-instructions'` (a pure 委託 processor) → `frame: 'entrustment'`, `allowed: true`, both needs flags `false`. Supervision and equivalent-protection duties survive, but this gate does not model them.
- Otherwise, if `adequate` → `frame: 'adequacy'`; else if `equivalentSystemConfirmed` → `frame: 'equivalent-system'`. Both: `allowed: true`, both needs flags `false`.
- Otherwise → `frame: 'article-28'`, both needs flags `true`. `disclosureComplete` is true only when all three disclosure fields are non-blank strings. `allowed` is true only when `disclosureComplete` **and** `consentGiven === true` **and** `givenAfterDisclosure === true`.
@@starter
function classifyTransfer(flow) {
  throw new Error("TODO: implement classifyTransfer");
}
@@tests
check(JSON.stringify(classifyTransfer({ isPersonalData: false, toForeign: true, recipientUse: "own-purpose" })), JSON.stringify({ frame: "not-applicable", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false }), "related info: Article 28 does not apply");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "only-on-instructions" })), JSON.stringify({ frame: "entrustment", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false }), "pure foreign cloud processor: entrustment frame, not Article 28");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "own-purpose", adequate: true })), JSON.stringify({ frame: "adequacy", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false }), "adequate destination: no consent");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "own-purpose", equivalentSystemConfirmed: true })), JSON.stringify({ frame: "equivalent-system", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false }), "confirmed equivalent system: no consent");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "own-purpose", disclosure: { country: "United States", system: "sectoral/FTC patchwork", measures: "encryption" }, consentGiven: true, givenAfterDisclosure: true })), JSON.stringify({ frame: "article-28", allowed: true, needsConsent: true, needsDisclosure: true, disclosureComplete: true }), "complete disclosure + consent after it: allowed");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "own-purpose", disclosure: { country: "United States", system: "", measures: "encryption" }, consentGiven: true, givenAfterDisclosure: true })), JSON.stringify({ frame: "article-28", allowed: false, needsConsent: true, needsDisclosure: true, disclosureComplete: false }), "missing system description: disclosure incomplete, fails closed");
check(JSON.stringify(classifyTransfer({ isPersonalData: true, toForeign: true, recipientUse: "exceeds-instructions", disclosure: { country: "United States", system: "sectoral/FTC patchwork", measures: "encryption" }, consentGiven: true, givenAfterDisclosure: false })), JSON.stringify({ frame: "article-28", allowed: false, needsConsent: true, needsDisclosure: true, disclosureComplete: true }), "processor exceeding instructions returns to Article 28; consent before disclosure is defective");
@@hint
Tier 1 - concept: the frame follows the recipient's actual use — a pure processor is entrustment, own-purpose or excess use is Article 28 — and disclosure completeness is judged field by field.
Tier 2 - approach: check applicability, then entrustment, then the two consent-free routes, then build the Article 28 answer from a completeness check plus consent timing.
Tier 3 - code: `const disclosureComplete = ["country","system","measures"].every((k) => typeof flow.disclosure?.[k] === "string" && flow.disclosure[k].trim().length > 0);` then `allowed: disclosureComplete && flow.consentGiven === true && flow.givenAfterDisclosure === true`.
@@solution
function classifyTransfer(flow) {
  if (!flow.isPersonalData || !flow.toForeign) {
    return { frame: "not-applicable", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false };
  }
  if (flow.recipientUse === "only-on-instructions") {
    return { frame: "entrustment", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false };
  }
  if (flow.adequate === true) {
    return { frame: "adequacy", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false };
  }
  if (flow.equivalentSystemConfirmed === true) {
    return { frame: "equivalent-system", allowed: true, needsConsent: false, needsDisclosure: false, disclosureComplete: false };
  }
  const disclosureComplete = ["country", "system", "measures"].every(
    (k) => typeof flow.disclosure?.[k] === "string" && flow.disclosure[k].trim().length > 0);
  return {
    frame: "article-28",
    allowed: disclosureComplete && flow.consentGiven === true && flow.givenAfterDisclosure === true,
    needsConsent: true,
    needsDisclosure: true,
    disclosureComplete,
  };
}

@@text
## Try it, then japan4

Next: **japan4_anonymized_info** — processed-information forms that can move without Article 28 consent, if the Art. 43 conditions are actually met. Sandbox check (exploratory, not credited): in **🇯🇵 JP · Notice**, run the scan with a US analytics tag on; expected: GA fires (related information, notice lens), while a personal-data flow to the US would need the Article 28 consent + disclosure branch.

@@text
## まとめ (Summary — 日本語)

- **第28条**：個人データを**外国にある第三者**へ提供する際、原則として**「外国への提供を認める旨の」事前の特定同意**が必要（第27条第1項の例外＝法令等を除く）。
- **同意が不要になる経路は2つ**：①**同等水準国**（個情委規則で指定。**現状はEU/EEAと英国のみ**＝日EU相互信頼対策2019年＋英国）②**基準適合体制**（外国の第三者が日本の安全管理措置に相当する体制を整備＝SCCsに相当する経路）。
- **第28条第2項の事前情報提供**（同意**前**に本人へ示す）：①**移転先国の名称** ②**当該国の個人情報保護制度に関する情報** ③**当該第三者が講ずる保護措置**。**これを示さない同意は無効**。
- **純粋な外国クラウド（委託先）**は、自社目的で利用しない限り「第三者への提供」ではなく、**委託の監督（第25条）＋同等水準の保護の確保**で対応（基準適合体制で証明）。**外国の者が自社目的で利用する場合は第28条の同意＋情報提供が完全に適用**。
- **個人関連情報（単独のCookie ID等）は第28条の対象外** → 外部送信規律の公表（＋突合があれば第31条）のみ。だからGAは「第28条の問題」ではなく「公表の問題」。
- **CMP設計**：越境フローごとに「個人データか？→外国か？→同等水準/基準適合体制か？→でなければ情報提供＋特定同意」の分岐を実装し、記録（第29条/第30条）を残す。

Next: 匿名加工情報 & 仮名加工情報 — the two "processed information" categories that decide what data you can freely move versus what must stay internal.

@@text
## Sources & check date

Checked **2026-12-21**. PPC homepage (ppc.go.jp/en): triennial-review reform policy decided 9 January 2026; latest consolidated APPI text listed was 2 March 2023 (as of 1 April 2023) — no 2026 amendment promulgation or entry into force was shown, so Article 28 is taught as the 2020-rewrite core, not as a 2026 amendment. Adequacy (EU/EEA, UK) and 基準適合体制 standards should be re-checked against current PPC rules/designations before use. Paragraph-level citations in this lesson should be confirmed against the PPC English consolidated text and the e-Gov law library.