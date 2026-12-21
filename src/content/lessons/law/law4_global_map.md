@@lesson law4_global_map Global Privacy Regimes & Geo-Logic
@@concepts global, geo, lgpd, pipl, pecr

@@objectives
- Classify global regimes by behaviour (prior consent, opt-out, registration, notice-only) and apply the qualifications for LGPD, PIPL, Canada (RSSIH-gated 72h), Australia, and Korea.
- Build a geo-regime classifier and state strictest-wins as a heuristic anchored in GDPR Article 3, not a universal rule.
- Place the GPP layer in the map without merging it with TCF or legacy USP.

@@text
A production CMP serves visitors from everywhere. The 2026 map has ~20 active or imminent national/regional privacy laws, and the differences are behavioral: prior consent vs opt-out vs registration vs notice-only. Your geo-logic engine must classify a visitor into a regime and apply the right ruleset — without breaking for the 80% of the world with no specific law.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Classify a visitor into a regime** — the core of geo-logic:

```javascript
function regimeOf(country) {
  if (["DE", "FR", "NL", "UK"].includes(country)) return "opt-in";
  if (country === "US") return "opt-out";
  return "general";
}
console.log(regimeOf("DE"), regimeOf("US"), regimeOf("JP"));
```

**2. Strictest wins when signals conflict — as a heuristic, not a law.** No statute says "strictest wins"; legal applicability follows GDPR Art. 3 and the national ePrivacy transposition. Serving the strictest ruleset on conflict is a conservative engineering default: false-strict costs UX; false-lenient costs fines:

```javascript
const order = ["general", "opt-out", "opt-in"];
function strictest(signals) { return order[signals.reduce((w, s) => Math.max(w, order.indexOf(s)), 0)]; }
console.log("IP says US, language says de-DE:", strictest(["opt-out", "opt-in"]));
```

**3. Rank signals by reliability** before you let them decide anything:

```javascript
const reliability = { userChoice: 3, ipGeo: 2, account: 2, locale: 1 };
const signals = { ipGeo: "US", locale: "de-DE", account: "Munich" };
console.log("conflict? apply the strictest regime, not the loudest signal.");
```

**4. GPP sections carry different laws.** Knowing *which section* a signal lives in is the difference between a working opt-out and an incident:

```javascript
const gpp = { header: { type: 3, version: 1 }, sections: { 7: "usnat (MSPA, single national signal)", 8: "usca", 10: "usco" } };
console.log("USNat (7) is one MSPA signal; per-state opt-outs live in sections 8–27:", Object.keys(gpp.sections));
console.log("TCF strings carry EEA purposes; GPP carries US state law — emit the right one per regime. GPC is a browser signal, not a section.");
```

**5. "No specific cookie law" is not "no duties."** General data protection laws still apply to personal data:

```javascript
function hasDuties(country) { return true; } // every jurisdiction with a GDPR-like law imposes duties
console.log("Japan has a cookie law?", false, "- but personal data is still protected (APPI)");
```

## The regimes that matter (and their shapes)

- **EU/EEA — ePrivacy + GDPR**: strict prior opt-in for non-essential storage/access under the national transpositions of ePrivacy Art. 5(3). The strictest baseline; everything else is usually a variant of it.
- **UK — UK GDPR + PECR**: post-Brexit mirror of the EU regime, enforced by the ICO. Cookies still need prior consent (PECR survives). The UK has an EU adequacy arrangement, but its **duration was UNVERIFIED in the 2026-12-21 G1 re-check** (EUR-Lex fetch returned empty) — do not quote an expiry date; check the current Commission adequacy page.
- **Brazil — LGPD**: GDPR-inspired and enforced by the ANPD, but **consent is only one of ten legal bases** (Art. 7): consent, legal/regulatory obligation, public administration / public interest / research, vital interests, exercise of rights in proceedings, protection of life / physical safety / public health, health protection, legitimate interests (balanced against the data subject), protection of credit, and legal obligations of a legal entity. There is **no dedicated ePrivacy-style cookie opt-in rule**: cookie storage needs *a* lawful basis. Where consent is the chosen basis it must be free, informed, unambiguous and purpose-specific, and revocable; other bases (contract, legitimate interests) are fact-specific arguments, not a blanket cookie exemption. Do not teach "opt-in for most processing" or that ANPD guidance simply copies ePrivacy.
- **China — PIPL**: consent is **one of six lawful bases** (Art. 13): consent, contract performance, legal obligation, public interest / government duties, public-health emergency, and legitimate interests (only where it does not harm the individual's rights). **Separate consent** is required for sensitive personal information (Art. 28) and for cross-border transfers (Art. 38) — not a blanket rule for every non-essential processing. Cross-border transfers need separate consent plus one mechanism: a CAC security assessment, certification, a standard contract, or another CAC-specified measure. A CAC security assessment is mandatory for critical-information-infrastructure operators, for handlers of personal information of more than 1,000,000 individuals (or more than 100,000 sensitive-personal-information subjects) in the previous year, and in other CAC-specified circumstances. Exemptions (Art. 40) include transfers necessary for a contract at the individual's request, emergencies endangering life or property, news reporting in the public interest, and CAC-specified cases — encryption alone is not an exemption.
- **Canada — PIPEDA**: consent-based but lighter. Breach reporting is **not** for every breach: report to the OPC (and to affected individuals) only where the breach creates a **real risk of significant harm** to the individual (RSSIH), as soon as feasible and **generally within 72 hours of determining the breach**.
- **Australia — Privacy Act 1988**: the Australian Privacy Principles (APPs), no dedicated cookie law. Breach notification dates to the 2020 reforms; the 2024 amendments expanded regulator enforcement powers. The "online privacy code" is **not enacted law as of this snapshot** — code-making is prospective; check the OAIC's current status before teaching it as an amendment.
- **Switzerland — nFADP**, **South Korea — PIPA** (qualified: consent-based in structure but with Arts. 15–17 exceptions for contract, legal duty, public interest and legitimate interests — do not put Korea in a blanket prior-opt-in cookie class; sensitive and location data need separate consent), **Japan — APPI** (adequacy with EU), **Turkey — KVKK**, plus a long tail (Kenya DPA, Nigeria NDPA, India's DPDP Act 2023 rolling out).

## The three behavioral classes

1. **Prior opt-in (consent-gated)**: EU/EEA/UK — and Brazil *where consent is the chosen LGPD basis* (the LGPD has no dedicated cookie opt-in rule; other bases are fact-specific). Nothing non-essential fires before consent in the EU/EEA/UK.
2. **Opt-out with mandatory signals**: US states (GPC honored where a state's law recognizes it), and increasingly others recognizing universal opt-out.
3. **No specific cookie law / general data protection only**: much of the world — treat as opt-out-ish with transparency duties, but never assume "no law = no duties" (general data protection laws still apply to personal data). South Korea sits here for cookie purposes: PIPA is consent-based in structure but exception-heavy, so it is qualified, not a blanket opt-in class member.

## Geo-classification engineering

How a real CMP decides the regime, in order of reliability:
1. **IP geolocation** at the edge (server-side) — the standard. Geo-IP databases (MaxMind etc.) map IP → country. Accuracy limits: VPNs, mobile carriers, satellites.
2. **Browser-locale signals** (`Accept-Language`, `navigator.language`) — weak, spoofable, but useful as a tiebreaker.
3. **User-declared region** (shipping address, account country) — strong for logged-in commerce.
4. **Explicit user choice** — the banner itself can offer "I am in the EU" for edge cases; some CMPs use this for VPN users.

Design heuristic: **the strictest applicable regime wins when signals conflict** — as a conservative default, not a legal rule. Applicability is decided by GDPR Art. 3 (establishment / targeting) and the national ePrivacy transposition governing the storage act, not by which signal is loudest. If IP says US but language is de-DE and the account ships to Berlin, serving the EU ruleset is the safe engineering choice. False-strict is a UX cost; false-lenient is a fine — but over-restriction can itself cause problems (e.g. missing regime-specific duties such as notices or DSAR flows), so record this as a heuristic, not a statute.

## The GPP layer

The **Global Privacy Platform (IAB, core specification 1.0)** is the industry attempt to standardize all of this: one versioned container — a required header plus sections (IDs 1–27) — carrying the MSPA US National signal (section 7), per-state US sections (8–27), and TCF sections for Europe/Canada. The legacy 4-character USP survives only as the deprecated section 6 (`uspv1`), and GPC is a browser signal referenced as a subsection, not a section. A modern CMP emits GPP strings alongside TCF v2.4 for EU. Knowing when to emit which string is an adtech-adjacent skill covered in the AdTech track.

*Snapshot: regime descriptions checked 2026-12-21 (G1 re-verification, task #7). Adequacy durations (notably EU–UK) and fast-moving ANPD/OAIC guidance status were UNVERIFIED in that check — re-check the primary source before asserting them.*

@@quiz
A visitor's IP geolocates to Virginia but their browser language is de-DE and their account ships to Munich. A conservative CMP should:
* Apply the EU/EEA ruleset — strictest applicable regime wins on conflicting signals
- Apply US rules because IP is authoritative
- Show no banner at all
- Ask the user to pick a country in a survey
? Signal conflict resolution: as a conservative heuristic, default to the strictest regime. This is not a statute — applicability follows GDPR Art. 3 and the national ePrivacy transposition. False-strict costs UX; false-lenient costs fines.

@@quiz
Which regime still requires prior consent for non-essential cookies even after Brexit?
* UK — PECR survives alongside UK GDPR
- UK dropped all cookie rules post-Brexit
- Only Ireland requires it in the British Isles
- UK requires consent only for third-party cookies
? UK PECR retains the ePrivacy-style cookie consent requirement; the ICO enforces it.

@@quiz
Under China's PIPL, cross-border transfer of personal information generally requires:
* A CAC security assessment, certification, or a standard contract — plus separate consent
- Nothing extra if the data is encrypted
- Only a privacy policy page
- An EU SCC instead
? PIPL imposes its own transfer mechanisms (CAC assessment/certification/standard contract) plus separate consent for cross-border transfers (Art. 38) — separate consent is also required for sensitive personal information (Art. 28), but PIPL has other lawful bases (Art. 13), so separate consent is not a blanket rule for every processing. EU SCCs don't substitute.

@@quiz
Under Brazil's LGPD, consent for cookies is:
* One of ten legal bases (Art. 7) — when consent is chosen it must be free, informed, unambiguous and revocable; other bases are fact-specific
- The only lawful basis for any processing
- A dedicated ePrivacy-style cookie opt-in rule enforced by the ANPD
- Optional for first-party cookies
? The LGPD has no dedicated cookie opt-in rule. Consent is one of ten bases; where it is the chosen basis it must meet the Art. 7/8 conditions and be revocable, and other bases (contract, legitimate interests) must be argued case by case.

@@quiz
Under Canada's PIPEDA, a personal-information breach must be reported to the OPC generally within 72 hours when:
* The breach creates a real risk of significant harm to the individual
- Every breach, regardless of risk
- Only breaches involving financial data
- The breach is discovered by the regulator
? PIPEDA breach reporting is conditioned on a real risk of significant harm (RSSIH), generally within 72 hours of determining the breach. Not every breach is reportable.

@@drill
List the three behavioral classes of privacy regimes described in this lesson (prior opt-in / opt-out with signals / no specific cookie law), naming one jurisdiction for each.
= opt-in: EU, opt-out: California, general: no specific cookie law
= prior consent: EU/UK, opt-out: US states, general: much of the world
? Class 1 prior opt-in (EU/EEA/UK), class 2 opt-out+GPC (US states), class 3 general data protection only. Any reasonable jurisdiction mapping counts.

@@flashcards
ePrivacy baseline :: EU/EEA prior opt-in — the strictest class, everything else varies from it
UK PECR :: survives Brexit; ICO still enforces cookie consent; EU–UK adequacy duration UNVERIFIED (checked 2026-12-21)
LGPD :: Brazil — GDPR-inspired, ANPD enforces; consent is one of ten legal bases (Art. 7), no dedicated cookie opt-in rule
PIPL :: China — consent is one of six bases (Art. 13); separate consent for sensitive PI and cross-border transfers; CAC assessment thresholds apply
PIPEDA :: Canada — consent-aware; breach reporting only on real risk of significant harm, generally within 72h of determining the breach
Geo-IP :: the standard regime signal — IP → country, imperfect (VPNs)
Strictest-wins :: heuristic only — conflicting geo signals default to the strictest regime; applicability follows GDPR Art. 3 + national ePrivacy law, not a "strictest wins" statute
GPP :: IAB Global Privacy Platform 1.0 — required header + versioned sections 1–27 (7 USNat/MSPA, 8–27 per-state, 6 uspv1 deprecated); GPC is a browser signal, not a section

@@exercise Warm-up: Is this an opt-in jurisdiction?
Start with the smallest piece of the classifier: membership in the strict regime. Write `isOptInCountry(code)` that returns `true` only when `code` is one of `'DE'`, `'FR'`, `'UK'`, `'IE'`, `'NL'`.
@@starter
function isOptInCountry(code) {
  throw new Error("TODO: implement isOptInCountry");
}
@@tests
check(isOptInCountry("DE"), true, "DE is opt-in");
check(isOptInCountry("UK"), true, "UK is opt-in (PECR survives Brexit)");
check(isOptInCountry("US"), false, "US is opt-out, not opt-in");
check(isOptInCountry("JP"), false, "JP has no specific cookie law here");
check(isOptInCountry(""), false, "empty rejected");
@@hint
An allowlist array plus `.includes(code)`. The capstone grows this into a full 31-country set.
@@solution
function isOptInCountry(code) {
  return ["DE", "FR", "UK", "IE", "NL"].includes(code);
}
@@exercise Warm-up: Strictest wins
Teaching heuristic (not a legal rule — applicability follows GDPR Art. 3 and national ePrivacy law): when geo signals conflict, the strictest applicable regime wins. Regimes ranked strictest-first: `'opt-in'` > `'opt-out'` > `'general'`, and `null` (no signal) loses to everything. Write `strictest(a, b)` that returns the stricter of two regime strings (either may be `null`; `strictest(null, null)` is `null`).
@@starter
function strictest(a, b) {
  throw new Error("TODO: implement strictest");
}
@@tests
check(strictest("opt-in", "opt-out"), "opt-in", "opt-in beats opt-out");
check(strictest("opt-out", "opt-in"), "opt-in", "order of arguments does not matter");
check(strictest("opt-out", null), "opt-out", "null loses to a signal");
check(strictest("general", "opt-out"), "opt-out", "opt-out beats general");
check(strictest(null, null), null, "no signals = null");
check(strictest("general", "general"), "general", "equal regimes pass through");
@@hint
Rank regimes with an object like `{ "opt-in": 0, "opt-out": 1, "general": 2 }` (lower = stricter) and pick the lower rank; treat `null` as rank Infinity.
@@solution
function strictest(a, b) {
  const rank = { "opt-in": 0, "opt-out": 1, "general": 2 };
  const ra = a == null ? Infinity : rank[a];
  const rb = b == null ? Infinity : rank[b];
  if (ra === Infinity && rb === Infinity) return null;
  return ra <= rb ? a : b;
}
@@exercise Write a geo-regime classifier
Write `classifyRegime(signals)` returning `'opt-in'`, `'opt-out'`, or `'general'`. `signals` = `{ ipCountry: string, browserLang?: string, accountCountry?: string }`. Rules, in order: (1) if `ipCountry` is a 2-letter code in the EU/EEA/UK set `['DE','FR','IE','NL','BE','ES','IT','PT','PL','SE','DK','FI','NO','AT','CZ','GR','HU','RO','BG','HR','SI','SK','LT','LV','EE','CY','MT','LU','UK','IS','LI']` → `'opt-in'`. (2) Else if `ipCountry === 'US'`: if `accountCountry` is in that same EU/UK set, strictest-wins overrides to `'opt-in'`; otherwise → `'opt-out'`. (3) Any other `ipCountry` → `'general'`.
@@starter
function classifyRegime(signals) {
  throw new Error("TODO: classifyRegime");
}
@@tests
check(classifyRegime({ ipCountry: 'DE' }), 'opt-in', "DE opt-in");
check(classifyRegime({ ipCountry: 'UK' }), 'opt-in', "UK opt-in");
check(classifyRegime({ ipCountry: 'US' }), 'opt-out', "US opt-out");
check(classifyRegime({ ipCountry: 'JP' }), 'general', "JP general");
check(classifyRegime({ ipCountry: 'US', accountCountry: 'FR' }), 'opt-in', "strictest wins");
check(classifyRegime({ ipCountry: 'US', accountCountry: 'US' }), 'opt-out', "US account no override");
check(classifyRegime({ ipCountry: 'CA', browserLang: 'de-DE' }), 'general', "CA not EU");
@@hint
Build an EU/UK set, check membership first, then US, then default. Apply the accountCountry override only when ip is US.
@@solution
function classifyRegime(signals) {
  const euUk = new Set(['DE','FR','IE','NL','BE','ES','IT','PT','PL','SE','DK','FI','NO','AT','CZ','GR','HU','RO','BG','HR','SI','SK','LT','LV','EE','CY','MT','LU','UK','IS','LI']);
  const ip = (signals.ipCountry || '').toUpperCase();
  const acct = (signals.accountCountry || '').toUpperCase();
  if (euUk.has(ip)) return 'opt-in';
  if (ip === 'US') {
    if (euUk.has(acct)) return 'opt-in'; // strictest-wins
    return 'opt-out';
  }
  return 'general';
}

@@text
## Sources & check date

Checked **2026-12-21**. Regime descriptions from the statutes named in the lesson (GDPR/PECR, LGPD, PIPL, PIPEDA, Privacy Act 1988, Korea PIPA). Adequacy durations (notably EU–UK) and fast-moving ANPD/OAIC guidance status were **UNVERIFIED** in that check — re-check the primary source before asserting them.
