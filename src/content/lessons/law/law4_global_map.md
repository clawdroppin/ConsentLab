@@lesson law4_global_map Global Privacy Regimes & Geo-Logic
@@concepts global, geo, lgpd, pipl, pecr

@@objectives
- Classify global regimes by behaviour (prior consent, opt-out, registration, notice-only) and apply the qualifications for LGPD, PIPL, Canada (RSSIH-gated 72h), Australia, and Korea.
- Build a geo-regime classifier and state strictest-wins as a heuristic anchored in GDPR Article 3, not a universal rule.
- Place the GPP layer in the map without merging it with TCF or legacy USP.

@@text
A production CMP serves visitors from everywhere. The 2026 map contains many national and regional privacy laws, and the differences are behavioral: prior consent vs opt-out vs registration vs notice-only. Your geo-logic engine must classify a visitor into a regime and apply the right ruleset — without breaking for visitors from places with no specific cookie law.

## Prerequisites
- Required: **law1_consent_legality** (ePrivacy Art. 5(3), one-stop-shop) and **law3_us_state_laws** (opt-out, GPC phasing). This lesson reuses both: the US bucket is law3's subject, and the EU bucket is law1's.
- Optional: GPP/TCF signal details arrive in the AdTech track (adtech1) and Labs 8–9; this lesson places the layers, it does not decode them.
- Nothing is locked: continue without law1/law3, but treat the "opt-in" and "opt-out" labels as undefined until you have read those lessons.

## Why it matters
Geo-logic that answers "EU or not?" and defaults the rest to "no duties" fires cookies into Brazil, China and Korea under rules that do not exist there — or blocks a legitimate US flow under a consent gate the US does not impose. The failure is a wrong ruleset selected silently: the banner looks plausible, the requests look normal, and only a regime audit notices the mismatch. The classifier in this lesson is the decision that prevents it, which is why its signal order (IP first, language last) is taught as a reliability claim, not a preference.

## Which rule applies, where, and to whom — scope first
Three scope decisions precede any classification:

1. **The storage act's location.** ePrivacy-style prior consent is a national transposition question (law1): it governs storage/access for visitors in EU/EEA/UK jurisdictions. It is not a property of the website.
2. **The processing's legal basis.** Outside the EU/UK, "consent" is one basis among several — LGPD Art. 7 lists ten, PIPL Art. 13 lists six, Korea's PIPA Arts. 15–17 excepts contract, legal duty, public interest and legitimate interests. A visitor's jurisdiction changes *which bases exist*, not just the banner copy.
3. **The person and the data.** Separate-consent triggers are data-specific: PIPL sensitive personal information (Art. 28) and cross-border transfers (Art. 38); PIPA sensitive and location data. Classifying a country without asking what data and for whom is a half-answer.

"Strictest-wins" is a heuristic for *signal conflict* (IP says US, language says de-DE), never a legal rule: applicability follows GDPR Art. 3 and the national ePrivacy transposition. Serving the strictest ruleset is a conservative default — false-strict costs UX, false-lenient can cost fines — but over-restriction can itself miss regime-specific duties (notices, DSAR flows), so record it as a heuristic, not a statute.

## Named misconceptions (corrected here, probed below)
- **"Strictest-wins is the law."** No statute says that. It is a conflict heuristic; applicability is Art. 3 + national transposition.
- **"Consent is a universal basis."** In Brazil and China consent is one of ten/six bases; in Korea, exceptions swallow much cookie processing. Only the EU/EEA/UK model is consent-gated for non-essential storage.
- **"No specific cookie law = no duties."** General data-protection law (APPI in Japan, Privacy Act in Australia, LGPD/PIPL themselves) still applies to personal data. "General" is a cookie-law statement, not a no-law statement.
- **"Korea is blanket prior opt-in."** PIPA is consent-structured but exception-heavy (Arts. 15–17); sensitive and location data need separate consent. Qualified, not blanket.
- **"Australia's online privacy code is law."** As of this snapshot it is prospective code-making, not enacted law — check the OAIC before teaching it as an amendment.
- **"GPP, TCF and USP are interchangeable."** GPP is a versioned container (header + sections 1–27); TCF carries EEA purposes; the USP survives only as deprecated GPP section 6. GPC is a browser signal, not a section.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Classify a visitor into a regime** — the core of geo-logic. Note the scope: this returns a *cookie-law behaviour* class, not "does any law apply":

```javascript
function regimeOf(country) {
  if (["DE", "FR", "NL", "UK"].includes(country)) return "opt-in (national ePrivacy transposition)";
  if (country === "US") return "opt-out (state law, law3)";
  return "general — no specific cookie law; general data-protection law still applies (e.g. APPI in JP)";
}
console.log(regimeOf("DE"), "|", regimeOf("US"), "|", regimeOf("JP"));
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
console.log("conflict? IP outranks locale; apply the strictest applicable regime, not the loudest signal.");
```

**4. GPP sections carry different laws.** Knowing *which section* a signal lives in is the difference between a working opt-out and an incident:

```javascript
const gpp = { header: { type: 3, version: 1 }, sections: { 7: "usnat (MSPA, single national signal)", 8: "usca", 10: "usco" } };
console.log("USNat (7) is one MSPA signal; per-state opt-outs live in sections 8–27:", Object.keys(gpp.sections));
console.log("TCF strings carry EEA purposes; GPP carries US state law — emit the right one per regime. GPC is a browser signal, not a section.");
```

**5. "No specific cookie law" is not "no duties."** General data protection laws still apply to personal data — each with its own trigger:

```javascript
function generalDuties(country) {
  if (country === "JP") return "APPI: notice/consent duties for personal data (no cookie-specific gate in this model)";
  if (country === "AU") return "Privacy Act APPs: notice and consent duties; no dedicated cookie law";
  return "general data-protection duties apply — check the local statute, do not assume 'no law'";
}
console.log("Japan has a cookie law?", false, "— but:", generalDuties("JP"));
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
? Signal conflict resolution: as a conservative heuristic, default to the strictest regime. This is not a statute — applicability follows GDPR Art. 3 and the national ePrivacy transposition. "IP is authoritative" ignores the account signal that outranks IP for logged-in commerce; "no banner" abandons both regimes' duties; a survey asks the visitor to resolve a question the signals already answer. False-strict costs UX; false-lenient costs fines.

@@quiz
Which regime still requires prior consent for non-essential cookies even after Brexit?
* UK — PECR survives alongside UK GDPR
- UK dropped all cookie rules post-Brexit
- Only Ireland requires it in the British Isles
- UK requires consent only for third-party cookies
? UK PECR retains the ePrivacy-style cookie consent requirement; the ICO enforces it. Brexit changed the UK's relationship to EU law, not its cookie rule — "dropped all cookie rules" confuses the UK GDPR's divergence with PECR's survival. Ireland's rule applies to Irish visitors, not British-Isles visitors generally, and PECR covers first-party storage too, not third-party cookies only.

@@quiz
Under China's PIPL, cross-border transfer of personal information generally requires:
* A CAC security assessment, certification, or a standard contract — plus separate consent
- Nothing extra if the data is encrypted
- Only a privacy policy page
- An EU SCC instead
? PIPL imposes its own transfer mechanisms (CAC assessment/certification/standard contract) plus separate consent for cross-border transfers (Art. 38) — separate consent is also required for sensitive personal information (Art. 28), but PIPL has other lawful bases (Art. 13), so separate consent is not a blanket rule for every processing. Encryption alone is not an exemption (Art. 40 exemptions are narrower), a privacy policy is not a transfer mechanism, and EU SCCs do not substitute for CAC measures.

@@quiz
Under Brazil's LGPD, consent for cookies is:
* One of ten legal bases (Art. 7) — when consent is chosen it must be free, informed, unambiguous and revocable; other bases are fact-specific
- The only lawful basis for any processing
- A dedicated ePrivacy-style cookie opt-in rule enforced by the ANPD
- Optional for first-party cookies
? The LGPD has no dedicated cookie opt-in rule. Consent is one of ten bases; where it is the chosen basis it must meet the Art. 7/8 conditions and be revocable, and other bases (contract, legitimate interests) must be argued case by case. "Only basis" and "dedicated ePrivacy rule" both import the EU model; first-party status does not exempt storage — the basis question applies regardless of party.

@@quiz
Under Canada's PIPEDA, a personal-information breach must be reported to the OPC generally within 72 hours when:
* The breach creates a real risk of significant harm to the individual
- Every breach, regardless of risk
- Only breaches involving financial data
- The breach is discovered by the regulator
? PIPEDA breach reporting is conditioned on a real risk of significant harm (RSSIH), generally within 72 hours of determining the breach. Not every breach is reportable — "every breach" ignores the RSSIH gate; financial data is one example of harm, not the test; and the clock runs from determination, not from regulator discovery.

@@quiz
Jurisdiction selection: a Korean visitor's site wants to set a **location-tracking** cookie and an **analytics** cookie. Which treatment is correct?
* Location data needs separate consent under PIPA; the analytics cookie is qualified by Arts. 15–17 exceptions (e.g. legitimate interests) and is not blanket prior opt-in
- Both need prior consent — Korea is a blanket opt-in regime
- Neither needs anything — Korea has no data-protection law
- Location needs consent, but analytics needs a CAC security assessment
? PIPA is consent-structured but exception-heavy: Arts. 15–17 permit processing without consent for contract, legal duty, public interest and legitimate interests, so analytics is fact-specific, not automatic opt-in. Sensitive and location data are the exception to the exceptions — separate consent applies there. Korea has a full data-protection statute (PIPA), and CAC assessments are a China PIPL transfer mechanism, not a Korean one.

@@quiz
Jurisdiction selection: an Australian visitor is asked about a data breach affecting their account. What does the Privacy Act require?
* Notify the OAIC and the individual where the breach is likely to result in serious harm (as the 2020 reforms framed it) — there is no dedicated cookie consent gate to apply instead
- Prior consent for the breach notification, like an EU cookie
- Nothing — Australia has no breach-notification duty
- Report every breach within 72 hours, like Canada
? Australia's Privacy Act has breach notification (2020 reforms, expanded enforcement in 2024) but no dedicated cookie law, so the cookie question and the breach question live in different regimes. The 72-hour RSSIH rule is Canada's PIPEDA, not Australia's; and breach notification is a duty, not a consent event. The "online privacy code" is prospective — do not cite it as enacted law.

@@drill
List the three behavioral classes of privacy regimes described in this lesson (prior opt-in / opt-out with signals / no specific cookie law), naming one jurisdiction for each — and name one qualification that breaks a naive mapping.
= opt-in: EU, opt-out: California, general: no specific cookie law; qualification: Brazil consent is one of ten bases, Korea is exception-heavy
= prior consent: EU/UK, opt-out: US states, general: much of the world; qualification: LGPD/PIPA exceptions mean "general" is not "no duties"
? Class 1 prior opt-in (EU/EEA/UK), class 2 opt-out+GPC (US states), class 3 general data protection only. A mapping that puts Brazil or Korea unqualifiedly in class 1, or that treats class 3 as "no duties" (Japan APPI, Australia APPs apply), has missed the qualifications this lesson exists to teach — a mapping that does not match the jurisdiction to the class's defining behaviour is wrong, even if it names real countries.

@@flashcards
EU/EEA prior opt-in is the strictest class of cookie regime. How do other regimes vary from that baseline? :: EU/EEA prior opt-in is the strictest class; everything else varies from it — US opt-out, Japan notice-first, Brazil's ten-basis model, Korea's consent-structured rules with exceptions. The baseline tells you the strict end, not a universal rule.
After Brexit, does UK cookie consent survive, who enforces it, and was the EU-UK adequacy duration verified at the last check? :: UK cookie consent survives Brexit and the ICO still enforces it. The EU-UK adequacy duration was UNVERIFIED in the 2026-12-21 G1 re-check — do not quote an expiry date; teach the prior opt-in rule and flag the duration as unverified.
A Brazilian site chooses consent as one of ten LGPD bases. Is there a dedicated cookie opt-in rule, and who enforces the law? :: Brazil has no dedicated ePrivacy-style cookie opt-in rule; consent is one of ten legal bases (Art. 7) enforced by the ANPD. Where consent is chosen it must be free, informed, unambiguous, purpose-specific and revocable — other bases are fact-specific.
A Chinese site processes sensitive personal information and transfers it abroad. What separate consents and CAC thresholds apply? :: China (PIPL): consent is one of six bases (Art. 13), with separate consent for sensitive PI and for cross-border transfers, plus CAC assessment thresholds for transfers. The separateness is the point — one generic consent does not cover either.
A Canadian breach is determined, but harm is not yet real. When must breach reporting happen, and what risk test applies? :: Canada is consent-aware: breach reporting is required only on real risk of significant harm, generally within 72 hours of determining the breach. No real risk of significant harm means no report — the risk test, not the incident alone, triggers the duty.
An Australian site has no dedicated cookie law. What APPs, breach notification and online privacy code status apply? :: Australia relies on the Privacy Act's APPs with no dedicated cookie law; breach notification applies since 2020, and the online privacy code was not enacted as of the snapshot. Do not import an EU-style cookie banner duty that Australian law does not impose.
A Korean site treats PIPA as blanket opt-in for sensitive and location data. What exceptions and separate consents qualify that? :: PIPA is consent-structured with Arts. 15-17 exceptions, and separate consent is required for sensitive and location data. 'Blanket opt-in' overstates it: exceptions qualify the general rule, while sensitive/location data keep their separate-consent requirement.
Your engine assigns regimes by IP address. What is the standard signal, and why is it imperfect with VPNs? :: IP address to country is the standard regime signal, but VPNs, proxies and travel make it imperfect. Treat it as a starting heuristic, default sensibly when signals conflict, and do not present geo-IP as proof of a visitor's legal residence.
Geo signals conflict, so you default to the strictest regime. Is 'strictest wins' a statute, or only a heuristic? :: 'Strictest wins' is a heuristic only, used when geo signals conflict. Applicability follows GDPR Art. 3 and national ePrivacy law, not a 'strictest wins' statute — over-restriction is a policy choice, not a legal duty.
You must emit one required header with versioned sections 1-27, including USNat, per-state and deprecated uspv1 sections. Which platform, and is GPC a section? :: The IAB Global Privacy Platform 1.0: a required header plus versioned sections 1-27 (7 USNat/MSPA, 8-27 per-state, 6 uspv1 deprecated). GPC is a browser signal, not a GPP section — emitting it as a section would corrupt the string.

@@text
## Worked example — decide per regime, not per country label
The country name alone never decides. Trace these four facts; the exercises below change one load-bearing fact each.

1. **Brazil, analytics cookie, basis = contract.** LGPD has no cookie opt-in rule; contract is one of ten Art. 7 bases. The cookie may fire under a properly argued contract basis — it is *not* "opt-in for most processing", and consent is not the only option.
2. **China, cross-border transfer of ordinary personal information.** Separate consent (Art. 38) *plus* a CAC mechanism (security assessment, certification, or standard contract). Encryption alone does not exempt it.
3. **Korea, location cookie.** Sensitive/location data need separate consent — the Arts. 15–17 exceptions do not swallow this one.
4. **Australia, analytics cookie.** No dedicated cookie law; the Privacy Act APPs still impose notice/consent duties for personal information. "General" is not "nothing".

```javascript
// Worked trace: the decision needs jurisdiction x data x purpose, not a label.
function decide({ jurisdiction, dataKind, basis }) {
  if (jurisdiction === "BR" && basis === "contract") return "allowed under LGPD Art. 7 contract basis — no cookie opt-in rule";
  if (jurisdiction === "CN" && dataKind === "cross-border") return "separate consent (Art. 38) + CAC mechanism required";
  if (jurisdiction === "KR" && dataKind === "location") return "separate consent for location data (PIPA)";
  if (jurisdiction === "AU") return "no dedicated cookie law; Privacy Act APPs duties still apply";
  return "decide on the local basis — country label alone is not a rule";
}
console.log(decide({ jurisdiction: "BR", dataKind: "analytics", basis: "contract" }));
console.log(decide({ jurisdiction: "CN", dataKind: "cross-border", basis: "consent" }));
console.log(decide({ jurisdiction: "KR", dataKind: "location", basis: "legitimate interests" }));
```

The classifier exercise below keeps only the *signal* problem (which regime class?), and the GPP exercise keeps only the *layer* problem — each deliberately drops the data/purpose dimension so you can see what a signal-only answer cannot decide.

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
check(isOptInCountry("BR"), false, "Brazil has no dedicated cookie opt-in rule — consent is one of ten bases");
check(isOptInCountry(""), false, "empty rejected");
@@hint
Tier 1 — concept: opt-in membership is a closed set of national transpositions in this model; Brazil's LGPD and Japan's APPI are not members even though they regulate personal data.
Tier 2 — approach: membership-test against the five exact codes.
Tier 3 — code: `["DE","FR","UK","IE","NL"].includes(code)`.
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
check(strictest(null, "general"), "general", "a general signal still beats no signal");
@@hint
Tier 1 — concept: strictest-wins is a conflict heuristic ranked opt-in > opt-out > general, with "no signal" weaker than any signal.
Tier 2 — approach: assign each regime a rank (lower = stricter), treat `null` as weakest, and pick the lower rank; if both are `null`, the result is `null`.
Tier 3 — code: rank object `{"opt-in": 0, "opt-out": 1, "general": 2}`, `null` → `Infinity`, return `ra <= rb ? a : b` unless both are `Infinity`.
@@solution
function strictest(a, b) {
  const rank = { "opt-in": 0, "opt-out": 1, "general": 2 };
  const ra = a == null ? Infinity : rank[a];
  const rb = b == null ? Infinity : rank[b];
  if (ra === Infinity && rb === Infinity) return null;
  return ra <= rb ? a : b;
}
@@exercise Write a geo-regime classifier
Write `classifyRegime(signals)` returning `'opt-in'`, `'opt-out'`, or `'general'`. `signals` = `{ ipCountry?: string, browserLang?: string, accountCountry?: string }`. Rules, in reliability order: (1) if `ipCountry` is a 2-letter code in the EU/EEA/UK set `['DE','FR','IE','NL','BE','ES','IT','PT','PL','SE','DK','FI','NO','AT','CZ','GR','HU','RO','BG','HR','SI','SK','LT','LV','EE','CY','MT','LU','UK','IS','LI']` → `'opt-in'`. (2) Else if `ipCountry === 'US'`: if `accountCountry` is in that same EU/UK set, strictest-wins overrides to `'opt-in'`; otherwise → `'opt-out'` (browser language alone never overrides IP). (3) Else if there is no `ipCountry` at all, derive from `browserLang`'s primary subtag: `de`/`fr`/`it`/`es`/`nl`/`pl`/`se`/`dk`/`fi`/`pt` → `'opt-in'`; `en-US` → `'opt-out'`; any other or missing language → `'general'`. (4) Any other `ipCountry` → `'general'` (IP outranks language: a `de-DE` browser in Canada is still general).
@@starter
function classifyRegime(signals) {
  throw new Error("TODO: classifyRegime");
}
@@tests
check(classifyRegime({ ipCountry: 'DE' }), 'opt-in', "DE opt-in");
check(classifyRegime({ ipCountry: 'UK' }), 'opt-in', "UK opt-in");
check(classifyRegime({ ipCountry: 'US' }), 'opt-out', "US opt-out");
check(classifyRegime({ ipCountry: 'JP' }), 'general', "JP general (APPI applies — general is not no-law)");
check(classifyRegime({ ipCountry: 'US', accountCountry: 'FR' }), 'opt-in', "strictest wins: US IP + FR account = opt-in");
check(classifyRegime({ ipCountry: 'US', accountCountry: 'US' }), 'opt-out', "US account no override");
check(classifyRegime({ ipCountry: 'CA', browserLang: 'de-DE' }), 'general', "CA + de-DE: IP outranks language — locale is weakest signal");
check(classifyRegime({ ipCountry: 'US', browserLang: 'de-DE' }), 'opt-out', "US IP + de-DE alone: language does not override IP");
check(classifyRegime({ browserLang: 'de-DE' }), 'opt-in', "no IP: de-DE derives opt-in from language");
check(classifyRegime({ browserLang: 'en-US' }), 'opt-out', "no IP: en-US derives opt-out");
check(classifyRegime({ browserLang: 'ja-JP' }), 'general', "no IP: ja-JP derives general");
check(classifyRegime({}), 'general', "no signals at all = general, never crash");
check(classifyRegime({ ipCountry: 'BR' }), 'general', "BR is general for cookie-law behaviour — LGPD basis question is separate");
@@hint
Tier 1 — concept: signals rank IP > account > locale; the EU/UK set is opt-in, US is opt-out, everything else with an IP is general — language only fills a missing IP.
Tier 2 — approach: check IP membership first, then the US account override, then — only when IP is absent — derive from the language subtag; keep a general fallthrough.
Tier 3 — code: build the EU/UK `Set`; for the language fallback split `browserLang` on `-` and match the primary subtag against the EU-language and `en-US` cases.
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
  if (!ip) {
    const lang = (signals.browserLang || '').toLowerCase();
    const primary = lang.split('-')[0];
    if (['de', 'fr', 'it', 'es', 'nl', 'pl', 'se', 'dk', 'fi', 'pt'].includes(primary)) return 'opt-in';
    if (lang === 'en-us') return 'opt-out';
    return 'general';
  }
  return 'general';
}
@@exercise Place a GPP section in the map
GPP is a versioned container: header + sections 1–27. Write `gppSectionKind(sectionId)` returning `"usnat"` for section `7` (MSPA, single national signal), `"per-state"` for sections `8` through `27` inclusive, `"deprecated-usp"` for section `6` (legacy USP, `uspv1`), and `"other"` for everything else (including TCF sections, `null`, and non-numeric ids). GPC is a browser signal, not a section — do not invent a kind for it.
@@starter
function gppSectionKind(sectionId) {
  throw new Error("TODO: implement gppSectionKind");
}
@@tests
check(gppSectionKind(7), "usnat", "section 7 = USNat MSPA signal");
check(gppSectionKind(8), "per-state", "section 8 = first per-state section (usca)");
check(gppSectionKind(27), "per-state", "section 27 = last per-state section");
check(gppSectionKind(6), "deprecated-usp", "section 6 = legacy USP, deprecated");
check(gppSectionKind(2), "other", "TCF/other sections are not US opt-out signals");
check(gppSectionKind(28), "other", "section 28 is outside the 1–27 container");
check(gppSectionKind(null), "other", "null is not a section");
check(gppSectionKind("7"), "other", "string id rejected — sections are numeric in this model");
@@hint
Tier 1 — concept: section number determines which law a GPP signal carries — 7 is the national signal, 8–27 are per-state, 6 is the deprecated USP, and GPC is not a section at all.
Tier 2 — approach: test the singletons (7 and 6) first, then the inclusive per-state range, and fall through to "other" for anything non-numeric or out of range.
Tier 3 — code: guard `typeof sectionId !== "number"` first; then `sectionId === 7`, `sectionId >= 8 && sectionId <= 27`, `sectionId === 6`, else `"other"`.
@@solution
function gppSectionKind(sectionId) {
  if (typeof sectionId !== "number") return "other";
  if (sectionId === 7) return "usnat";
  if (sectionId >= 8 && sectionId <= 27) return "per-state";
  if (sectionId === 6) return "deprecated-usp";
  return "other";
}

@@text
## Try it, then Lab 5 and Lab 11
Next: **law5 — International Transfers: Schrems II, SCCs & Why CMPs Care** (Chapter V for EEA-origin data), then **Lab 5 — Regional Geo-Logic: Opt-In vs Opt-Out** builds the classifier this lesson reasoned about. After law5, **Lab 11 — Global Regime Scenario Audit** audits scenarios across these regimes — the graded version of the worked example above.

Sandbox check (exploratory, not credited): set the region to **EU** and leave consent unset — expected: BLOCKED. Switch to **US** — expected: FIRED / COOKIELESS PING. The sandbox models the EU/US cookie-law split only; it does not simulate LGPD, PIPL or PIPA bases. Do not read its US behaviour as evidence about Brazil or Korea.

## Sources & check date

Checked **2026-12-21**. Regime descriptions from the statutes named in the lesson (GDPR/PECR, LGPD, PIPL, PIPEDA, Privacy Act 1988, Korea PIPA). Adequacy durations (notably EU–UK) and fast-moving ANPD/OAIC guidance status were **UNVERIFIED** in that check — re-check the primary source before asserting them.
