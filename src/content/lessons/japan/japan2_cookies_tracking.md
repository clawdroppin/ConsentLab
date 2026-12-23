@@lesson japan2_cookies_tracking Cookies & Tracking Under Japanese Law
@@concepts cookies, kokujin-kanren-joho, article-31, gaibusoushin-kiritsu, ppc

@@objectives
- Apply the notice-first 外部送信規律 (Telecommunications Business Act Art. 27-12) instead of an EU-style cookie banner for plain external sends.
- Apply Article 31: matching cookie-derived 個人関連情報 to a third party's own customer data requires consent.
- Recognise the 外部送信規律 exemptions and the 委託 trap that does not avoid Article 31.


@@text
## Prerequisites

- Required: **japan1** (個人情報 vs. 個人関連情報, holder-relative 容易照合性, Article 27 provision) and **web1** (cookie vs. storage).
- Optional: **eng1** (prior blocking — the EU pattern this lesson inverts).
- Forward link: **japan3** adds Article 28 cross-border transfers on top of the lenses here.

## Why it matters

Copy an EU blocking banner into Japan by default and you commit two errors at once: you block storage the law does not block, while missing the two rules that *do* bite — Article 31 matching (consent, recipient-obtained) and the 外部送信規律 notice for external sends. A news/SNS site that fires GA with no Japanese, plain-language notice of content, recipient, and purpose is in violation even though nothing was "blocked"; an ad platform that matches your cookie data to its customer database needs consent even though the cookie itself was only related information. This lesson makes you judge scope and anticipation from facts, not copy a banner pattern.

## Worked example: two sends, two different answers

Run this trace. The gate below is the shape of the exercise — but note that the flags (`recipientMatches`, `isExternalThirdPartySend`) are *given* here. The second exercise makes you derive them from the recipient's actual purpose.

```javascript
function jpCookieGateWorked(c) {
  return {
    needsConsent: c.recipientMatches === true, // Art. 31: recipient obtains, you confirm
    needsNotice: c.isExternalThirdPartySend === true && c.firstPartySelfReturn !== true && c.essential !== true, // 外部送信規律
  };
}
console.log("GA to Google, no matching:", jpCookieGateWorked({ recipientMatches: false, isExternalThirdPartySend: true, firstPartySelfReturn: false, essential: false }));
console.log("DMP matching:", jpCookieGateWorked({ recipientMatches: true, isExternalThirdPartySend: true, firstPartySelfReturn: false, essential: false }));
console.log("first-party self-return:", jpCookieGateWorked({ recipientMatches: false, isExternalThirdPartySend: false, firstPartySelfReturn: true, essential: false }));
```

The second exercise changes the load-bearing fact: it tells you the recipient builds an audience graph from its own customer database, and you must infer that matching is anticipated.

@@text
Now the lesson that reframes everything an EU-trained engineer believes about banners: **Japan has no ePrivacy-style cookie-consent law.** There is no statute that says "non-essential cookies require prior opt-in." Instead, Japanese law regulates tracking through *two separate lenses*, and in the common case the answer is **notice, not consent**. If you copy an EU blocking banner into Japan by default, you are over-complying on storage and *under*-complying on the rules that actually bite (matching and cross-border). This lesson gives you the correct mental model.

@@text
## Lens 1 — Cookies are 個人関連情報, not 個人情報

A cookie ID, by itself, is **個人関連情報** (related information — Article 2(7)): information about an individual that is *neither* 個人情報 *nor* 匿名/仮名加工情報. The PPC's own Q&A (Q8-1) confirms: cookie terminal identifiers collected via a website are typically related information about the device's user.

But classification is **holder-relative** (容易照合性). The same cookie data becomes **個人情報** the moment it is held in a context where it can be easily matched to identify someone — for example, it sits in your database next to your member ID, or the browsing history accumulated in it identifies a person's habits. So:

- Cookie ID alone, in a log → 個人関連情報.
- Cookie ID linked to your member table → 個人情報 (and now Articles 27/28 apply to *it*).
- Aggregated history that identifies a person → 個人情報.

The trap: teams assume "it's just a cookie, so APPI doesn't apply." Wrong — the moment linkage exists, full APPI applies to the linked whole.

@@text
## Lens 1b — Article 31: the matching rule (this is the one that bites)

Here is the rule built specifically for the cookie-to-personal-data pipeline (DMPs, CVP, enhanced conversions, cookie sync). **Article 31** (個人関連情報の第三者提供の制限):

When you **provide 個人関連情報 to a third party**, and it is **想定 (anticipated) that the third party will acquire it as 個人データ** (i.e. match it against their own personal data), then — unless an Article 27(1) exception applies — you may not provide it **unless you have confirmed that the third party has obtained the data subject's consent** (Article 31(1)(i)), and for a *foreign* recipient, that the Article 28(2) disclosures (country name, that country's system, the recipient's protective measures) have been made (Article 31(1)(ii)).

The structural twist that confuses everyone: **under Article 31, the *recipient* obtains the consent, and *you* (the source) only *confirm* it.** You cannot easily obtain the consent yourself (the data isn't personal data in your hands), so the law makes the party closest to the user — the recipient — responsible for consent, and makes you the gatekeeper who verifies. Records of that confirmation must be kept (Article 30; PPC guideline J.8.8.4).

Two practical consequences:

- **"委託" does not launder matching.** Q&A 7-41: a processor you entrusted with data may **not** match the data you gave it against data it separately obtained. So you cannot wrap a matching scheme in a "we just process for them" contract.
- **No matching anticipated → no Article 31.** If the recipient genuinely will not treat the data as personal data (no linkage possible), Article 31 does not apply (Q&A 8-3/8-6) — judged *at the time of provision*, from the source's perspective. That judgment does not excuse purpose limits (Arts. 17–18), the 外部送信 notice duty, or records; if matching is later anticipated or occurs, the Article 31 consent/confirmation route applies.

@@text
## Lens 2 — 外部送信規律 (the external-transmission rule)

This is the rule that *feels* like a cookie law but isn't. The **外部送信規律** was added to the **電気通信事業法** (Telecommunications Business Act, Article 27-12) by the 2021 amendment, **in force June 2023**, and is enforced by the **総務省** (MIC) — not the PPC.

**Who it covers:** 電気通信事業者 and 第三号事業 — services delivered through a browser/app where user impact is significant: messaging, SNS, online search, and online provision of news/weather/video/map info. **It does NOT cover** a company selling its own products online, or a corporate homepage / personal blog (those are not 電気通信役務).

**The obligation:** when you send a program to a user's device that causes information stored on it to be transmitted externally, you must do **ONE** of three things:

1. **通知・公表** (notify / publish — put users in a state where they can easily know): in **Japanese**, in **plain language** (no jargon), displaying (a) the **content** of the user information sent, (b) the **name** of the recipient handling it, and (c) the **purpose of use** (both yours and the recipient's).
2. **同意取得** (obtain consent).
3. **オプトアウト措置の提供** (offer an opt-out, publicized in advance).

**The headline:** Japan chose **notice/publication as the baseline** — consent and opt-out are *alternatives*, not mandates. This is the exact opposite of ePrivacy/GDPR, where prior consent is the default and "we just published a policy" is not enough. A consent banner is *lawful and common* in Japan, but it is **not legally required for the 外部送信 storage/transmission act itself** (Article 31 matching and Article 28 personal-data transfers are separate consent triggers — see above and the next lesson).

**Exemptions** (no notice needed): (a) information **necessary to provide the service** the user requested; (b) a **first-party identifier** the operator sends to its *own* server and gets sent back (the classic first-party cookie). Note the limits: third-party cookies are **not** exempt, and a first-party ID is **not** exempt if it travels with other user data or is forwarded to a third party. **Google Analytics cookies are NOT exempt** — they live on a first-party *domain* but are sent to Google's servers, so 外部送信規律 applies.

@@text
## Putting the lenses together

For a typical Japanese site running GA + a marketing pixel:

- **GA / analytics cookie** → 個人関連情報, no matching → 外部送信規律 → **publish the notice** (or get consent / offer opt-out). **Do not block by default.** This is the single biggest difference from the EU, where the same tag must be blocked pending opt-in.
- **Cookie sent to an ad platform that will match it to member data** → Article 31 → **real consent required** (recipient obtains, you confirm + record).
- **Cookie data (personal data) sent to a foreign server** → Article 28 cross-border → **consent + pre-transfer disclosure** (unless EU/UK adequacy or 基準適合体制) — next lesson.
- **First-party session cookie / strictly necessary** → exempt from both lenses → just run it.

@@quiz
A Japanese **news site** (第三号事業 — in scope) runs Google Analytics. Under 外部送信規律, the correct baseline response is…
* Publish a plain-Japanese notice describing the data sent, the recipient, and the purpose — GA is NOT exempt and NOT blocked by default
- Block GA until an ePrivacy-style opt-in is given
- GA is fully exempt because the cookie is first-party
- File an opt-out 届出 with the PPC before GA loads
? Japan chose notice/publication as the baseline (no blanket consent mandate). GA cookies go to Google's servers, so the first-party exemption does NOT apply — but notice (not blocking) is the legal baseline. The opt-out filing route belongs to Article 27 data provision, not to 外部送信. (Scope is the first judgment: a site selling its own goods may fall outside 第三号事業 entirely — the second exercise makes you judge scope before notice.)

@@quiz
Under Article 31, when you provide cookie-derived 個人関連情報 to an ad platform that will match it to its own customer data…
* The platform must obtain the user's consent, and you must CONFIRM that consent and keep a record
- You must obtain the user's consent yourself before sending
- Nothing — related information is unregulated
- You must block the transfer permanently
? Article 31's twist: the RECIPIENT obtains consent (they're closest to the user); the SOURCE confirms it and records the confirmation (Art. 30 / guideline J.8.8.4). "You must obtain it yourself" reverses the structure — you rarely can, because the data is not yet personal data in your hands. "Unregulated" confuses related information's light default with the matching trigger, and a permanent block is over-compliance: consent, properly confirmed, allows the flow.

@@quiz
Which is TRUE about the 外部送信規律 exemptions?
* A first-party ID sent back to your own server is exempt, but third-party cookies and GA are not
- All first-party cookies are exempt
- All analytics cookies are exempt
- Only SNS services are covered; everyone else is exempt
? The exemption covers the operator's own first-party identifier sent back to itself. Third-party cookies are not exempt, and GA (sent to Google's servers) is not exempt despite its first-party *domain* — the test is where the data goes, not the cookie's domain. "All first-party cookies" and "all analytics cookies" each overgeneralise one half of the rule, and scope (SNS/search/news) is a separate question from exemption.

@@quiz
Can you avoid Article 31 by handing matching data to a processor as a "委託" (entrustment)?
* No — Q&A 7-41: a processor may not match entrusted data against data it separately obtained
- Yes — 委託 always removes the matching restriction
- Yes — if you sign a DPA
- Only if the processor is foreign
? 委託 removes the *provision* restriction but not the *matching* prohibition: a processor cannot join your data with its own (Q&A 7-41). A DPA does not change that, and foreignness is irrelevant — the prohibition follows the matching, not the geography. The matching scheme still needs Article 31 consent, recipient-obtained and source-confirmed.

@@drill
Name the three things that must appear in a 外部送信規律 notice/publication.
= the content of the user information sent (送信される情報の内容)
= the name of the recipient handling it (送信先の氏名・名称)
= the purpose of use (利用目的)
? Article 27-12 + 施行規則 22-2-29: content, recipient name, purpose of use — in Japanese, plain language, easily accessible. A notice that names only the recipient, or that is in English/jargon, fails two independent requirements; and listing the three items without the language/plain-language conditions misses half the rule.

@@drill
Give two situations where cookie data becomes 個人情報 rather than 個人関連情報.
= it is held next to (easily collatable with) member/login data
= the accumulated browsing/purchase history identifies a specific person
? 容易照合性: linkage to member data, or aggregation that identifies the individual, flips related information into 個人情報 — and then Articles 27/28 apply in full. The reverse error is the trap: a cookie ID that *looks* anonymous in a log is still related information until a holder can match it; classification follows matching ability, not how the string looks.

@@flashcards
A Japanese site holds only a standalone cookie ID — neither personal information nor anonymized or pseudonymized data. How is it classified, and which article governs giving it to a matcher? :: It is 個人関連情報 (related information, Art. 2(7)). Art. 31 governs giving it to a party that will match it — the classification is light on its own, but matching triggers the consent rule.
You give cookie-derived related information to a third party expected to acquire it as personal data. Who must obtain consent, and what must you confirm and record? :: The recipient obtains the user's consent; you, the source, must confirm that consent (and, if foreign, the Art. 28 disclosures) and keep a record (Art. 30). You rarely obtain it yourself — confirmation and records are your duty.
The same cookie data is personal information for your member-matching team but only related information for a stranger. What holder-relative test explains the flip? :: Ease of collation (容易照合): classification depends on whether the holder can easily combine the data with other data it holds to identify a person. Your team can match it to members, a stranger cannot — so the same data flips category by holder.
A Japanese SNS service loads a program that transmits user data externally. What is the baseline duty under the external-transmission rules, and is it consent-first or notice-first? :: The 外部送信規律 baseline is notice-first (in force June 2023, enforced by the MIC/PPC): before sending such a program, notify/publish, OR obtain consent, OR offer an opt-out. Japan is notice-first, NOT consent-first like the EU.
A company selling its own goods, or a corporate homepage, loads the same external-transmission program. Is it in scope? :: No. A company selling its own goods, or a corporate homepage/blog, is out of scope. SNS, search, news, video and map services ARE in scope — the service type decides, not the presence of a tracking program.
Which external transmissions are exempt from the notice duty, and which are explicitly not — third-party cookies and GA included? :: Exempt: (a) data necessary to provide the requested service; (b) a first-party ID sent back to your own server. Third-party cookies and GA are NOT exempt — GA goes to Google's servers, so it needs notice on in-scope services.
Google Analytics cookies go to Google's servers on a Japanese in-scope service. Does the first-party exemption apply, and must GA be blocked like in the EU? :: No exemption: GA cookies go to Google's servers, so the first-party exemption does not apply and notice is required on in-scope services. But GA is NOT blocked by default, unlike the EU — Japan is notice-first, not block-first.
You put matching under a 委託 processor contract so the processor can match entrusted data with its own. Does the contract launder that? :: No (Q&A 7-41): a processor (委託先) may not match entrusted data against data it separately obtained. A 委託 contract cannot launder a matching scheme — matching needs Art. 31 consent from the recipient.

@@exercise The Japan cookie gate
Write `jpCookieGate(c)` — the decision a Japan-aware CMP makes for each cookie/tracker. `c` has flags `{ recipientMatches, isExternalThirdPartySend, firstPartySelfReturn, essential }` (booleans, missing → false). Return `{ needsConsent, needsNotice }`:
- `needsConsent` is `true` only when `recipientMatches` (Article 31 — the recipient must have consent, and you must confirm it).
- `needsNotice` is `true` when the data is sent externally to a third party (`isExternalThirdPartySend`) AND it is NOT a first-party-self-return (`firstPartySelfReturn`) AND it is NOT `essential` (外部送信規律).
@@starter
function jpCookieGate(c) {
  throw new Error("TODO: implement jpCookieGate");
}
@@tests
check(jpCookieGate({ recipientMatches: false, isExternalThirdPartySend: true, firstPartySelfReturn: false, essential: false }), { needsConsent: false, needsNotice: true }, "GA-like: notice only, NOT blocked, NOT consent");
check(jpCookieGate({ recipientMatches: true, isExternalThirdPartySend: true, firstPartySelfReturn: false, essential: false }), { needsConsent: true, needsNotice: true }, "DMP matching: Art. 31 consent + notice");
check(jpCookieGate({ recipientMatches: false, isExternalThirdPartySend: false, firstPartySelfReturn: true, essential: false }), { needsConsent: false, needsNotice: false }, "first-party self-return: exempt");
check(jpCookieGate({ recipientMatches: false, isExternalThirdPartySend: true, firstPartySelfReturn: false, essential: true }), { needsConsent: false, needsNotice: false }, "essential external: exempt from notice");
check(jpCookieGate({ recipientMatches: true, isExternalThirdPartySend: true, firstPartySelfReturn: true, essential: false }), { needsConsent: true, needsNotice: false }, "matching forces consent even with first-party return");
@@hint
Tier 1 - concept: consent (Art. 31) and notice (外部送信) are independent triggers — matching decides one, external transmission decides the other.
Tier 2 - approach: test consent from the matching flag alone; test notice as external-to-third-party, minus the first-party self-return and essential exemptions.
Tier 3 - code: `needsNotice: c.isExternalThirdPartySend === true && c.firstPartySelfReturn !== true && c.essential !== true` — strict `=== true` / `!== true` so missing flags read as false.
@@solution
function jpCookieGate(c) {
  return {
    needsConsent: c.recipientMatches === true,
    needsNotice:
      c.isExternalThirdPartySend === true &&
      c.firstPartySelfReturn !== true &&
      c.essential !== true,
  };
}

@@exercise Judge the send: scope first, anticipation second
The gate above takes flags as given. Now derive them. Write `judgeExternalSend(flow)` where `flow` is:

```javascript
{ serviceType: 'sns-search-news'|'own-goods'|'homepage',
  sendKind: 'first-party-self-return'|'necessary'|'ga-to-google'|'third-party',
  recipientPurpose: 'audience-graph'|'aggregate-stats'|'none',
  recipientHasOwnCustomerData: boolean }
```

Return `{ inScope, needsNotice, needsConsent, basis }`:
- **Scope first.** Only `'sns-search-news'` (第三号事業) is in scope. Out of scope → all three flags `false`, `basis: 'out of scope'`.
- In scope: **exempt sends** (`'first-party-self-return'` or `'necessary'`) need no notice. Other sends need notice (`needsNotice: true`).
- **Anticipation second.** Matching is anticipated only when `recipientPurpose === 'audience-graph'` **and** `recipientHasOwnCustomerData === true` → `needsConsent: true` (Art. 31). Aggregate statistics alone, or an audience graph with no own customer data to match against, is not anticipated matching.
- `basis`: `'art31-consent'` when `needsConsent`, else `'external-transmission-notice'` when `needsNotice`, else `'exempt'`.
@@starter
function judgeExternalSend(flow) {
  throw new Error("TODO: implement judgeExternalSend");
}
@@tests
check(JSON.stringify(judgeExternalSend({ serviceType: "own-goods", sendKind: "ga-to-google", recipientPurpose: "aggregate-stats", recipientHasOwnCustomerData: false })), JSON.stringify({ inScope: false, needsNotice: false, needsConsent: false, basis: "out of scope" }), "own-goods site: out of scope, GA notice is practice not duty");
check(JSON.stringify(judgeExternalSend({ serviceType: "sns-search-news", sendKind: "ga-to-google", recipientPurpose: "aggregate-stats", recipientHasOwnCustomerData: false })), JSON.stringify({ inScope: true, needsNotice: true, needsConsent: false, basis: "external-transmission-notice" }), "news site GA: notice only, no matching anticipated");
check(JSON.stringify(judgeExternalSend({ serviceType: "sns-search-news", sendKind: "third-party", recipientPurpose: "audience-graph", recipientHasOwnCustomerData: true })), JSON.stringify({ inScope: true, needsNotice: true, needsConsent: true, basis: "art31-consent" }), "recipient builds audience graph from own customer data: matching anticipated");
check(JSON.stringify(judgeExternalSend({ serviceType: "sns-search-news", sendKind: "third-party", recipientPurpose: "audience-graph", recipientHasOwnCustomerData: false })), JSON.stringify({ inScope: true, needsNotice: true, needsConsent: false, basis: "external-transmission-notice" }), "audience-graph purpose without own customer data: no match possible, notice only");
check(JSON.stringify(judgeExternalSend({ serviceType: "sns-search-news", sendKind: "first-party-self-return", recipientPurpose: "none", recipientHasOwnCustomerData: false })), JSON.stringify({ inScope: true, needsNotice: false, needsConsent: false, basis: "exempt" }), "first-party self-return is exempt");
check(JSON.stringify(judgeExternalSend({ serviceType: "homepage", sendKind: "third-party", recipientPurpose: "audience-graph", recipientHasOwnCustomerData: true })), JSON.stringify({ inScope: false, needsNotice: false, needsConsent: false, basis: "out of scope" }), "scope is judged first — even a matching recipient does not import 外部送信 into a homepage");
@@hint
Tier 1 - concept: scope (第三号事業) decides whether 外部送信 applies at all, and anticipation decides Article 31 — both are judgments about the facts, not flags.
Tier 2 - approach: return early for out-of-scope services; then split exempt sends from external sends; then derive matching from purpose *and* the recipient's own customer data.
Tier 3 - code: `const matching = flow.recipientPurpose === "audience-graph" && flow.recipientHasOwnCustomerData === true;` then `needsConsent: matching` and notice from `sendKind` not being `'first-party-self-return'` or `'necessary'`.
@@solution
function judgeExternalSend(flow) {
  if (flow.serviceType !== "sns-search-news") {
    return { inScope: false, needsNotice: false, needsConsent: false, basis: "out of scope" };
  }
  const exempt = flow.sendKind === "first-party-self-return" || flow.sendKind === "necessary";
  const matching = flow.recipientPurpose === "audience-graph" && flow.recipientHasOwnCustomerData === true;
  const needsNotice = !exempt;
  return {
    inScope: true,
    needsNotice,
    needsConsent: matching,
    basis: matching ? "art31-consent" : needsNotice ? "external-transmission-notice" : "exempt",
  };
}

@@text
## まとめ (Summary — 日本語)

- **Cookieは原則「個人情報」ではなく「個人関連情報」（第2条第7項）。** ただし**容易照合性**があれば個人情報になる（会員IDと紐付く等）。
- **第31条**：個人関連情報を「個人データとして取得すると想定される」第三者に提供する際、**提供先が本人の同意を得ていることを提供元が「確認」**し、記録する（第30条／ガイドラインJ.8.8.4）。同意は**提供先が取す**（提供元は確認する）のが構造上の要点。DMP・CVP・enhanced conversions・cookie syncが典型例。**委託でも突合は不可**（Q&A 7-41）。
- **外部送信規律（電事法27-12・2023年6月施行・総務省所管）**：端末の情報を外部送信するプログラムを送る前に、①**通知・公表**（日本語・平易・送信内容・送信先・利用目的）②同意取得 ③オプトアウト の**いずれか**。**EUと異なり「公表が基本」で同意は義務ではない。**
- **対象外**：自社商品販売・企業HP・個人ブログ（電気通信役務でない）。**対象**：SNS・検索・ニュース/動画/地図等（第三号事業）。
- **例外**：役務提供に必要な情報、自社に送り返されるファーストパーティ識別子。**サードパーティCookieやGAは除外されない**（GAはGoogleサーバーへ送られるため）。
- **結論**：日本では「Cookieバナー必須」ではない。GA等は**公表で足りる**。同意が本当に必要なのは**第31条の突合**・**第28条の越境（個人データ）**・**要配慮個人情報**の場合。

Next: the cross-border rule (第28条) — the one place Japan's regime is genuinely strict, and the reason your US cloud stack needs a consent flow.

@@text
## Try it, then japan3

Next: **japan3_cross_border** adds the strict Article 28 frame — where the same send becomes personal-data transfer, not related information. Sandbox check (exploratory, not credited): in **🇯🇵 JP · Notice**, flip **Art. 31 matching** on; expected: only the marketing tag gets consent-gated while GA keeps firing — the two lenses, running as behaviour.

@@text
## Sources & check date

Checked **2026-12-21**. PPC Q&A / guidelines (Q8-1, Q7-41, Q8-3/8-6, guideline J.8.8.4) for cookie classification and Article 31; PPC homepage (ppc.go.jp/en) for the triennial-review reform policy decided 9 January 2026 (no 2026 amendment had been shown enacted or in force at the check date — APPI text taught here is the 2020-rewrite core). 外部送信規律: Telecommunications Business Act Art. 27-12 (2021 amendment, in force June 2023), MIC (総務省) — scope and exemptions should be re-checked against current MIC guidance. Paragraph-level APPI citations (Arts. 2(7), 30, 31) were **unverified** in that re-check and should be confirmed against the PPC English consolidated text and the e-Gov law library.