@@lesson japan1_appi_basics APPI: Japan's Privacy Foundation
@@concepts appi, ppc, kokujin-joho, third-party-provision, purpose-of-use, sensitive-data

@@objectives
- Distinguish 個人情報, 個人関連情報, and 要配慮個人情報, and place cookies correctly under the APPI.
- Apply Article 27 third-party provision and the 委託 (entrustment) limits: purpose, supervision, and the bar on the processor's own use survive.
- Apply purpose-of-use duties (Articles 17–18) and the Article 29 provision record.


@@text
## Prerequisites

- Required: **law2** (controller/processor and purpose limitation — the concepts APPI re-frames) and **web1** (what a cookie ID actually is on a device).
- Optional: **eng2** (consent receipts — the record-keeping idea Art. 29 generalises).
- Forward link: **japan2** applies this foundation to cookies, Article 31, and the 外部送信規律.

## Why it matters

An engineer who imports the EU reflex — "cookie ID = personal data, block it until opt-in" — over-blocks storage Japan does not regulate that way and misses the duties that *do* bite: purpose discipline, supervision of 委託 processors, and Article 27 provision consent. The classification that decides which rules apply is holder-relative: the same string is 個人情報 in the hands of whoever can match it to a member table, and 個人関連情報 in a stranger's hands. Get that judgment wrong and every downstream gate (Art. 31, Art. 28) is wrong with it.

## Worked example: the same string, two holders

Run this trace. Nothing about the *string* changes between the two cases — only who holds it and what they can match it against.

```javascript
const cookieId = "sess_9f27c1";
function classify(holding) {
  // Order matters: a direct identifier decides first, then collatability.
  if (holding.containsName || holding.containsIdCode) return "個人情報 (Art. 2(1))";
  if (holding.holderCanMatch) return "個人情報 — easily collatable (容易照合性)";
  return "個人関連情報 (Art. 2(7))";
}
console.log("member table joined:", classify({ containsName: false, containsIdCode: false, holderCanMatch: true }));
console.log("stranger's log only:", classify({ containsName: false, containsIdCode: false, holderCanMatch: false }));
console.log("with My Number:", classify({ containsName: false, containsIdCode: true, holderCanMatch: false }));
```

The first exercise below (the Article 27 gate) changes the load-bearing fact to a sensitive-data provision; the second exercise generalises this classification trace to facts you must judge, not flags you are handed.

@@text
If you work on consent for a service that touches Japanese users, Japan's rules will feel *familiar but inverted* from the EU set you learned earlier. The foundation is the **個人情報保護法** (Act on the Protection of Personal Information — **APPI**, 平成15年法律第57号), enforced by the **個人情報保護委員会** (Personal Information Protection Commission — **PPC**). The law was overhauled in 2020 (令和2年改正, in force April 2022). No 2026 amendment had been shown enacted or in force at the time this lesson was last checked: the Personal Information Protection Commission (PPC) decided a reform policy under the triennial review on 9 January 2026, and a policy decision is not an enacted amendment. Treat the text as the 2020 rewrite (in force April 2022) until an enacted 2026 text is verified at the PPC. It protects information about *living individuals* handled by a **個人情報取扱事業者** (a business operator handling personal information).

The single most important idea — the one that surprises engineers coming from GDPR — is this: **APPI is built around *use* and *provision*, not around *storage*.** The EU's ePrivacy asks "may this cookie be *set/accessed*?" (prior consent). Japan asks "is this *use* within the declared purpose, and was this *provision* to a third party consented to?" Cookies themselves are barely regulated as such. Keep that sentence in mind; the rest of this track hangs on it.

@@text
## What counts as 個人情報 (personal information)?

Article 2(1) defines **個人情報** as information about a living individual that:

1. can identify a specific individual by a name, description, etc. contained in the information, **or**
2. contains a **個人識別符号** (individual identification code) — a code *specified by cabinet order* that can identify an individual: face data, DNA, fingerprints, My Number (マイナンバー), driver's-license numbers, etc.

There is a third door in: information that **cannot identify by itself but can be 容易に照合 (easily collated)** with other information to identify someone. This is the **容易照合性** test, and it is *relative to the holder*: the same string of characters can be 個人情報 in your hands (where you can match it to your member table) and 個人関連情報 in a stranger's hands (where they cannot). Classification is never absolute — it depends on *who is holding it and what they can match it against*.

@@text
## Where do cookies fit? (The big misconception)

Here is the fact that trips up almost every engineer: **a cookie is NOT automatically 個人情報, and cookies were deliberately NOT made 個人識別符号.** During the 2020 rewrite, making cookie IDs 個人識別符号 was on the table — and rejected, because cookies are too generic a technology.

So a cookie ID, on its own, is usually **個人関連情報** ("related information" — information about an individual that is *neither* 個人情報 *nor* 匿名/仮名加工情報; Article 2(7)). It only becomes 個人情報 when it is **easily collatable** with other data you hold (e.g. it sits next to your member ID). And the moment a third party is about to *match* your cookie data against *their* personal data, a special rule kicks in — **Article 31**. We cover cookies in depth in the next lesson; for now, remember: *cookie ≠ personal data by default in Japan.*

@@text
## 利用目的 (purpose of use) and 利用規制 (use limits)

Before you collect, you must **特定** (specify) and **公表** (publicize) the **利用目的** — the purpose of use (Article 17). Then Article 18 limits you:

- You may not use personal information **beyond the scope necessary** to achieve the specified purpose.
- You may not obtain it by **fraud or other unfair means**.
- You may not take measures **contrary to the purpose** (e.g. security measures that defeat the purpose).
- You may not use it in ways that **promote unlawful or improper acts** (Article 19).

In practice this is Japan's version of GDPR purpose limitation — but enforced through *purpose discipline*, not through a cookie banner. If your declared purpose is "order fulfillment" and you quietly repurpose purchase data for ad profiling, that is an Article 18 violation *even if you never shared anything*.

@@text
## 要配慮個人情報 (special care-required information)

Japan's "sensitive data" category is **要配慮個人情報** (Article 20): race, creed, social status, medical history, criminal record, victims of criminal acts, and **limited-site/limited-acquisition** data. **Acquiring** it requires the data subject's **consent** (narrow exceptions: statutory, public-health, protection of life/property where consent is difficult, etc.). This is stricter than GDPR's "special categories" in one respect: the *act of acquisition itself* needs consent, not just the processing.

@@text
## 第三者提供 (third-party provision) — Article 27

The core restriction: you may **not** provide **個人データ** (personal data — personal information organized for use, e.g. in a database) to a **第三者** (third party) **without prior consent** (Article 27(1)). The exceptions that matter to a consent engineer:

- **委託 (outsourcing/entrustment)** — providing data to a processor *within the scope necessary* for your purpose is **not** "third-party provision" (Article 27(5)(i) — paragraph number unverified at paragraph level in the 2026-12-21 re-check; confirm against the PPC consolidated text). Purpose limits (Articles 17–18), supervision (Article 25), and the bar on the processor using or matching the data for its own purposes **survive** the entrustment — "not third-party provision" does not mean unregulated.
- **共同利用 (joint use)** — sharing within a defined group for a shared purpose, if you publicize the items/participants/purpose/responsible person in advance.
- **事業承継 (business succession)** — M&A transfer.
- **オプトアウト (opt-out) route** — Article 27(2): you *may* provide without consent if you (a) notify/make available the prescribed items and (b) **届出 (file)** with the PPC, and honor stop requests. This is *not* available for 要配慮個人情報 or data obtained by fraud or previously received via opt-out.
- Statutory obligations, protection of life/body/property, public health, cooperation with government — all consent-free.

Every provision to a third party must be **recorded** (Article 29: date, recipient name/address, items, method). The commonly cited retention figure — generally **3 years** (or 1 year after the last provision, if a contract changed the retention period) — was **unverified at paragraph level** in the 2026-12-21 re-check; confirm the Article 29 paragraph and retention rule against the PPC consolidated text before relying on the figure.

@@quiz
Under the APPI, a cookie ID stored on a user's device is by default…
* 個人関連情報 (related information) — not personal information on its own
- 個人情報 (personal information)
- 個人識別符号 (an individual identification code)
- 匿名加工情報 (anonymously processed information)
? Cookies were deliberately NOT designated 個人識別符号 in the 2020 rewrite, so a bare cookie ID is 個人関連情報 — neither 個人情報 nor processed information. Calling it 個人情報 by default imports the EU reflex; calling it 匿名加工情報 confuses a raw identifier with a processed dataset; and 個人識別符号 is the cabinet-order list (face data, My Number, …) that cookies were kept out of.

@@quiz
Which statement about 容易照合性 (ease of collation) is correct?
* Whether data is 個人情報 depends on the holder's ability to match it with other information — it is relative, not absolute
- Data is personal information for everyone or no one, regardless of the holder
- Only data containing a name is ever personal information
- Collation only matters for 要配慮個人情報
? The same string can be 個人情報 in your hands (you can match it to your member table) and 個人関連情報 in a stranger's hands — so classification is holder-relative, not a property of the string. The "name only" and "sensitive only" distractors each mistake one sufficient route (name/description, 個人識別符号) for the whole definition and ignore the third, collatability door.

@@quiz
Providing personal data to a cloud processor (委託) *within the scope necessary for your purpose* is…
* Not "third-party provision" — but you must supervise the processor (Art. 25) and it may not use the data for its own purposes
- Third-party provision requiring prior consent
- Allowed without any obligations
- Only allowed if you also file an opt-out notification
? 委託 (Article 27(5)(i)) falls outside the third-party-provision restriction, but supervision (Art. 25) applies and the processor cannot repurpose or match the data. "Third-party provision requiring prior consent" applies the domestic rule without its entrustment carve-out; "allowed without any obligations" drops the supervision and no-repurpose duties that survive the carve-out; and the opt-out filing route is a different, consent-free route for genuine third-party provision, not a 委託 condition.

@@quiz
Which is TRUE about 要配慮個人情報 (special care-required information)?
* Acquiring it requires the data subject's consent, and the opt-out provision route may NOT be used for it
- It can always be provided via the opt-out filing route
- It needs no consent if the purpose is publicized
- It is the same as 個人識別符号
? Acquisition of 要配慮個人情報 (race, creed, medical history, etc.) requires consent (Art. 20), and Article 27(2)'s opt-out route explicitly excludes it. "Publicize the purpose and proceed" confuses the Article 17 purpose duty with the Article 20 acquisition consent; equating it with 個人識別符号 confuses a sensitive-data category with the identifier-code list.

@@drill
Name the two ways information qualifies as 個人情報 under Article 2(1) (besides the "easily collatable" door).
= contains a name or description that identifies a specific individual
= contains a 個人識別符号 (individual identification code)
? Article 2(1)(i) identifies individuals by name/description; 2(1)(ii) covers 個人識別符号 (face, DNA, fingerprint, My Number, driver's license — specified by cabinet order). The third route — easily collatable information — is the one the prompt sets aside; omitting it in practice is how cookie IDs get misclassified as never-personal.

@@drill
List three obligations that apply when you provide personal data to a third party.
= obtain prior consent (unless an exception applies)
= keep a record (date, recipient, items, method) per Art. 29
= supervise the processor if it is a 委託 (Art. 25)
? Consent (Art. 27), record-keeping (Art. 29), and processor supervision (Art. 25) are the three pillars. A list that substitutes a privacy-policy update for the Art. 29 record, or a DPA for supervision, names documents instead of duties. For 委託 the "consent" is replaced by supervision + a no-repurpose rule — the record duty survives either way.

@@flashcards
A Japanese site holds a cookie ID plus a customer database it can match the ID against — is the cookie ID 個人情報? :: Yes, for that holder: info that is easily collatable (容易照合) with other data you hold to identify a person counts as 個人情報 (Art. 2(1)), even if it is only 個人関連情報 for a holder who cannot match it.
A vendor proposes using a My Number or fingerprint as a user key — which category, and why does it matter? :: 個人識別符号: cabinet-order codes that identify an individual (face, DNA, fingerprint, My Number, driver's license). Cookies were deliberately NOT included in the 2020 rewrite.
A GA cookie ID is sent to a third party and cannot be matched to any person you hold data for — how do you classify it? :: 個人関連情報 (related information, Art. 2(7)): neither 個人情報 nor anonymized/pseudonymized data. It is lightly regulated on its own; Art. 31 governs when a recipient will match it.
The same dataset is 個人情報 for your team but 個人関連情報 for a stranger — what test explains that? :: 容易照合性 (ease of collation) is holder-relative: classification depends on whether the holder can easily combine the data with other data to identify a person.
You start collecting emails for marketing without ever stating or publishing the purpose — which duty did you breach? :: 利用目的 (Art. 17): you must specify (特定) and publicize (公表) the purpose before collecting; use beyond the necessary scope violates Art. 18.
A health app wants to acquire medical history via an opt-out route — why is that doubly wrong? :: 要配慮個人情報: ACQUISITION requires consent (Art. 20), stricter than GDPR's processing focus, and the opt-out route (Art. 27(2)) may never be used for it. Neither a notice nor opt-out cures acquisition.
You want to give customer data to a third-party analytics vendor — what is the default rule and its exceptions? :: 第三者提供 (Art. 27): prior consent is needed unless 委託 / 共同利用 / 事業承継 / opt-out filing / statutory exception applies.
You file with the PPC and publicize the items to provide data without consent — what route, and what can it never cover? :: The opt-out route (Art. 27(2), オプトアウト届出): provide without consent if you publicize the items AND file with the PPC. It is never available for 要配慮個人情報.

@@exercise Build the Article 27 provision gate
Write `canProvide(p)` — a gate that decides whether personal data may be provided to a third party under Article 27. `p` has the flags `{ sensitive, hasConsent, legalObligation, outsourcing, jointUse, optOutFiled }` (all booleans, may be missing → treat as false). Rules, in priority order:
- If `sensitive` (要配慮個人情報): allowed **only** with `hasConsent` — the opt-out route is never available for it.
- Otherwise allowed if **any** of: `hasConsent`, `legalObligation`, `outsourcing` (委託 — supervision still required), `jointUse` (共同利用 — must be publicized), `optOutFiled` (届出 made).
- If none apply → `false`.
@@starter
function canProvide(p) {
  throw new Error("TODO: implement canProvide");
}
@@tests
check(canProvide({ hasConsent: true }), true, "consent always works");
check(canProvide({ sensitive: true, hasConsent: true }), true, "sensitive WITH consent is fine");
check(canProvide({ sensitive: true, optOutFiled: true }), false, "sensitive can NEVER use the opt-out route");
check(canProvide({ outsourcing: true }), true, "委託 (outsourcing) is not third-party provision");
check(canProvide({ jointUse: true }), true, "共同利用 (joint use) is allowed");
check(canProvide({ legalObligation: true }), true, "statutory obligation is consent-free");
check(canProvide({ optOutFiled: true }), true, "opt-out filing allows provision");
check(canProvide({}), false, "no basis -> refuse");
@@hint
Tier 1 - concept: sensitive data (要配慮個人情報) has only one door — consent — and no exception, not even the opt-out filing.
Tier 2 - approach: guard the sensitive case first and return early; only then test the five permitted bases as a single OR.
Tier 3 - code: `if (p.sensitive) return p.hasConsent === true;` then `return !!(p.hasConsent || p.legalObligation || p.outsourcing || p.jointUse || p.optOutFiled);`.
@@solution
function canProvide(p) {
  if (p.sensitive) return p.hasConsent === true; // 要配慮個人情報: consent only, no opt-out
  return !!(p.hasConsent || p.legalObligation || p.outsourcing || p.jointUse || p.optOutFiled);
}

@@exercise Classify a holding: holder-relative, not string-relative
The worked example classified by hand. Now judge it from facts. Write `classifyHolding(h)` where `h` is `{ containsName, containsIdCode, holderHasMemberTable, holderHasOtherData, hasConsented }` (booleans, missing → false). Derive the collatability fact yourself: the holder can match the string to an identifiable person only when `holderHasMemberTable` is true (a join to member data). Merely holding *other* data, without a join, is not matching. Return `'個人情報'` or `'個人関連情報'`:
- `containsName` or `containsIdCode` → always `'個人情報'` (Art. 2(1)), whatever the holder.
- Otherwise, if the holder can match it → `'個人情報'` (容易照合性).
- Otherwise → `'個人関連情報'`.
`hasConsented` is a red herring: consent affects provision, never classification.
@@starter
function classifyHolding(h) {
  throw new Error("TODO: implement classifyHolding");
}
@@tests
check(classifyHolding({ containsName: false, containsIdCode: false, holderHasMemberTable: true }), "個人情報", "same cookie ID in hands that can join it to members");
check(classifyHolding({ containsName: false, containsIdCode: false, holderHasMemberTable: false, holderHasOtherData: false }), "個人関連情報", "stranger's log: no matching ability");
check(classifyHolding({ containsName: true, holderHasMemberTable: false }), "個人情報", "name identifies regardless of holder");
check(classifyHolding({ containsIdCode: true, holderHasMemberTable: false }), "個人情報", "My Number is a 個人識別符号 for every holder");
check(classifyHolding({ containsName: false, containsIdCode: false, holderHasMemberTable: false, holderHasOtherData: true, hasConsented: true }), "個人関連情報", "consent does not change classification; other data alone without a join is not matching");
check(classifyHolding({}), "個人関連情報", "no identifying facts: related information by default");
@@hint
Tier 1 - concept: classification follows the holder's matching ability, not the string and not consent.
Tier 2 - approach: test the two direct-identifier doors first, then the collatability door (a member-table join), then fall through to related information.
Tier 3 - code: `if (h.containsName === true || h.containsIdCode === true || h.holderHasMemberTable === true) return "個人情報"; return "個人関連情報";`
@@solution
function classifyHolding(h) {
  if (h.containsName === true || h.containsIdCode === true || h.holderHasMemberTable === true) return "個人情報";
  return "個人関連情報";
}

@@text
## まとめ (Summary — 日本語)

- **APPI（個人情報保護法）**は「保管」ではなく「**利用**」と「**第三者提供**」を規律する。EUのePrivacyのようにCookieそのものを止める法律ではない。
- **個人情報**＝特定できる個人に関する情報（氏名等の記述、**個人識別符号**、または**容易に照合**できる情報）。**Cookieは原則 個人情報ではない** → **個人関連情報**（第2条第7項）。ただし**容易照合性**があれば個人情報になる（保有者で相対的に判断）。
- **利用目的**（第17条）は取得前に特定・公表。目的の範囲を超える利用は**第18条違反**。
- **要配慮個人情報**（人種・信条・病歴等）は**取得自体に同意**が必要（第20条）。オプトアウト経路は使えない。
- **第三者提供**（第27条）は原則同意が必要。例外：**委託**（第27条第5項第1号・監督義務あり）、**共同利用**、**事業承継**、**オプトアウト届出**（第27条第2項・個情委への届出必要）、法令に基づく場合。提供記録は**第29条**（保存期間の通説「原則3年」は2026-12-21時点で段落レベル未検証 — 上記の注記を参照）。
- 監督は**個人情報保護委員会（PPC）**。勧告→命令→命令違反に罰則（2020年改正で強化）。中小企業向けの任意認証が**P-MARK**。

Next: how cookies, tracking and the 外部送信規律 actually work under Japanese law — and why "no cookie banner required" is usually the correct answer.

@@text
## Try it, then japan2

Next: **japan2_cookies_tracking** applies this classification to cookies — Article 31 matching and the 外部送信規律 notice-first baseline. Sandbox check (exploratory, not credited): switch the sandbox to **🇯🇵 JP · Notice** and watch GA fire by default; expected: firing is the baseline, and the Audit Log flags only the missing notice — the inversion this lesson sets up.

@@text
## Sources & check date

Checked **2026-12-21**. PPC homepage (ppc.go.jp/en): triennial-review reform policy decided 9 January 2026; latest consolidated APPI text listed was 2 March 2023 (as of 1 April 2023) — no 2026 amendment promulgation or entry into force was shown, so this lesson presents the 2020 rewrite as current law and the 2026 item as a policy decision only. Paragraph-level citations (e.g. Art. 27(5)(i), Art. 29 and its retention figure) were **unverified** in that re-check and should be confirmed against the PPC English consolidated text and the e-Gov law library before use in production. Statute: APPI (Act No. 57 of 2003), as overhauled in 2020.