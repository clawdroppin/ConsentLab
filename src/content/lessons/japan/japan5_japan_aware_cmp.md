@@lesson japan5_japan_aware_cmp Building a Japan-Aware CMP
@@concepts japan-cmp, notice-first, article-31, article-28, records, p-mark

@@objectives
- Build a Japan-aware decide(): notice-first for GA-style external sends, consent only for Article 31 matching, Article 28 cross-border, and 要配慮個人情報.
- Publish the notice, keep purpose discipline, and record the Japanese legal basis in every receipt.
- Run the pitfall checklist in PR review and verify behaviour in the sandbox's JP mode without copying EU blocking defaults.


@@text
## Prerequisites

- Required: **japan1–japan4** (classification, Art. 31 / 外部送信, Art. 28, processed-information forms) and **eng1** (the `decide()` shape this lesson branches).
- Optional: **audit1** (evidence discipline — the receipt/audit side of this lesson).
- Forward link: **Lab 14** grades `decideJP(flow)` returning `{ mode, basis }` on seven scenarios plus a domestic-matching trap.

## Why it matters

The JP branch is where global CMPs most often fail in both directions at once: EU-style prior blocking over-blocks storage Japan does not block, while a "notice everything" shortcut under-handles the three real consent triggers (sensitive data, Art. 31 matching, Art. 28 cross-border personal data). Order is the whole lesson: sensitive first, then matching, then cross-border, then notice, then allow. Reordering — or collapsing consent and notice into one boolean — is how a GA notice accidentally becomes an Art. 31 consent, or a US personal-data flow escapes Article 28 entirely.

## Worked example: five flows, five different modes

Run this trace. Note that the GA flow and the matching flow both "send data externally" — only one is consent.

```javascript
function decideJPWorked(f) {
  if (f.sensitive === true) return { mode: "consent", basis: "Art. 20" };
  if (f.recipientMatches === true) return { mode: "consent", basis: "Art. 31" };
  if (f.isPersonalData === true && f.toForeign === true && f.adequate !== true && f.equivalentSystem !== true) {
    return { mode: "consent", basis: "Art. 28" };
  }
  if (f.externalSend === true && f.essential !== true && f.firstPartySelfReturn !== true) {
    return { mode: "notice", basis: "外部送信規律" };
  }
  return { mode: "allow", basis: "essential / first-party" };
}
console.log("GA, no matching:", decideJPWorked({ externalSend: true }));
console.log("ad platform matching:", decideJPWorked({ externalSend: true, recipientMatches: true }));
console.log("session cookie:", decideJPWorked({ essential: true }));
```

The first exercise below is this table with the adequacy/equivalent-system and first-party-self-return facts made explicit — change a load-bearing fact and the mode must change with it.

@@text
Everything so far converges here. You have a `decide()` engine (from the Engineering track) that routes a visitor to a regime and returns whether each tracker may run. For EU traffic it blocks non-essential tags pending opt-in; for US traffic it runs them and honors GPC/opt-out. **Japan is a third branch — and it is NOT the EU branch.** The single most expensive mistake a global team makes is wiring `regime === 'JP'` to the same prior-blocking logic as `regime === 'EU'`. Japan over-blocks storage (unnecessary UX + wrong legal framing) and *under*-handles the two things that actually require consent (Article 31 matching, Article 28 cross-border) and the thing that actually requires publication (外部送信規律). This lesson gives you the correct Japan branch.

@@text
## The Japan decision table (your whole track in one view)

For each tracker/data flow on a Japanese user's session, ask, in order:

| # | Question | If YES |
|---|---|---|
| 1 | Is it **要配慮個人情報** (sensitive)? | **Consent** to acquire (Art. 20). Never opt-out. |
| 2 | Will the recipient **match it** to their personal data (个人関連情報 → 個人データ)? | **Consent** — recipient obtains, you **confirm + record** (Art. 31/30). |
| 3 | Is it **個人データ** going **foreign**, without adequacy/基準適合体制? | **Consent + pre-disclosure** (country, system, recipient measures) (Art. 28). |
| 4 | Is it **非必須** data sent **externally** (and not a first-party-self-return)? | **外部送信規律** → publish notice (content/recipient/purpose) — or consent/opt-out. **Do not block by default.** Purpose limits (Arts. 17–18) and records still apply. |
| 5 | Otherwise (**essential**, first-party, server-side)? | **Allow** — subject to purpose discipline, records, and the 外部送信 check where an external send occurs. "Allow" never waives Arts. 17–18, 25, or 29. |

Notice the shape: **consent is the exception, notice is the rule, blocking is almost never the answer.** That inverts the EU engine. Your `decide()` for JP should return a *mode* (`allow` / `notice` / `consent`), not a boolean block.

@@text
## Consent UX in Japan — different norms, same honesty rules

- **Language & clarity:** 外部送信規律 notices must be in **Japanese**, in **plain language** (専門用語を避け、平易に), displayed so users can actually read them without zooming. A machine-translated, jargon-stuffed policy does not satisfy the rule.
- **A banner is lawful but not required for storage.** Because Japan has no ePrivacy-style consent mandate, you may run GA/analytics with a well-crafted **cookie/外部送信 policy** instead of a blocking banner. Many Japanese sites do exactly this.
- **But a real consent flow IS required** when Article 31 (matching), Article 28 (cross-border personal data), or sensitive data is in play — and that flow must show the Article 28(2) disclosures *before* the accept button.
- **Opt-out culture:** for *data provision* (第三者提供), Japan uniquely allows the **オプトアウト届出** route (publicize + file with the PPC) instead of per-user consent. It is common for data-sharing businesses — but **never** for 要配慮個人情報, and **never** as a shortcut for Article 31 matching consent (which the recipient must actually obtain).
- **No dark patterns, either.** Japanese regulators and the PPC expect honest, symmetric choices; dismissal-as-consent and pre-ticked boxes are as bad in Japan as in the EU. And 利用目的 must be specific — "for better service" is not a purpose.

@@text
## The audit side: purpose discipline + records

Consent is half of APPI compliance; **records and purpose discipline** are the other half, and they are where audits actually find violations:

- **利用目的 (Art. 17):** specified *and* publicized *before* collection. Every downstream use must map to a declared purpose.
- **利用規制 (Art. 18):** no use beyond the necessary scope; no unfair acquisition; no measures contrary to the purpose.
- **第三者提供記録 (Art. 29):** date, recipient name/address, items, method. The commonly cited retention figure (generally 3 years) was **unverified at paragraph level** in the 2026-12-21 re-check — confirm against the PPC consolidated text.
- **个人関連情報確認記録 (Art. 30 / guideline J.8.8.4):** when you provide related info that the recipient will match, record that you confirmed their consent (and the Article 28 disclosures, if foreign).
- **委托先监督 (Art. 25):** processors are supervised and contractually barred from repurposing/matching.

Your Japan-aware CMP should emit a **consent receipt** that names the *Japanese legal basis* (Art. 27 consent / Art. 28 consent+disclosure / Art. 31 confirmation / 外部送信 notice / strictly necessary), versioned and logged — the same receipt shape as the EU/US engines, different basis vocabulary.

@@text
## Enforcement & trust

The **個人情報保護委員会 (PPC)** enforces via **勧告 (recommendation) → 命令 (order) → penalties for violating an order**; the 2020 amendment strengthened this. For SMEs, **P-MARK (個人情報保護マーク)** is a voluntary certification signaling proper handling — not legally required, but a trust signal Japanese B2B customers recognize. Neither changes your engineering, but both shape what an audit or a customer's vendor review will ask for: your purpose list, your records, your vendor/processor contracts, and your receipt logs.

@@text
## The pitfall checklist (copy this into your PR review)

1. ✗ Wiring JP to EU prior-blocking "just in case." → Over-blocks; wrong basis.
2. ✗ Treating every cookie as 個人情報. → It's 個人関連情報 unless easily collatable; that changes which articles apply.
3. ✗ Forgetting the **Article 31 confirmation** when an ad platform matches your cookie data. → This is the #1 real violation in Japan adtech.
4. ✗ Running a US cloud/analytics flow without the **Article 28** consent+disclosure (or documenting adequacy/基準適合体制).
5. ✗ Using **opt-out** for 要配慮個人情報 or as a matching shortcut. → Forbidden.
6. ✗ A vague 利用目的 ("service improvement"). → Not specific; Art. 17/18 exposure.
7. ✗ English-only or jargon-only notices. → 外部送信規律 requires Japanese, plain language.
8. ✓ Publishing a clear 外部送信/cookie policy as the *baseline*, and reserving a real consent flow for Art. 31/28/sensitive triggers. ← the goal.

@@quiz
A global CMP routes a Japanese visitor's GA (analytics cookie, no member-data matching, sent to Google's US servers). The correct Japan branch is…
* Notice/publication under 外部送信規律 — run it, publish the notice; do NOT block (GA cookies are 個人関連情報, not personal data, so Art. 28 consent is not triggered)
- Block pending EU-style opt-in
- Full Article 28 consent + disclosure, because Google is in the US
- Refuse to run analytics entirely
? GA cookies are 個人関連情報 (not 個人データ), so Article 28 (which governs *personal data* transfers) is not triggered by the cookie itself. 外部送信規律 applies → notice is the baseline. "Block pending EU-style opt-in" imports the wrong regime; "full Article 28 consent + disclosure, because Google is in the US" confuses geography with the personal-data trigger; and refusing analytics entirely is over-compliance. (If you later match GA data to members, or transfer personal data to Google, Art. 31/28 would engage.)

@@quiz
Your Japan-aware `decide()` should return which shape for Japanese traffic?
* A mode — 'allow' | 'notice' | 'consent' — because Japan is notice-first and consent is the exception
- A boolean block/not-block, same as the EU branch
- A TCF vendor/purpose matrix
- A GPP section list
? Japan's posture inverts the EU: most trackers need *notice*, only Art. 31/28/sensitive triggers need *consent*, and blocking is rare. A mode (allow/notice/consent) captures that; a boolean does not. A TCF vendor/purpose matrix and a GPP section list are EU/US adtech encodings — neither encodes the Japanese trigger order.

@@quiz
Which is a REAL consent trigger in Japan (not satisfiable by notice/publication alone)?
* Providing cookie-derived related info to an ad platform that will match it to its own customer data (Art. 31)
- Running a first-party session cookie
- Publishing a cookie policy for GA
- Storing a strictly-necessary cart cookie
? Article 31 matching requires the recipient to obtain consent (and you to confirm it) — publication does not substitute. First-party/essential/GA-notice are all notice-or-exempt, not consent triggers; and Article 28 would be the trigger for *personal data* going foreign, which these flows are not.

@@quiz
A Japanese site's privacy policy says data is used "to improve our services." An auditor flags this. Why?
* 利用目的 must be SPECIFIC and publicized before collection (Art. 17); "improve services" is too vague, and use beyond a declared purpose violates Art. 18
- Policies must be in English
- It should mention cookies only
- It violates 外部送信規律
? Article 17 requires a specific, publicized purpose. Vague purposes ("service improvement") don't satisfy it, and repurposing data beyond any declared purpose is an Article 18 violation regardless of consent. The language distractor confuses notice language with purpose specificity; "mention cookies only" is a narrower version of the same vagueness; and 外部送信規律 governs external-send *publication*, not the purpose declaration itself.

@@drill
List the five questions (in order) your Japan `decide()` branch asks per tracker.
= Is it 要配慮個人情報 (sensitive)? -> consent (Art. 20)
= Will the recipient match it (Art. 31)? -> consent + confirm + record
= Is it 個人データ going foreign without adequacy/基準適合体制 (Art. 28)? -> consent + disclosure
= Is it non-essential data sent externally (外部送信規律)? -> notice (or consent/opt-out)
= Otherwise (essential/first-party/server-side)? -> allow
? The ordered gate: sensitive → matching → cross-border → external-transmission notice → allow. Consent is the exception; notice is the rule. Reordering (e.g. notice before matching) lets an Art. 31 flow slip through as a publication; collapsing the first three into one "consent" answer loses which article and which disclosure each trigger needs.

@@drill
Name three records/logs a Japan-compliant CMP must keep.
= 第三者提供記録 (Art. 29: date, recipient, items, method)
= 個人関連情報確認記録 (Art. 30 / J.8.8.4: confirmed recipient consent for matching)
= consent receipts naming the Japanese legal basis, versioned
? Records are half of APPI compliance: provision records (Art. 29), related-info confirmation records (Art. 30), and versioned receipts naming the basis (Art. 27/28/31/外部送信/essential). A log that records only *that* a decision happened, without the Japanese basis, cannot be audited against the trigger that produced it — the same failure as a finding without an artifact.

@@flashcards
Your EU engine blocks most trackers until consent, and you copy it to Japan. Why must the baseline invert, and what does publication make the default? :: 外部送信規律 makes PUBLICATION the baseline for external transmission; consent and opt-out are alternatives. Invert the EU engine: most Japanese trackers need notice, not blocking — blocking by default would over-restrict lawful Japanese practice.
Your decide() returns a boolean, so Japan has no middle state between allow and consent. What mode shape does Japan need, and when is each mode used? :: Return a MODE — 'allow' | 'notice' | 'consent' — not a boolean. Consent is the exception (Art. 31/28/sensitive data); notice is the rule; blocking is rare. A boolean cannot express notice-first.
A platform will match cookie-derived related information to its personal data, and you publish a notice instead. Why is that Japan adtech violation #1, and what is the real trigger? :: Matching cookie-derived related information to personal data requires the RECIPIENT's consent plus your confirmation and records. Publication never substitutes. This is Japan adtech violation #1 because it is the most common way a notice-first engine breaks Art. 31.
Personal data goes to a foreign party with no adequacy or equivalent system. What consent and pre-disclosure order must the flow follow? :: Consent SPECIFIC to foreign provision plus PRE-disclosure (country, system, recipient measures). Disclosure-before-accept, or the consent is defective — the order is the requirement, not just the content.
Your external-transmission notice is machine-translated jargon naming only the data sent. What must a plain-Japanese notice state to comply? :: In Japanese, plain language: (1) data content, (2) recipient name, (3) purpose of use. Machine-translated jargon, or a notice naming only the data sent, fails — all three elements must be present and readable.
You file with the PPC and publicize items to provide data without per-user consent. What route is that, and what can it never cover? :: The data-provision route (publicize + file with the PPC) instead of per-user consent — common in Japan, but NEVER for 要配慮個人情報 and never a matching shortcut. It replaces consent for provision, not for matching or sensitive data.
Your policy says data is used 'to improve services'. Why does that fail, and when does use beyond a declared purpose violate the law? :: The purpose must be SPECIFIC and publicized before collection (Art. 17); vague 'service improvement' fails, and use beyond the declared purpose violates Art. 18 — regardless of consent. Consent does not cure a purpose that was never properly declared.
Who enforces APPI, how do penalties escalate, and what voluntary SME certification and audit artifacts should you expect? :: The PPC enforces, escalating 勧告 (recommendation) to 命令 (order) to penalties, strengthened in 2020. P-MARK is a voluntary SME trust certification. Audits ask for purpose lists, records, processor contracts and receipts — keep them ready.

@@exercise Build the Japan decide() branch
Write `decideJP(flow)` returning `{ mode, basis }` where `mode` is `'consent' | 'notice' | 'allow'`. `flow` is `{ sensitive, recipientMatches, isPersonalData, toForeign, adequate, equivalentSystem, essential, firstPartySelfReturn, externalSend }` (booleans, missing → false). Apply the decision table **in order**:

1. `sensitive === true` → `{ mode: 'consent', basis: 'Art. 20' }`.
2. `recipientMatches === true` → `{ mode: 'consent', basis: 'Art. 31' }`.
3. `isPersonalData === true && toForeign === true && adequate !== true && equivalentSystem !== true` → `{ mode: 'consent', basis: 'Art. 28' }`.
4. `externalSend === true && essential !== true && firstPartySelfReturn !== true` → `{ mode: 'notice', basis: '外部送信規律' }`.
5. Otherwise → `{ mode: 'allow', basis: 'essential / first-party / server-side' }`.
@@starter
function decideJP(flow) {
  throw new Error("TODO: implement decideJP");
}
@@tests
check(JSON.stringify(decideJP({ sensitive: true })), JSON.stringify({ mode: "consent", basis: "Art. 20" }), "sensitive data: consent first, before any other trigger");
check(JSON.stringify(decideJP({ recipientMatches: true, externalSend: true })), JSON.stringify({ mode: "consent", basis: "Art. 31" }), "matching is consent even though the send is also external");
check(JSON.stringify(decideJP({ isPersonalData: true, toForeign: true, externalSend: true })), JSON.stringify({ mode: "consent", basis: "Art. 28" }), "personal data to a foreign party without adequacy/equivalent system: Article 28 consent");
check(JSON.stringify(decideJP({ isPersonalData: true, toForeign: true, adequate: true, externalSend: true })), JSON.stringify({ mode: "notice", basis: "外部送信規律" }), "adequate destination removes Article 28, but the external send still needs notice");
check(JSON.stringify(decideJP({ isPersonalData: true, toForeign: true, equivalentSystem: true })), JSON.stringify({ mode: "allow", basis: "essential / first-party / server-side" }), "confirmed equivalent system, no external send: allow");
check(JSON.stringify(decideJP({ externalSend: true })), JSON.stringify({ mode: "notice", basis: "外部送信規律" }), "plain GA-style external send: notice, not consent and not blocking");
check(JSON.stringify(decideJP({ externalSend: true, firstPartySelfReturn: true })), JSON.stringify({ mode: "allow", basis: "essential / first-party / server-side" }), "first-party self-return is exempt from the notice row");
check(JSON.stringify(decideJP({ externalSend: true, essential: true })), JSON.stringify({ mode: "allow", basis: "essential / first-party / server-side" }), "essential send: allow");
check(JSON.stringify(decideJP({})), JSON.stringify({ mode: "allow", basis: "essential / first-party / server-side" }), "no facts: fall through to allow");
@@hint
Tier 1 - concept: the table is ordered — consent triggers (sensitive, matching, cross-border) outrank notice, and notice outranks allow.
Tier 2 - approach: test the three consent rows in order with early returns, then the notice row, then the allow fall-through.
Tier 3 - code: `if (flow.sensitive === true) return { mode: "consent", basis: "Art. 20" };` and `if (flow.isPersonalData === true && flow.toForeign === true && flow.adequate !== true && flow.equivalentSystem !== true) return { mode: "consent", basis: "Art. 28" };`.
@@solution
function decideJP(flow) {
  if (flow.sensitive === true) return { mode: "consent", basis: "Art. 20" };
  if (flow.recipientMatches === true) return { mode: "consent", basis: "Art. 31" };
  if (flow.isPersonalData === true && flow.toForeign === true && flow.adequate !== true && flow.equivalentSystem !== true) {
    return { mode: "consent", basis: "Art. 28" };
  }
  if (flow.externalSend === true && flow.essential !== true && flow.firstPartySelfReturn !== true) {
    return { mode: "notice", basis: "外部送信規律" };
  }
  return { mode: "allow", basis: "essential / first-party / server-side" };
}

@@exercise The Japan compliance logger
Write `jpAudit(flow)` — the compliance logger your Japan-aware CMP runs on each data flow. `flow` = `{ purposeSpecified, useWithinPurpose, providesToThirdParty, hasBasis, recordKept, sensitiveWithOptOut }` (booleans, missing → false). Return an **array of violation strings** (empty `[]` = compliant). Add a violation when:
- `purposeSpecified` is false → `"利用目的未特定 (Art. 17)"`
- `useWithinPurpose` is false → `"目的外利用 (Art. 18)"`
- `providesToThirdParty` && !`hasBasis` → `"第三者提供に根拠なし (Art. 27)"`
- `providesToThirdParty` && !`recordKept` → `"提供記録なし (Art. 29)"`
- `sensitiveWithOptOut` is true → `"要配慮情報のオプトアウト提供 (Art. 20/27(2))"`
@@starter
function jpAudit(flow) {
  throw new Error("TODO: implement jpAudit");
}
@@tests
check(jpAudit({ purposeSpecified: true, useWithinPurpose: true }), [], "clean flow -> no violations");
check(jpAudit({ purposeSpecified: false, useWithinPurpose: true }), ["利用目的未特定 (Art. 17)"], "missing purpose");
check(jpAudit({ purposeSpecified: true, useWithinPurpose: false }), ["目的外利用 (Art. 18)"], "use beyond purpose");
check(jpAudit({ purposeSpecified: true, useWithinPurpose: true, providesToThirdParty: true, recordKept: true }), ["第三者提供に根拠なし (Art. 27)"], "provision without basis");
check(jpAudit({ purposeSpecified: true, useWithinPurpose: true, providesToThirdParty: true, hasBasis: true }), ["提供記録なし (Art. 29)"], "provision without record");
check(jpAudit({ purposeSpecified: true, useWithinPurpose: true, sensitiveWithOptOut: true }), ["要配慮情報のオプトアウト提供 (Art. 20/27(2))"], "sensitive via opt-out");
check(jpAudit({ purposeSpecified: true, useWithinPurpose: true, providesToThirdParty: true, hasBasis: true, recordKept: true }), [], "fully compliant provision");
@@hint
Tier 1 - concept: a flow can violate several rules at once, and the two provision rules need a provision to exist before they can fail.
Tier 2 - approach: use independent `if` checks (not else-if) in the stated order, gating the Art. 27 and Art. 29 checks on `providesToThirdParty === true`.
Tier 3 - code: `if (flow.purposeSpecified !== true) v.push("利用目的未特定 (Art. 17)");` and `if (flow.providesToThirdParty === true && flow.recordKept !== true) v.push("提供記録なし (Art. 29)");`.
@@solution
function jpAudit(flow) {
  const v = [];
  if (flow.purposeSpecified !== true) v.push("利用目的未特定 (Art. 17)");
  if (flow.useWithinPurpose !== true) v.push("目的外利用 (Art. 18)");
  if (flow.providesToThirdParty === true && flow.hasBasis !== true) v.push("第三者提供に根拠なし (Art. 27)");
  if (flow.providesToThirdParty === true && flow.recordKept !== true) v.push("提供記録なし (Art. 29)");
  if (flow.sensitiveWithOptOut === true) v.push("要配慮情報のオプトアウト提供 (Art. 20/27(2))");
  return v;
}

@@text
## まとめ (Summary — 日本語)

- **Japan は「第三の分岐」であり、EUの分岐の書き写しではない。** 日本は**「公表が基本・同意は例外・ブロックはほぼ不要」**。`decide()` は boolean ではなく **mode（allow / notice / consent）** を返すべき。
- **判断の順序**：①要配慮個人情報 → 同意（第20条）②提供先が突合するか（**第31条**）→ 同意＋確認＋記録 ③個人データが同等水準/基準適合体制なしで外国へ（**第28条**）→ 同意＋事前情報提供 ④非必須の外部送信（**外部送信規律**）→ 公表（日本語・平易・内容/送信先/目的）⑤それ以外（必須/第一パーティ/サーバーサイド）→ 実行。
- **最大の誤りは2つ**：(a) JP を EU の事前ブロックに繋ぐこと（過剰ブロック＋根拠の誤り）、(b) **第31条の突合確認**を忘れること（ 日本の AdTech 違反の筆頭）。
- **同意UX**：日本語・平易で、ダークパターンは禁止。利用目的は**特定**して公表（「サービス向上」は不可）。データ提供はオプトアウト届出も可だが、要配慮個人情報・突合には使えない。
- **記録が半面**：第三者提供記録（第29条；保存期間の通説「原則3年」は2026-12-21時点で未検証）、個人関連情報確認記録（第30条/J.8.8.4）、利用目的の特定・公表（第17条）、委託先の監督（第25条）。receipt には**日本の法的根拠**を記録する。
- **監督**：個情委の勧告→命令→罰則（2020年改正で強化）。中小企業はP-MARK（任意認証）で信頼を示す。

**Congratulations — you now hold the full Japan map.** 第28条・第31条・外部送信規律・匿名/仮名加工情報・利用目的・記録。Lab 14 turns this map into working code.

> **Try it live:** switch the sandbox (right pane) to **🇯🇵 JP · Notice**. Watch GA/Hotjar/Meta *fire by default* — and the Audit Log flag 外部送信規律 violations until you publish the notice. Then flip **Art. 31 matching** on and watch only the marketing tag get consent-gated. Same map, running as behavior.

@@text
## Sources & check date

Checked **2026-12-21**. PPC homepage (ppc.go.jp/en): triennial-review reform policy decided 9 January 2026; latest consolidated APPI text listed was 2 March 2023 (as of 1 April 2023) — no 2026 amendment promulgation or entry into force was shown, so this lesson teaches the 2020-rewrite core. 外部送信規律: Telecommunications Business Act Art. 27-12, in force June 2023, enforced by the MIC (総務省). Paragraph-level citations (Arts. 27(5), 29, 30, 31) were **unverified** in that re-check and should be confirmed against the PPC English consolidated text and the e-Gov law library. The sandbox "JP · Notice" behaviour is a teaching model of the table above, not a legal determination for a specific service.
