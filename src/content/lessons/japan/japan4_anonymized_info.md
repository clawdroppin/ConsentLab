@@lesson japan4_anonymized_info 匿名加工情報 & 仮名加工情報: Data You Can Move
@@concepts anonymized-info, pseudonymized-info, tokumei-kakou, kame-kakou, data-movement

@@objectives
- Distinguish 匿名加工情報 (Arts. 2(6), 43–46) from 仮名加工情報 (Arts. 2(5), 41–42) by provision rights and re-identification risk.
- Apply the 仮名加工情報 freedoms and bans: purpose change by publicisation, no external provision, no re-identification, no contacting the individual.
- Route a dataset correctly: masking alone is not anonymisation, and only the required processed form may be sold or shared.


@@text
## Prerequisites

- Required: **japan1** (個人情報 classification and purpose limits) and **japan2** (when a cookie ID is related information vs. personal data).
- Optional: **japan3** (why moving *personal* data abroad needs consent — this lesson is the processed-form escape hatch).
- Forward link: **japan5** slots these forms into the `decide()` branch; **Lab 14** grades it.

## Why it matters

Masking a name column feels like anonymisation. It is not: if the handler kept the deletion key and can re-join the rows, the dataset is 仮名加工情報 at best — internal use only, and selling it is an Article 41 violation. The reverse error is just as common: treating every pseudonymized dataset as raw personal data and re-consenting everyone for an internal purpose change that 仮名加工情報 permits by publicisation alone. Both mistakes come from judging the *label* ("anonymous", "pseudonymized") instead of the processing facts and the conditions. The exercises below grade the facts.

## Worked example: same rows, two processing intents

Run this trace. The only difference between the two datasets is *how* they were processed and what was protected afterwards.

```javascript
function assessWorked(d) {
  const processedProperly =
    d.intent === "create-anonymized" &&
    d.deletedIdentifiers && d.deletedIdCodes && d.deletedLinkingCodes && d.deletedUnusualValues;
  const canProvide =
    processedProperly && d.securityControlOverDeleted && d.itemsPublicized && d.provisionDisclosure;
  return { processedProperly, canProvide, reason: canProvide ? "Art. 43 conditions met" : "conditions unmet — internal only or reprocess" };
}
console.log("masked name only:", assessWorked({ intent: "security-mask", deletedIdentifiers: true, deletedIdCodes: false, deletedLinkingCodes: false, deletedUnusualValues: false, securityControlOverDeleted: false, itemsPublicized: false, provisionDisclosure: false }));
console.log("rule-34 processing:", assessWorked({ intent: "create-anonymized", deletedIdentifiers: true, deletedIdCodes: true, deletedLinkingCodes: true, deletedUnusualValues: true, securityControlOverDeleted: true, itemsPublicized: true, provisionDisclosure: true }));
```

The second exercise generalises this: it adds the handler bans (re-identification, acquiring the deleted data) on top of the processing and provision conditions.

@@text
Japan's 2020 rewrite added two special "processed information" categories that solve a real business problem: *how do we use and share user data without re-asking consent for everything?* They are **匿名加工情報** (anonymously processed information) and **仮名加工情報** (pseudonymously processed information). They are easy to confuse and the difference decides what you can ship externally versus what must stay inside. Get this right and you unlock data reuse; get it wrong and you either over-block your data team or commit an Article 41/43 violation.

@@text
## 匿名加工情報 (anonymously processed information) — Articles 2(6), 43–46

**Definition:** personal information processed so that **a specific individual cannot be identified** AND **the original information cannot be restored** (Article 2(6)). Because it is no longer 個人情報, it **can be provided to third parties — even sold — without consent, subject to the Article 43 conditions below** (appropriate processing, security control, item publication, disclosure on provision, and no re-identification). That is the whole point: a lawful, consent-free data-movement channel — not an unconditional one.

But it is heavily conditioned (Article 43):

1. **適切な加工 (appropriate processing, Art. 43(1) + rule 34):** delete identifying descriptions, delete **all 個人識別符号**, delete codes that link records across databases, delete **特異な記述** (unusual values that identify, e.g. "age 116 when only a handful exist in Japan"), plus other appropriate measures.
2. **安全管理措置 (security control, Art. 43(2)):** protect the **deleted descriptions, identification codes, and the processing method** (削除情報等) so they cannot leak and enable re-identification.
3. **項目の公表 (publish the items, Art. 43(3)):** publicize which pieces of personal information the dataset contains.
4. **提供時の明示 (disclose on provision, Art. 43(4)):** before giving it to a third party, publicize the items + method **and** explicitly tell the recipient the data **is 匿名加工情報**.
5. **識別行為の禁止 (no re-identification, Art. 43(5)/45):** the creator/handler must **not** match it against other information to identify anyone, and must **not** acquire the deleted information.

**The trap:** simply *masking* data (e.g. hiding a name field "for security") does **not** make it 匿名加工情報. You must process it **with the intent of creating 匿名加工情報**, following the rule-34 standards. Masking-as-a-security-measure ≠ 匿名加工情報.

@@text
## 仮名加工情報 (pseudonymously processed information) — Articles 2(5), 41–42

**Definition:** personal information processed so that **a specific individual cannot be identified *unless matched with other information*** (Article 2(5)) — e.g. you delete/replace direct identifiers but keep enough that re-identification is *possible* if you hold the key. In the hands of the business that created it, 仮名加工情報 is **usually still 個人情報** (because it holds the deletion key).

**What it unlocks (the deal):** because re-identification remains possible *within your own walls*, the law relaxes the **purpose** rules for **internal** use:

- **利用目的の変更制限が外れる (Art. 17(2) lifted, Art. 41 — paragraph split between Art. 41(4) and Art. 41(9) UNVERIFIED at paragraph level in the 2026-12-21 re-check; confirm against the PPC consolidated text):** you may **change the purpose of use** for internal analysis/AI training — you only need to **公表 (publicize)** the new purpose, **no individual notice** required. This is the killer feature: it lets you repurpose years of accumulated data for analytics without re-consenting everyone.
- **Exempt from 漏えい報告 (Art. 26) and 開示・利用停止請求対応 (Arts. 32–39)** (Art. 41 — same paragraph-level caveat) — lighter operational burden.

**What it forbids (the price):**

- **第三者提供禁止 (no third-party provision, Art. 41(6)/42(1))** — except 委託 (entrustment), 事業承継 (succession), and 共同利用 (joint use) within their own conditions. **You cannot hand 仮名加工情報 to a third party for their own use, and prior consent does not cure a provision outside those exceptions.**
- **再識別禁止 (no re-identification, Art. 41(7)).**
- **本人への連絡禁止 (no contacting the individual** by phone/DM/visit for that person, Art. 41(8)).

@@text
## The one-line rule

> **外に出すなら匿名加工、社内だけなら仮名加工.**
> *Sending data outside? It must be 匿名加工情報. Keeping it internal (analysis, AI)? 仮名加工情報 is enough — and it unlocks purpose changes.*

| Goal | 個人情報 (raw) | 仮名加工情報 | 匿名加工情報 |
|---|---|---|---|
| Internal analysis, purpose change | ✗ (Art. 17(2) blocks change) | ✓ (publicize new purpose) | ✓ |
| Provide/sell to a third party | consent or another Art. 27 exception (Art. 27) | ✗ (Art. 41(6) forbids, except 委託/共同利用/事業承継) | ✓ (publicize + disclose, Art. 43(4)) |
| Contact the individual | ✓ | ✗ (Art. 41(8)) | n/a (no individual) |

Two more practical notes:

- The **元データ (original personal data)** behind a 仮名加工 dataset can *still* be provided to a third party **with consent** — pseudonymizing the working copy does not freeze the source.
- **削除情報等 (the deletion key)** must itself be security-controlled (Art. 41(2)) — if it leaks, the "pseudonymized" data is re-identified and you have a breach.

@@quiz
A company wants to SELL a customer-behavior dataset to a third party. Which form is legally required?
* 匿名加工情報 (anonymously processed information) — 仮名加工情報 may NOT be provided to third parties
- 仮名加工情報 (pseudonymously processed information)
- Raw 個人情報 with a privacy-policy update
- Any form, as long as names are removed
? Article 41(6)/42(1) forbid providing 仮名加工情報 to third parties for their own use (委託/共同利用/事業承継 excepted). For processed-form data, only 匿名加工情報 (Art. 43) can move externally — and only with item publication + explicit disclosure to the recipient. 仮名加工情報 is the internal form, however well masked; raw 個人情報 with a privacy-policy update alone has no basis (it needs consent or another Art. 27 exception); and "names removed" describes masking, not rule-34 anonymisation.

@@quiz
What does 仮名加工情報 uniquely unlock that raw 個人情報 does not?
* Changing the purpose of use for internal analysis by merely publicizing it (no individual notice) — Art. 17(2) lifted
- Free third-party provision
- Contacting users by phone for marketing
- Avoiding all security obligations
? Art. 41 lifts the purpose-change restriction for internal use — publicize the new purpose, no re-consent. The 41(4)/(9) paragraph split was unverified in the 2026-12-21 re-check, so cite Art. 41 generally until confirmed against the PPC consolidated text. "Free third-party provision" inverts the trade; "contacting users" and "avoiding all security obligations" name prohibitions and surviving duties — the freedom is internal repurposing only, bought with no external provision, no re-identification, and no contacting the individual.

@@quiz
A team "anonymized" a dataset by masking the name column as a security measure. Is it 匿名加工情報?
* No — masking-as-security is not 匿名加工情報; you must process with the intent of creating 匿名加工情報 per the rule-34 standards
- Yes — any masking makes it anonymous
- Yes — as long as names are gone
- Only if the data is also encrypted
? PPC Q&A: 匿名加工情報 requires deliberate processing per the standards (delete identifiers, 個人識別符号, linking codes, unusual values). Masking for security ≠ 匿名加工情報 — "any masking" and "names gone" describe the same shortcut, and encryption protects data in transit/at rest; it does not delete identifiers or make the original unrestorable.

@@quiz
Under 仮名加工情報 rules, which action is FORBIDDEN?
* Contacting the individual by phone/DM/visit (Art. 41(8)) and re-identification (Art. 41(7)) and third-party provision (Art. 41(6))
- Internal analysis
- Publicizing the new purpose of use
- Deleting the data when no longer needed
? 仮名加工情報 forbids third-party provision, re-identification, and contacting the individual. Internal analysis (with publicized purpose) is exactly what it permits — so are publicizing the new purpose and deleting data no longer needed. The correct option lists all three prohibitions; an option naming only one of them understates the price of the internal freedom.

@@drill
List the obligations attached to handling 匿名加工情報.
= appropriate processing per rule-34 standards (delete identifiers, 個人識別符号, linking codes, unusual values)
= security control over the deleted information + processing method
= publish the items contained (Art. 43(3))
= on provision, publicize items/method and tell the recipient it is 匿名加工情報 (Art. 43(4))
= no re-identification (Art. 43(5)/45)
? Any four of these. The core: process properly, protect the key, publicize items, disclose on provision, never re-identify. Naming only the definition (irreversible, non-identifying) misses the *conditions* that make external provision lawful — a dataset can be non-identifying in practice and still not be provision-ready.

@@drill
State the trade-off of 仮名加工情報 (one freedom, three prohibitions).
= Freedom: change purpose of use for internal analysis by publicizing (no individual notice)
= Prohibition 1: no third-party provision (except 委託/共同利用/事業承継)
= Prohibition 2: no re-identification
= Prohibition 3: no contacting the individual
? Internal flexibility (purpose change) is bought with external silence (no provision, no re-ID, no contact). "外に出すなら匿名加工、社内だけなら仮名加工." A drill answer that lists only the freedom, or that treats consent as curing a provision, misses the point: the bans are absolute except the 委託/共同利用/事業承継 carve-outs, and consent does not reopen them.

@@flashcards
You process data so individuals cannot be identified and the original cannot be restored. What category results, and may it be sold without consent? :: 匿名加工情報 (anonymously processed information, Art. 2(6)): individuals cannot be identified AND the original cannot be restored. It is not 個人情報 and may be provided or sold without consent, with the conditions of Arts. 43-46.
You substitute codes so data is identifiable only when matched with other information. What category results, and what does it forbid externally? :: 仮名加工情報 (pseudonymously processed information, Art. 2(5)): identifiable only when matched with other information, and usually still 個人情報 to its creator. It unlocks internal purpose changes but FORBIDS third-party provision.
You want to move a processed dataset externally, but only pseudonymously. What one-line rule decides anonymous versus pseudonymous, and why? :: External movement requires 匿名加工情報; internal analysis and AI work can use 仮名加工情報. The rule is about identifiability on the outside: pseudonymous data can still be re-identified by the recipient, so it must not leave.
Raw personal data is locked to its original purpose, but pseudonymously processed data can be repurposed internally by publicizing a new purpose. What governs that change, and when was the split unverified? :: Raw 個人情報 is locked to its original purpose (Art. 17(2)); 仮名加工情報 can be repurposed for internal analysis by merely publicizing the new purpose (Art. 41) — no re-consent. The Art. 41(4)/(9) split was unverified at the 2026-12-21 check, so flag it.
The deleted descriptions, identifiers and processing method behind a processed dataset leak. What must be security-controlled, and why? :: The deleted descriptions, 個人識別符号 and processing method behind a processed dataset must be security-controlled (Art. 41(2)). If they leak, re-identification becomes possible — the dataset stops being processed information and becomes personal data again.
A handler of anonymously processed information wants to match it against other data to identify people. What prohibition applies, and for which categories? :: Handlers of 匿名加工情報 must not match it against other information to identify anyone, nor acquire the deleted data (Art. 43(5)/45); the same spirit applies to 仮名加工情報 (Art. 41(7)). Matching defeats the anonymisation itself.
You mask a field for security and call the result anonymously processed information. Why is masking alone not enough? :: Masking a field for security does not create 匿名加工情報: you must process deliberately, per the rule-34 standards, with the intent to anonymize. Anonymisation is a defined processing, not a redaction.
Pseudonymously processed information may still move under entrustment, succession or joint use. But never what, and why? :: It may move under 委託 (entrustment), 事業承継 (succession) or 共同利用 (joint use) — but never to a third party for its own use. Third-party provision would hand a re-identifiable dataset to a party outside your control.

@@exercise Route the data correctly
Write `routeData(intent)` — decide whether a data flow is allowed under the 仮名/匿名 rules. `intent` = `{ goal, data, purposeChange, hasConsent }` where `goal` is `"internal"` or `"external"`, `data` is `"raw"`, `"pseudonymized"`, or `"anonymized"`. Return `{ allowed, basis }`. Rules:
- **external:** `"anonymized"` → allowed (publicize + disclose). `"pseudonymized"` → **NOT allowed** (Art. 41(6)). `"raw"` → allowed only if `hasConsent` (Art. 27), else not allowed.
- **internal:** `"raw"` → allowed only if NOT `purposeChange` (Art. 17(2) blocks repurposing raw data). `"pseudonymized"` → allowed (purpose change OK, Art. 41 — paragraph split unverified; see Sources below). `"anonymized"` → allowed.
The verifier checks `routeData(...).allowed`.
@@starter
function routeData(intent) {
  throw new Error("TODO: implement routeData");
}
@@tests
check(routeData({ goal: "external", data: "anonymized" }).allowed, true, "anonymous: external provision OK");
check(routeData({ goal: "external", data: "pseudonymized" }).allowed, false, "pseudonymized: external provision FORBIDDEN");
check(routeData({ goal: "external", data: "raw", hasConsent: true }).allowed, true, "raw external WITH consent OK");
check(routeData({ goal: "external", data: "raw" }).allowed, false, "raw external WITHOUT consent blocked");
check(routeData({ goal: "internal", data: "raw", purposeChange: true }).allowed, false, "raw internal with purpose change blocked (Art. 17(2))");
check(routeData({ goal: "internal", data: "pseudonymized", purposeChange: true }).allowed, true, "pseudonymized internal with purpose change OK (Art. 41(9))");
check(routeData({ goal: "internal", data: "raw" }).allowed, true, "raw internal within original purpose OK");
check(routeData({ goal: "external", data: "anonymized" }).basis.includes("Art. 43(4)"), true, "anonymized external basis cites the Art. 43(4) publication/disclosure duty");
check(routeData({ goal: "external", data: "pseudonymized" }).basis.includes("Art. 41(6)"), true, "pseudonymized external basis cites the Art. 41(6) prohibition");
check(routeData({ goal: "internal", data: "pseudonymized", purposeChange: true }).basis.includes("Art. 41"), true, "pseudonymized internal basis cites Art. 41");
@@hint
Tier 1 - concept: the form decides the route — anonymized may move out, pseudonymized may only be repurposed inside, raw needs consent to leave and purpose discipline inside.
Tier 2 - approach: branch on `goal` first; external tests data form (raw needs `hasConsent`), internal tests purpose change only for raw.
Tier 3 - code: `if (intent.goal === "external") { if (intent.data === "anonymized") return { allowed: true, basis: "...(Art. 43(4))" }; if (intent.data === "pseudonymized") return { allowed: false, basis: "...(Art. 41(6))" }; ... }`
@@solution
function routeData(intent) {
  if (intent.goal === "external") {
    if (intent.data === "anonymized") return { allowed: true, basis: "匿名加工情報: provide with item publication + recipient disclosure (Art. 43(4))" };
    if (intent.data === "pseudonymized") return { allowed: false, basis: "仮名加工情報: third-party provision forbidden (Art. 41(6))" };
    return intent.hasConsent === true
      ? { allowed: true, basis: "raw with consent (Art. 27)" }
      : { allowed: false, basis: "raw needs consent (Art. 27) or must be anonymized" };
  }
  // internal
  if (intent.data === "raw") {
    return intent.purposeChange === true
      ? { allowed: false, basis: "raw: purpose change beyond original scope blocked (Art. 17(2)) — pseudonymize instead" }
      : { allowed: true, basis: "raw: OK internally within the specified purpose (Arts. 17/18)" };
  }
  if (intent.data === "pseudonymized") return { allowed: true, basis: "仮名加工情報: ideal for internal analysis, purpose change by publicizing (Art. 41(9))" };
  return { allowed: true, basis: "匿名加工情報: fine internally too" };
}

@@exercise Is this dataset actually 匿名加工情報 — and may it be provided?
`routeData` trusted the form label. Now grade the facts. Write `assessAnonymized(d)` where `d` is:

```javascript
{ intent: 'create-anonymized'|'security-mask'|'other',
  deletedIdentifiers, deletedIdCodes, deletedLinkingCodes, deletedUnusualValues,
  securityControlOverDeleted, itemsPublicized, provisionDisclosure,
  reidentificationAttempted, acquiredDeletedInfo, providing: boolean }
```

(booleans, missing → false.) Return `{ qualifies, canProvide, reasons }`:
- `qualifies` is true only when `intent === 'create-anonymized'` **and** all four deletions are true. Otherwise `qualifies` is false and `reasons` includes `'not processed as 匿名加工情報'`.
- `canProvide` is true only when `qualifies` **and** `securityControlOverDeleted` **and** `itemsPublicized` **and** (`!providing` **or** `provisionDisclosure`) **and** `!reidentificationAttempted` **and** `!acquiredDeletedInfo`. Each unmet condition adds one reason: `'deleted information not security-controlled'`, `'items not publicized'`, `'provision disclosure missing'`, `'re-identification attempted'`, or `'deleted information acquired'`.
- `reasons` is `[]` only when `canProvide` is true. Order: processing first, then security, publication, provision disclosure, re-identification, acquisition.
@@starter
function assessAnonymized(d) {
  throw new Error("TODO: implement assessAnonymized");
}
@@tests
const ready = { intent: "create-anonymized", deletedIdentifiers: true, deletedIdCodes: true, deletedLinkingCodes: true, deletedUnusualValues: true, securityControlOverDeleted: true, itemsPublicized: true, provisionDisclosure: true, reidentificationAttempted: false, acquiredDeletedInfo: false, providing: true };
check(JSON.stringify(assessAnonymized(ready)), JSON.stringify({ qualifies: true, canProvide: true, reasons: [] }), "all Art. 43 conditions met: may be provided");
check(JSON.stringify(assessAnonymized({ ...ready, intent: "security-mask" })), JSON.stringify({ qualifies: false, canProvide: false, reasons: ["not processed as 匿名加工情報"] }), "masking for security is not anonymisation, however complete the deletions");
check(JSON.stringify(assessAnonymized({ ...ready, deletedUnusualValues: false })), JSON.stringify({ qualifies: false, canProvide: false, reasons: ["not processed as 匿名加工情報"] }), "unusual values retained: not rule-34 processing");
check(JSON.stringify(assessAnonymized({ ...ready, securityControlOverDeleted: false })), JSON.stringify({ qualifies: true, canProvide: false, reasons: ["deleted information not security-controlled"] }), "qualifies as a form, but provision is unsafe without key security");
check(JSON.stringify(assessAnonymized({ ...ready, provisionDisclosure: false })), JSON.stringify({ qualifies: true, canProvide: false, reasons: ["provision disclosure missing"] }), "providing without telling the recipient it is 匿名加工情報 fails Art. 43(4)");
check(JSON.stringify(assessAnonymized({ ...ready, reidentificationAttempted: true })), JSON.stringify({ qualifies: true, canProvide: false, reasons: ["re-identification attempted"] }), "re-identification attempt bars provision");
check(JSON.stringify(assessAnonymized({ ...ready, providing: false, provisionDisclosure: false })), JSON.stringify({ qualifies: true, canProvide: true, reasons: [] }), "internal handling needs no Art. 43(4) provision disclosure");
@@hint
Tier 1 - concept: qualifying (rule-34 processing) and being provision-ready (security, publication, disclosure, no re-identification) are separate judgments.
Tier 2 - approach: test the intent plus four deletions first; then collect provision reasons in order, gating the disclosure reason on `providing`.
Tier 3 - code: `const qualifies = d.intent === "create-anonymized" && d.deletedIdentifiers && d.deletedIdCodes && d.deletedLinkingCodes && d.deletedUnusualValues;` then push reasons with `if (providing && !d.provisionDisclosure) reasons.push("provision disclosure missing");`.
@@solution
function assessAnonymized(d) {
  const reasons = [];
  const qualifies = d.intent === "create-anonymized" &&
    d.deletedIdentifiers === true && d.deletedIdCodes === true &&
    d.deletedLinkingCodes === true && d.deletedUnusualValues === true;
  if (!qualifies) reasons.push("not processed as 匿名加工情報");
  if (qualifies) {
    if (d.securityControlOverDeleted !== true) reasons.push("deleted information not security-controlled");
    if (d.itemsPublicized !== true) reasons.push("items not publicized");
    if (d.providing === true && d.provisionDisclosure !== true) reasons.push("provision disclosure missing");
    if (d.reidentificationAttempted === true) reasons.push("re-identification attempted");
    if (d.acquiredDeletedInfo === true) reasons.push("deleted information acquired");
  }
  return { qualifies, canProvide: reasons.length === 0, reasons };
}

@@text
## Try it, then japan5

Next: **japan5_japan_aware_cmp** puts the 5-row decision table (sensitive → matching → cross-border → external send → allow) into `decide()` — where the form judgments above become branches. Sandbox check (exploratory, not credited): in **🇯🇵 JP · Notice**, enable **Art. 31 matching**; expected: the marketing tag consent-gates while GA keeps firing under notice — form and trigger, not a blanket block.

@@text
## まとめ (Summary — 日本語)

- **匿名加工情報（第2条第6項・第43〜46条）**：特定個人を識別できず**復元もできない**よう加工した情報。**個人情報ではない** → **同意なしで第三者提供・販売可能**。ただし条件：適切な加工（規則34：記述等・個人識別符号・連結符号・特異な記述の削除）／削除情報等の安全管理／**項目の公表**／提供時の**匿名加工情報である旨の明示**／**識別行為の禁止**。
- **仮名加工情報（第2条第5項・第41〜42条）**：**他の情報と照合しない限り**識別できないよう加工。作成者にとっては原則**まだ個人情報**。
  - **得られる自由**：**利用目的の変更**が社内分析向けに可能（**公表のみ**でよく、個別通知不要・第17条第2項の制限が外れる。第41条の段落区分は2026-12-21時点で未検証）。漏えい報告・開示等への対応も除外。
  - **課される禁止**：**第三者提供禁止**（委託・共同利用・事業承継を除く）／**再識別禁止**／**本人への連絡禁止**。
- **覚える一言**：**「外に出すなら匿名加工、社内だけなら仮名加工」**。
- **注意**：単純なマスキングは匿名加工情報にならない（意図的に基準대로加工すること）。削除情報等（復元キー）の漏えいは再識別＝漏えい事故。仮名加工の**元データ**は同意があれば別途第三者提供可能。

Next: pull it all together — building a **Japan-aware CMP** that slots 第28条/第31条/外部送信規律 into the same `decide()` engine you built for the EU/US, without copying EU blocking defaults.

@@text
## Sources & check date

Checked **2026-12-21**. PPC English consolidated APPI (latest listed 2 March 2023, as of 1 April 2023) and PPC guidelines/Q&A are the authoritative sources for Arts. 2(5)–(6), 41–46 and PPC rule 34. The Art. 41(4) vs Art. 41(9) paragraph split and the leak-report / disclosure-stop exemptions were **unverified at paragraph level** in that re-check — confirm against the consolidated text before citing a paragraph in production. No 2026 amendment had been shown enacted or in force at the check date (triennial-review reform policy decided 9 January 2026 only).