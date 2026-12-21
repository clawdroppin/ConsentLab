# 03 — Research and Sources

Source: research task #5 (2026-12-21), read-only audit of `law/`, `eng/`, `adtech/`,
`japan/` (21 lessons) + `review.tsx` (f1–f68, q1–q60), cross-referenced with curriculum
audit #2. This document records what was verified, what was not, and what must be
re-verified before the curriculum phase asserts anything as fact. It does not add new
research of its own.

## 1. Method and honest limits

- **Web search: unavailable.** The provider backed off after automated queries
  (5 attempts, then stopped per instructions). No search results were used.
- **Direct fetches attempted:** EUR-Lex GDPR (policy notice only), EDPB Guidelines
  05/2020 (404), ICO PECR (403), Google Consent Mode via a guessed GTM URL (404),
  IAB GPP landing (404), EU Data Privacy Framework page (404), IAB Europe TCF page
  (nav only, body noisy).
- **Usable evidence (3 fetches only):**
  1. California AG CCPA page (`oag.ca.gov/privacy/ccpa`, fetched version updated
     28 Aug 2026) — verifies Know/Delete/Correct/Limit, sharing = cross-context
     behavioural advertising, under-16 sale opt-in (parental <13), 12-month wait
     before re-asking to opt back in, GPC as valid opt-out, $25m / 100k /
     50%-revenue thresholds, CPRA effective 1 Jan 2023.
  2. PPC homepage (`ppc.go.jp/en/`) — verifies a triennial-review reform policy was
     *decided* 9 Jan 2026 and Japan–EU adequacy first review (Apr 2023). It does
     **not** verify a 2026 amendment in force.
  3. Privacy Sandbox GitHub org — confirms the initiative exists; no API status
     verified.
- Everything else below is **knowledge-based, not fetch-verified**. Rows are marked
  **Verified (fetch)**, **Consistent with knowledge — re-check**, or **Unverified /
  likely wrong**. "Re-check" URLs are authoritative starting points; deep links that
  404'd above should be re-fetched through the site search, not guessed.
- **Not researched by #5 (state this, do not assume):** the `web/` track (5 lessons)
  and `audit/` track (5 lessons) were not legally researched; `labs.tsx` and
  `projects.tsx` were audited pedagogically by #2 only; learning-science claims and
  comparable platforms (freeCodeCamp, MDN, web.dev) are knowledge-only.

## 2. Subject registry (re-check list)

| Subject | Authoritative URL to re-check | Version / effective | Binding vs guidance vs standard | Curriculum implication |
|---|---|---|---|---|
| GDPR | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679 | Reg. (EU) 2016/679; applicable 25 May 2018 | Binding (EU) | law1, law2, law5 spine; keep Art. 4(11)/5/6/7/9/28/30/33/35/44–49 distinct |
| ePrivacy Directive | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32002L0058 | Dir. 2002/58/EC Art. 5(3); national transpositions | Directive — binding via member states | Never teach as directly enforceable; pair with national implementation |
| EDPB Guidelines 05/2020 (consent) + cookie-banner guidelines (finalised 2024) | https://www.edpb.europa.eu/our-work/tools-and-guidance/guidelines-052020-concepts-related-consent_en | Guidance, revised 2020–2024 | Guidance (not law) | Freely-given / cookie-wall / reject-parity teaching; CNIL/EDPB ≠ GDPR text |
| Planet49, C-673/17 | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62017CJ0673 | CJEU, 1 Oct 2019 | Binding (CJEU) | law1 correct: pre-ticks invalid; IP/time data can be personal |
| Schrems II, C-311/18; EDPB Recommendations 01/2020 | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62018CJ0311 | CJEU, 16 Jul 2020 | CJEU binding; TIA detail is EDPB guidance | law5 correct: SCCs survive *conditioned* on assessment + supplementary measures |
| 2021 SCCs, Decision (EU) 2021/914 | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32021D0914 | Adopted Jun 2021 | Binding (Commission decision) | law2/law5 correct |
| EU–US Data Privacy Framework | https://www.dataprivacyframework.gov/ ; Decision (EU) 2023/1607 | Adopted 10 Jul 2023 | Binding adequacy decision, certified orgs only | law2/law5 correct in substance; drill rationale at law5:89 garbled |
| UK GDPR + PECR / ICO | https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/cookies-and-similar-technologies/ | UK GDPR in force 31 Dec 2020; PECR 2003 as amended | Binding (UK) | law4/review f34 correct that PECR survives Brexit; EU–UK adequacy extension (2025) — re-verify duration |
| CCPA as amended by CPRA | https://oag.ca.gov/privacy/ccpa | CCPA 2018; CPRA effective 1 Jan 2023 | Binding (statute + Title 11 CCR regs, eff. 29 Mar 2023) | law3 must fix: sale = *valuable* consideration; sale ≠ sharing; Limit ≠ opt-in; minor sale opt-in <16 |
| CPPA regulations; GPC | https://cppa.ca.gov/regulations/ ; https://oag.ca.gov/privacy/ccpa/gpc | Regs eff. 1 Jan 2023; AB 1222 (2021) | Binding (CA) | GPC = valid opt-out of sale/share (verified); "visible confirmation" wording needs CPPA cite |
| Other US state laws (CO, CT, VA, UT, TX, DE, MD, MN…) | State AG pages, e.g. Colorado AG CPA; Connecticut AG CTPA | 2021–2026, staggered | Binding (state) | law3's flat "2026 snapshot" unsafe; add effective dates + minor ages |
| IAB Europe TCF | https://iabeurope.eu/transparency-consent-framework/ ; GVL via vendorlist.consensu.org | TCF v2.2 (Jun 2023); live GVL | Industry standard — not law | adtech1 needs 13-month TC-string max validity + live GVL names |
| IAB GPP | https://github.com/InteractiveAdvertisingBureau/global-privacy-platform | GPP 1.0 (Nov 2023); 1.1 / USNat updates since | Industry standard — not law | adtech1/law4 need versioned USNat/USState segment teaching |
| Google Consent Mode v2 / GTM | https://developers.google.com/tag-platform/consent-mode | Vendor docs (v2, 2021+; ongoing) | Vendor policy / guidance — not law | eng3/eng5 correct on four signals; category mappings are conventions |
| APPI + PPC guidelines | https://www.ppc.go.jp/en/ | Act No. 57 of 2003; 2020 rewrite eff. 1 Apr 2022; 2026 triennial review decided Jan 2026 | Binding statute; PPC guidelines are guidance | japan1–5 strongest track; only the "2026 amendment" claim is premature |
| 電気通信事業法 Art. 27-12 外部送信規律 (MIC) | Ministry of Internal Affairs and Communications (soumu.go.jp) — re-check via site search | Amended 2021; in force 1 Jun 2023 | Binding statute + MIC rules | japan2/japan5 correct in substance: notice baseline, three alternatives, exemptions |
| Privacy Sandbox | https://privacysandbox.com/ | Chrome vendor APIs, evolving | Browser-vendor — not law | adtech4/adtech5 must be date-stamped; Topics/Protected Audience/Attribution status unverified for Dec 2026 |
| WCAG 2.2 / EN 301 549; EAA | https://www.w3.org/TR/WCAG22/ ; https://commission.europa.eu/law-and-governance/eu-single-market/european-accessibility-act_en | WCAG 2.2 (Oct 2023); EAA applies 28 Jun 2025 | EAA binding; WCAG is the referenced standard | eng4/review f41 correct on 4.5:1 and EAA date; scope needs one qualification |
| Learning science | Dunlosky et al., *Psychological Science in the Public Interest* 14(6), 2013; Roediger & Karpicke (2006) | Peer-reviewed research | Evidence, not law | Retrieval practice + spacing align; Leitner 0/1/3/7/16/35 is a house heuristic, not validated |
| Comparable platforms | https://www.freecodecamp.org/ ; https://developer.mozilla.org/ ; https://web.dev/ | Living platforms | N/A (benchmarks) | Project-based progression / reference-plus-example style; no comparable teaches APPI 27-12/Art. 31 at this depth |

## 3. Claim verdicts (condensed from #5)

### Consistent with knowledge / likely correct (re-check only if taught as a quiz fact)

law1: ePrivacy 5(3) strictly-necessary scope, Planet49, Art. 7(1) demonstrability,
Art. 7(3) "not harder to withdraw" (the "≤ one click" framing is a teaching metric,
not the legal test). law2: Art. 5 principles, Art. 30 ≥250 exception, Art. 35 high-risk
trigger, LIA three parts, legitimate interest ≠ ePrivacy storage bypass. law3: opt-out
default, Do Not Sell/Share link, GPC two channels, Limit as separate control. law4:
UK PECR, Japan EU adequacy, PIPL transfer mechanisms in outline, Canada 72h in
outline. law5: Art. 44, TIA + supplementary measures, DPF certified-only. eng1:
prior-blocking concept, cold-load audit, idempotency. eng2: receipt fields, version
bump re-prompt, server-side truth. eng3: four signals, default-denied, `wait_for_update`
grace window, revocation = update. eng4: store-over-DOM, virtual pageviews,
CLS/LCP/INP, 4.5:1, focus trap. eng6: facade, youtube-nocookie limits, Google Fonts
self-hosting, reCAPTCHA risk. adtech2: RTB/cookie-sync consent logic, Chrome
deprecation reversal in outline. adtech3: sGTM/CAPI, dedupe by event ID, first-party
endpoints. japan1–5: Arts. 17/18/20/27/28/31, 個人関連情報, 匿名/仮名加工, 27-12 notice
baseline and exemptions, Art. 28(2) pre-consent disclosure.

### Unverified or likely wrong (fix or qualify — queued in `06`)

- law2:56 "~2 years" evidence retention — no general rule found; inconsistent with
  f14's 12 months and the TCF 13-month cap. law3:55/57 monetary-only sale; "merged"
  sell/share; drill: targeted-advertising opt-out as CCPA core right. law3:62 flat
  UOOM coverage; law3:72 "§7060" citation unverified; law3:71 GPC "persist ≥12 months
  without login" conflates the browser signal with the re-ask rule.
- law4:56 LGPD "opt-in for most processing"; law4:57 PIPL "separate consent for
  non-essential processing" as a blanket rule; law4:58 Canada 72h without the
  real-risk condition; law4:59 Australia "online privacy code" as an enacted
  amendment; law4:64 Korea in the prior-opt-in class; law4:76 strictest-wins as a
  design rule without the GDPR Art. 3 establishment/targeting basis.
- law5:39–43 adequacy list omits Ukraine (Dec-2026 snapshot, not a constant);
  law5:89 DPF rationale garbled ("Lata v EP / GDPR Modernization" — Lata was a
  dismissed DPF challenge, 2024; "GDPR Modernization" is not a real event).
- eng1:81 `text/plain` `src` fetch claim; eng1:92 fifth "personalization" category
  mapped to Consent Mode (no separate personalization signal — `ad_personalization`
  is closest); eng3:4 "mandatory-in-spirit"; eng3:35 marketing→all three ad signals
  as a rule; eng4:93 Escape = reject (dismissal ≠ consent elsewhere); eng5 category
  names (necessary/ads) diverge from eng1/eng2 (essential/marketing).
- adtech1:73–78 no 13-month TC-string expiry; purpose/feature labels are aliases
  (purpose 3 "personalization", feature 1 "profile matching", feature 4 "precise
  geolocation"); "~1,700 vendors" dated; "eu consent boolean / numAds" description
  garbled. adtech4:72 "visible confirmation" for GPC needs CPPA citation;
  adtech4:79 interest-cohort is a defunct API — teach as history.
  adtech5:15–25 Topics/Protected Audience numbers and present-tense status
  unverified for Dec 2026. review: f2 four categories vs eng1's fifth; f14/q18
  12-month conflation; f20/q17 sensitive-PI opt-in; f27 Purpose 10 (verify vs live
  GVL); f30 sGTM "owns IP anonymization" overclaim; f31 "ANONYMIZE routing" is a
  teaching construct, not a Google standard; f33 PIPL blanket separate consent;
  f43 LGPD/ANPD overstatement; f45 UK ARF status (not in force as of knowledge) and
  "member states must consider" phrasing.
- japan1:5 / japan3:7 2026 amendment as in-force law. japan1 Art. 27(5)(i) paragraph
  numbering, Art. 29 "generally 3 years", japan3 基準適合体制 "substance of
  Arts. 20–22" unverified at paragraph level. japan3:31–35 pure-foreign-委託 vs
  Art. 28 boundary simplified; PPC guidance still requires equivalent-protection
  confirmation.
- web5 ITP rules / interaction / expiry claims and web1 session-cookie expiry
  (#2) — no legal research behind these in #5; ITP is a browser-behavior claim,
  re-verify against current WebKit/Safari documentation, not law sources.

## 4. Curriculum implications adopted by this plan

1. Keep the three-regime engine (EU opt-in / US opt-out+GPC / JP notice-first) — the
   course's genuine differentiator; the JP track is the most source-faithful part.
2. One sourced retention model: (a) opt-out re-ask window (US, 12 months for CA —
   verified), (b) consent-record evidence retention (purpose-specific, no universal
   12m/2y rule), (c) TCF TC-string max validity (13 months). Drop "~2 years" or cite
   a specific DPA.
3. Effective-date/version footers on law3, law4, adtech1, adtech4/5; flat "2026
   snapshot" prose ages fastest.
4. Learning science: retrieval practice, immediate feedback, and spacing align with
   Dunlosky et al. 2013 / Roediger & Karpicke 2006. Present Leitner intervals as a
   heuristic; never claim efficacy without a study. Comparable platforms suggest a
   "reference card" beside each lesson; graded execution remains the differentiator.
5. Simplified code examples are teaching aids **unless** a quiz/flashcard asserts a
   legal rule — quiz/flashcard assertions are held to the verified standard above.
   "Strictest-wins" geo logic is a conservative heuristic, not a legal rule.

## 5. Re-verification checklist (gate G1, before merging law-asserting P2 items)

A follow-up task with working search must re-check, at minimum: EDPB cookie-banner
guidelines + CNIL reject-parity; CPPA GPC confirmation wording; live GVL purpose and
feature names (incl. Purpose 10); GPP 1.1 sections/USNat; PPC consolidated text for
Art. 27(5)/29 and Art. 41(9) paragraph numbers; the APPI 2026 amendment (enacted?
in force?); current Topics / Protected Audience / Attribution Reporting status at
privacysandbox.com; WebKit ITP behavior for web5; EU–UK adequacy duration; and the
unresearched `web/` and `audit/` tracks. Each row of §2 gets a dated verdict
(Verified / Consistent / Unverified) recorded in a follow-up note, not silently
overwritten. Until then, P2 tasks may fix *internal contradictions and
knowledge-verified errors* but must qualify, not re-assert, anything marked
Unverified above.
