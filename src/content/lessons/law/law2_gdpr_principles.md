@@lesson law2_gdpr_principles Data Principles, DPIA, ROPA & Transfers
@@concepts gdpr, minimization, dpia, ropa, transfers

@@objectives
- Apply the GDPR Article 5 principles and the distinct retention figures (TCF 13-month cap, US 12-month re-ask, purpose-specific retention) without conflating them.
- Decide when a DPIA is mandatory, what a ROPA must contain, and run the legitimate-interests three-part test — including why it does not save most cookies.
- Apply the Chapter V transfer rules and the Article 9 special-categories regime to a CMP design.

@@text
Consent is the visible tip; the rest of GDPR is the architecture underneath it. A CMP engineer who only understands banners fails audits — the auditor's checklist starts long before the cookie dialog.

## Prerequisites
- Required: **law1_consent_legality** (Art. 4(11)/7 consent validity, ePrivacy Art. 5(3) storage gate). This lesson assumes you can already separate a *processing* basis from a *storage* gate — the LIA trap depends on it.
- Optional: web1–web5 (seeing what a tracker actually requests), and the sandbox's region lever, used in the forward link at the end.
- Nothing is locked: continue without law1, but re-read its "five conditions" section before the LIA worked example.

## Why it matters
A CMP that records consent but keeps the receipts with names and emails, fires an analytics cookie on a "legitimate interests" argument, or sends EU data to a US endpoint with no transfer mechanism passes the banner test and fails the audit. The failure is invisible in the banner: it shows up in the audit log, the ROPA, and the transfer register — which is why this lesson teaches the paper trail, not just the pop-up.

## Which rules apply, where, and to whom — scope first
GDPR rules are scoped before they are applied. Chapter II principles and Art. 9 apply to processing *in scope* under Art. 3 (establishment or targeting the EU). Chapter V transfers are triggered by an EEA *origin*: data moving from the EEA to a third country. The same US vendor endpoint can therefore be a Chapter V transfer for a Berlin visitor and a UK-GDPR transfer question for a London visitor — same URL, different governing regime. Do not export an EEA answer across a border, and do not treat "the vendor is US-based" as a transfer by itself: the origin of the data decides.

## Named misconceptions (corrected here, probed below)
- **"Legitimate interests saves cookies."** LI is a GDPR *processing* basis (Art. 6(1)(f)). It does not touch ePrivacy Art. 5(3), which governs the storage/access act. A perfect LIA never creates a cookie exemption.
- **"Consent covers transfers."** Consent is a lawful basis for processing; Chapter V separately requires adequacy, SCCs, BCRs or a derogation for EEA-origin data.
- **"12 months, 13 months, and retention are one clock."** Three different rules: US opt-out re-ask (≥12 months, California), TCF TC-string cap (13 months, current framework including TCF 2.4), and purpose-specific evidence retention (no universal period).
- **"Consent once = consent forever / Art. 9 is just another purpose."** Special-category data (health, religion, politics, and inferences from them) needs an Art. 9(2) condition — typically explicit consent. A vendor inferring health from browsing is not ordinary analytics.
- **"A DPIA is triggered by cookie count."** Art. 35 triggers on likely high risk — large-scale systematic monitoring or profiling, sensitive data — not on how many cookies a site has.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Data minimization applies to your own receipts.** A consent receipt needs a pseudonymous id — not the user's identity:

```javascript
const needed = ["consentId", "categories", "policyVersion", "timestamp"];
const notNeeded = ["email", "fullName", "ipAddress"];
console.log("collect:", needed.join(", "));
console.log("do NOT collect into the audit trail:", notNeeded.join(", "));
```

**2. Purpose limitation:** each purpose maps to distinct destinations, and a grant for one purpose does not authorize another:

```javascript
const destinations = { analytics: "analytics.example", marketing: "adexchange.example" };
function canRepurpose(fromPurpose, toPurpose) { return fromPurpose === toPurpose; }
console.log("analytics data for analytics?", canRepurpose("analytics", "analytics"));
console.log("feed analytics data into ad bidding?", canRepurpose("analytics", "marketing"));
```

**3. Transfers need a mechanism — consent is not one.** Consent is a lawful basis for *processing*; Chapter V governs *transfer*:

```javascript
function transferOk(mechanism) { return ["adequacy", "sccs", "bcrs", "derogation"].includes(mechanism); }
console.log("EU -> US endpoint with SCCs:", transferOk("sccs"));
console.log("EU -> US endpoint with nothing:", transferOk("none"));
```

**4. DPIA triggers on risk, not on cookie count:**

```javascript
function needsDPIA(processing) {
  return processing.systematicMonitoring || (processing.sensitiveData && processing.largeScaleProfiling);
}
console.log("cross-site profiling:", needsDPIA({ systematicMonitoring: true }));
console.log("'the site has 12 cookies':", needsDPIA({ cookieCount: 12 }), "<- not the trigger");
```

**5. Retention is a schedule, not a vibe.** `retentionMonths` comes from your purpose-specific policy/DPA schedule — there is no universal evidence-retention period, and it is a different clock from the US 12-month opt-out re-ask window and the 13-month TCF TC-string cap (see Storage limitation below):

```javascript
function expired(savedAt, now, retentionMonths) { return now - savedAt > retentionMonths * 30 * 24 * 3600 * 1000; }
const t = Date.now();
console.log("record 13 months old, illustrative 12-month policy schedule:", expired(t - 13 * 30 * 24 * 3600 * 1000, t, 12));
```

## The Art. 5 principles (and their engineering translations)

- **Lawfulness, fairness, transparency** → a privacy notice that says what trackers do, in plain language, *at the moment of collection*.
- **Purpose limitation** → each purpose toggle must map to a distinct downstream destination; you cannot collect "for analytics" and then feed ad bidding.
- **Data minimization** → the CMP itself must collect the minimum: a consent receipt needs categories, timestamp, version, and a pseudonymous id — not the user's name, email, or full IP unless legally required.
- **Storage limitation** → retention schedules for consent records. There is **no universal consent-evidence retention period**: keep evidence as long as the decision may be challenged, per your policy/DPA, and delete it when the purpose dies. Do not confuse evidence retention with two different clocks: (a) the US **12-month opt-out re-ask** window — California opt-outs only; honor the opt-out for at least 12 months before re-asking, and it is *not* consent expiry; (b) the **13-month maximum validity of a TCF TC string** (current framework, including TCF 2.4) — a TC string past 13 months is stale even if your own policy retention is longer. Neither duration — and no blanket multi-year period — sets how long you keep consent evidence.
- **Integrity & confidentiality** → consent records must be tamper-evident (hash chains, signed receipts) — see Lab 4's audit log.
- **Accountability (Art. 5(2), 24)** → *you* must be able to prove all of the above. This is the principle that turns engineering into evidence.

## ROPA (Art. 30) and DPIA (Art. 35)

**ROPA** — the Record of Processing Activities — is a mandatory register for organizations ≥250 employees (and for risky processing at any size). A CMP touches ROPA directly: every cookie category is a processing activity with purpose, legal basis, retention, and recipients. Your own tracker registry *is* a ROPA input.

**DPIA** — Data Protection Impact Assessment — is mandatory when processing is "high risk": large-scale profiling, systematic monitoring, sensitive data. A site-wide tracking stack with cross-site identifiers qualifies. The DPIA asks: necessity, proportionality, risks to data subjects, mitigations. A well-built CMP is the *mitigation* the DPIA points to — and the DPIA is the document that justifies your category structure.

## International transfers (Chapter V)

When a US-based analytics endpoint receives EU visitor data, that's a transfer requiring a mechanism: **SCCs** (Standard Contractual Clauses, 2021 version + the post-Schrems-II landscape), the **EU-US Data Privacy Framework** (adequacy decision for certified US companies, July 2023), or derogations. Engineering impact: your consent payload and any beacon must respect which endpoint region they go to — a CMP that "consents" EU users into a transfer without SCCs is a fine generator. The full treatment — Schrems II, transfer impact assessments, supplementary measures, and the DPF caveat — lives in the lesson **International Transfers: Schrems II, SCCs & Why CMPs Care** (law5).

## Legitimate interests — the three-part test (and why it doesn't save your cookies)

GDPR Art. 6(1)(f) lets you process personal data without consent on **legitimate interests** — but only after a documented **Legitimate Interests Assessment (LIA)**:

1. **Purpose test** — is there a real, legitimate interest? (Network security, fraud prevention, direct marketing to existing customers, service improvement.)
2. **Necessity test** — is *this processing* necessary for that interest? Could a less privacy-intrusive measure achieve the same outcome?
3. **Balancing test** — does the interest override the rights, freedoms and *reasonable expectations* of the data subjects? Weigh impact, safeguards, and whether people would expect it.

If any part fails, the basis fails. An undocumented LIA is no LIA — accountability (Art. 5(2)) means you must be able to *show* the assessment.

**The CMP-engineer trap:** LI is a GDPR *processing* basis. It does not touch ePrivacy Art. 5(3), which governs the *storage/access* act itself. The EDPB and CNIL have both rejected "we rely on legitimate interests for analytics cookies" — the storage still requires consent or the narrow strictly-necessary exemption. Where LI genuinely appears in adtech: inside the TCF, vendors record legitimate interests for purposes they're allowed to run without consent (e.g., purpose 1, basic ad delivery) — but that is a *vendor-level declaration within the TC string*, not a site-level banner bypass.

**Engineering translation:** your ROPA may legitimately list LI for some processing (security logs, fraud signals, B2B contact data) — but every cookie category in the banner still maps to consent or exemption. Keep the two systems separate, and never let a "legitimate interest" field in a CMP config silence a tracker.

## Special categories (Art. 9) & profiling

Special-category data (health, religion, politics…) needs an Art. 9(2) condition — typically *explicit* consent. Ad-tech implication: interest-based advertising profiles derived from special-category inference are radioactive; a serious CMP blocks sensitive-data inference entirely and audits vendor claims about it.

@@quiz
A CMP stores the visitor's email address inside the consent receipt "for identification." Which principle does this violate first?
* Data minimization
- Purpose limitation
- Storage limitation
- Integrity
? Minimization is the first failure: a consent receipt needs a pseudonymous id, not identity. Purpose limitation would bite if the email were *used* for another purpose, storage limitation if it were kept too long, and integrity concerns tampering — none of those is what "we collected identity we didn't need" describes. Collecting PII into the audit trail creates a second, unconsented processing purpose.

@@quiz
When is a DPIA mandatory?
* When processing is likely high risk — e.g., large-scale systematic monitoring or profiling
- Always, for any website with cookies
- Only after a breach occurs
- Only for government bodies
? Art. 35(3) triggers on high-risk processing: large-scale systematic monitoring or profiling, sensitive data, and similar named risks. "Always for any cookies" overstates it (a single first-party analytics cookie is not automatically high risk), a DPIA is prospective, not a post-breach remedy, and it binds controllers generally, not only government bodies.

@@quiz
EU visitor data sent to a US analytics endpoint without any transfer mechanism is:
* An unlawful transfer under GDPR Chapter V — needs SCCs or an adequacy framework (e.g., EU-US DPF)
- Fine, because consent covers transfers
- Fine if the endpoint is HTTPS
- Only a problem for governments
? Consent is a lawful basis for processing, not a transfer mechanism — Chapter V requires SCCs, adequacy, BCRs or a derogation on top. HTTPS secures the channel, not the destination's legal regime, and Chapter V binds controllers generally. The trap is treating "consented + encrypted" as "transferable".

@@quiz
A vendor claims "our analytics cookies run on legitimate interest, so no consent is needed." The correct engineering response is…
* Reject it — ePrivacy governs the storage/access act itself; LI is a GDPR processing basis and never overrides the consent requirement for non-essential cookies
- Accept it — legitimate interest covers everything GDPR allows
- Accept it, but only for EU-based vendors
- Accept it if the LIA exists — an LIA converts LI into a storage exemption
? Regulator position (EDPB/CNIL): the storage act requires consent or the narrow strictly-necessary exemption regardless of the processing basis. "Covers everything GDPR allows" confuses one basis with the whole law; vendor location does not change the ePrivacy gate; and even a perfect LIA validates a *processing* basis only — it never mints a storage exemption.

@@quiz
Which pairing of durations to rules is correct?
* US opt-out re-ask window ≥12 months (California only, not consent expiry); TCF TC-string maximum validity 13 months (current framework, including TCF 2.4); consent-evidence retention is purpose-specific, per policy/DPA
- Consent expires after 12 months everywhere, and evidence must be kept for a blanket multi-year period
- A TCF TC string stays valid for 12 months, then US opt-outs expire after 13 months
- Consent evidence is always kept for 13 months, and US opt-outs are never re-asked
? Three different clocks: 12 months is a US opt-out re-ask window, 13 months caps TCF TC-string validity, and evidence retention has no universal period — it follows purpose and policy/DPA. The wrong pairings swap the 12 and 13, turn an opt-out window into consent expiry, or invent a universal evidence period. Age alone does not expire EU/UK consent.

@@quiz
Jurisdiction selection: the same US analytics vendor receives data from a visitor in **Berlin** and from a visitor in **London**. Which regime governs the transfer question for each?
* Berlin: GDPR Chapter V (EEA origin). London: UK GDPR transfer rules (UK is a third country for the GDPR) — not Chapter V
- Both: GDPR Chapter V, because the vendor is US-based
- Neither: consent from the visitor makes the transfer lawful in both places
- Berlin: no rule (the vendor is a processor); London: Chapter V
? Chapter V is triggered by an EEA origin, so the Berlin flow needs an adequacy decision, SCCs, BCRs or a derogation. London is outside the EEA, so the UK GDPR's own transfer regime applies there — importing Chapter V into the UK flow, or exporting the EEA analysis to London, is the jurisdiction error. Processor status never removes the transfer analysis, and consent alone is not a transfer mechanism in either place.

@@quiz
A vendor's profile claims to infer a visitor's health condition from browsing history, and offers to sell those segments. For an EEA visitor, the correct response is:
* Block the inference — health is special-category data (Art. 9); ordinary consent/LI processing does not cover it, and Art. 9(2) conditions (typically explicit consent) plus purpose limitation bar this use
- Allow it — profiling is ordinary personal data once the cookie is consented
- Allow it if the vendor signs a DPA
- Allow it for first-party data only
? Special-category data needs an Art. 9(2) condition; inference from browsing does not escape that by being derived rather than collected. A consent for "analytics" is not explicit consent for health inference, a DPA allocates processor duties without creating an Art. 9 basis, and first-party status changes who sets the cookie, not what the data is. This is the Art. 9 trap law1's consent checklist does not catch on its own.

@@drill
Name the four transfer mechanisms a controller can rely on for sending EU personal data to a non-adequate country (hint: one is adequacy itself; the others come from Chapter V / the 2021 SCC package).
= adequacy decision, standard contractual clauses, binding corporate rules, derogations
= adequacy, SCCs, BCRs, derogations for specific situations
? The four: an adequacy decision (e.g., EU-US DPF), SCCs, Binding Corporate Rules, or narrow derogations (Art. 49). A list with only SCCs + derogations misses that adequacy and BCRs are independent routes, and "consent" is not a fifth mechanism — it is a processing basis, not a transfer mechanism.

@@drill
Name the three parts of a Legitimate Interests Assessment (LIA), in order.
= purpose test, necessity test, balancing test
= purpose, necessity, balancing
? Purpose (is there a real legitimate interest?), necessity (is this processing needed — any less intrusive alternative?), balancing (does the interest override data subjects' rights and reasonable expectations?). All three, documented, or the basis fails. Reciting the three words without documentation, or running purpose + balancing while skipping necessity, is the common failure — an undocumented LIA is no LIA under accountability (Art. 5(2)).

@@flashcards
Your CMP receipt collects the visitor's full email, IP and device model 'just in case'. Which principle condemns this, and where does it bite? :: Data minimisation: collect only what the purpose needs. It applies to the CMP's own receipts too — a receipt that hoards identifiers beyond categories, version, timestamp and id violates the principle it exists to evidence.
One 'analytics' toggle feeds a partner's ad network and a data broker. What principle is broken, and how should toggles map? :: Purpose limitation: a toggle must not feed destinations beyond its stated purpose. Map each purpose toggle to distinct, disclosed destinations; if a destination serves a different purpose, it needs its own toggle and its own consent.
A controller claims compliance but cannot produce a single record of what it does. Which principle makes evidence itself the job? :: Accountability: the controller must demonstrate compliance, not merely assert it. Records, receipts and documented decisions are the evidence that converts a claim into a demonstrable position.
A company must keep a register of purposes, bases and recipients. When is that register required, and what does it contain? :: A Record of Processing Activities is required for organisations with 250+ staff, or for smaller ones whose processing is risky, regular or large-scale. It records purposes, legal bases, recipients, transfers and retention — the map an auditor starts from.
Your tracking stack is high-risk processing. What documented assessment must precede it, and why? :: An impact assessment (DPIA, Art. 35) for high-risk processing. Tracking stacks qualify because they combine large-scale profiling with systematic monitoring; the DPIA forces the risk analysis before launch, not after a complaint.
After Schrems II, a team still routes third-country transfers through the old contract alone. What 2021 mechanism replaces that route, and what must accompany it? :: The 2021 Standard Contractual Clauses replace the old contract route for third-country transfers. Post-Schrems II they are valid only with a Transfer Impact Assessment and supplementary measures where the destination law is weak.
A US company self-certifies under the EU-US Data Privacy Framework since July 2023. What adequacy does that give it, and for whom? :: Certified US companies get adequacy for transfers under the July 2023 EU-US Data Privacy Framework — data flows without SCCs. It is certification-dependent: an uncertified US company has no such adequacy and needs another Chapter V mechanism.
Health data is collected for profiling and the team proposes ordinary consent. What condition applies, and what should you block? :: Special-category data (Art. 9) needs explicit consent or another Art. 9 condition — ordinary consent is not enough. For profiling on health data, block inference entirely unless a specific Art. 9 condition is documented.
A teammate wants legitimate interests for fingerprinting but has no documented assessment. What three tests must an LIA contain before any use? :: An LIA must test purpose, necessity (is there a less intrusive alternative?) and balancing (do the data subject's rights and reasonable expectations override the interest?). An undocumented LIA is no basis at all — the assessment is the basis's evidence.
The LIA is documented, so the team loads non-essential cookies on legitimate interests. Why does that still fail? :: GDPR legitimate interest never overrides ePrivacy Art. 5(3): the cookie storage/access act still needs consent or an exemption. The LIA can justify the processing, but the storage gate is a separate, prior control.
A teammate says EU consent expires after 12 months and should re-prompt everyone. What does 12 months actually govern? :: The 12-month figure is a US opt-out re-ask window (California): honour an opt-out for at least 12 months before re-asking. It is not EU/UK consent expiry — age alone does not invalidate an EU consent.
A TC string is 14 months old. What maximum validity applies, and what follows for the visitor? :: TCF TC strings have a 13-month maximum validity under the current framework (including TCF 2.4). Past 13 months the string is stale: re-consent and emit a fresh string, even if your own policy retention is longer.
A teammate proposes keeping all consent evidence for a blanket multi-year period 'to be safe'. Why is there no universal fixed period? :: Evidence retention is purpose-specific: keep it as long as the decision may be challenged, per policy/DPA, and delete it when the purpose dies. No universal fixed period exists — a blanket multi-year rule over-retains evidence and still may miss the real challenge window.
A vendor's headquarters is in London but the data leaves the EEA to its US parent. Why does Berlin versus London matter? :: Chapter V turns on data leaving the EEA, not on vendor headquarters. A Berlin visitor's data sent to a London vendor's US parent is a Chapter V transfer; the test is EEA origin and third-country destination, including remote access — not where the vendor is headquartered.

@@text
## Worked example — run one LIA before you code it
Trace this case by hand; the first exercise changes the facts. A site wants a third-party analytics cookie justified on legitimate interests: "measuring traffic helps us improve the service." Purpose? Real enough. Necessity? A first-party, cookieless counter would measure the same traffic without a third-party cookie — a less intrusive alternative exists, so necessity fails. Balancing never gets reached: one failed part fails the basis. And even if the LIA passed, the cookie storage still needs consent under ePrivacy Art. 5(3).

```javascript
// Worked trace — facts as the auditor sees them:
const analyticsCookie = {
  purposeLegitimate: true,   // improving the service is a real interest
  necessary: false,          // a first-party counter achieves the same goal
  lessIntrusiveAlternative: true,
  overridesRights: true,     // (never reached — necessity already failed)
  documented: true,
  storageAct: true,          // a cookie is a storage/access act
};
function liaTrace(f) {
  const failing = [];
  if (!f.purposeLegitimate) failing.push("purpose");
  if (!f.necessary || f.lessIntrusiveAlternative) failing.push("necessity");
  if (!f.overridesRights) failing.push("balancing");
  if (!f.documented) failing.push("documentation");
  if (f.storageAct) failing.push("eprivacy-storage"); // LIA never exempts storage
  return { basisValid: failing.length === 0, failing };
}
console.log(liaTrace(analyticsCookie));
// -> { basisValid: false, failing: ["necessity", "eprivacy-storage"] }
console.log(liaTrace({ purposeLegitimate: true, necessary: true, lessIntrusiveAlternative: false, overridesRights: true, documented: true, storageAct: false }));
// -> { basisValid: true, failing: [] }  — e.g. security logs, no cookie involved
```

The first exercise below uses the same shape but changes the load-bearing facts: a security log that passes necessity yet fails balancing, and a storage act whose LIA otherwise passes.

@@exercise Run the legitimate-interests assessment
Write `assessLIA(facts)` returning `{ basisValid: boolean, failing: string[] }`. `facts` is `{ purposeLegitimate, necessary, lessIntrusiveAlternative, overridesRights, documented, storageAct }`. Collect failing parts in this order: `"purpose"` when `!purposeLegitimate`; `"necessity"` when `!necessary || lessIntrusiveAlternative`; `"balancing"` when `!overridesRights`; `"documentation"` when `!documented`; and `"eprivacy-storage"` when `storageAct === true` (an LIA validates a *processing* basis only — it never exempts a storage/access act). `basisValid` is true only when `failing` is empty.
@@starter
function assessLIA(facts) {
  throw new Error("TODO: implement assessLIA");
}
@@tests
check(assessLIA({ purposeLegitimate: true, necessary: false, lessIntrusiveAlternative: true, overridesRights: true, documented: true, storageAct: true }), { basisValid: false, failing: ["necessity", "eprivacy-storage"] }, "analytics cookie: necessity fails and storage is not exempted");
check(assessLIA({ purposeLegitimate: true, necessary: true, lessIntrusiveAlternative: false, overridesRights: true, documented: true, storageAct: false }).basisValid, true, "documented security-log LIA passes");
check(assessLIA({ purposeLegitimate: true, necessary: true, lessIntrusiveAlternative: false, overridesRights: false, documented: true, storageAct: false }).failing, ["balancing"], "passing necessity but failing balancing still fails the basis");
check(assessLIA({ purposeLegitimate: false, necessary: true, lessIntrusiveAlternative: false, overridesRights: true, documented: true, storageAct: false }).failing, ["purpose"], "no legitimate interest = purpose fails");
check(assessLIA({ purposeLegitimate: true, necessary: true, lessIntrusiveAlternative: false, overridesRights: true, documented: false, storageAct: false }).failing, ["documentation"], "undocumented LIA is no LIA");
check(assessLIA({ purposeLegitimate: true, necessary: true, lessIntrusiveAlternative: false, overridesRights: true, documented: true, storageAct: true }).failing, ["eprivacy-storage"], "even a passing LIA does not exempt a cookie storage act");
check(assessLIA({ purposeLegitimate: false, necessary: false, lessIntrusiveAlternative: true, overridesRights: false, documented: false, storageAct: true }).failing, ["purpose", "necessity", "balancing", "documentation", "eprivacy-storage"], "all five failures collected in order, not stopped at the first");
@@hint
Tier 1 — concept: the LIA is a three-part test plus documentation, and it validates a processing basis only — a storage act is a separate ePrivacy question.
Tier 2 — approach: evaluate each part independently and append its name when it fails, in purpose → necessity → balancing → documentation order, then handle the storage-act flag last; necessity fails on either a non-necessary processing or a less intrusive alternative.
Tier 3 — code: push `"necessity"` when `!facts.necessary || facts.lessIntrusiveAlternative`; push `"eprivacy-storage"` when `facts.storageAct === true`; return `{ basisValid: failing.length === 0, failing }`.
@@solution
function assessLIA(facts) {
  const failing = [];
  if (!facts.purposeLegitimate) failing.push("purpose");
  if (!facts.necessary || facts.lessIntrusiveAlternative) failing.push("necessity");
  if (!facts.overridesRights) failing.push("balancing");
  if (!facts.documented) failing.push("documentation");
  if (facts.storageAct === true) failing.push("eprivacy-storage");
  return { basisValid: failing.length === 0, failing };
}
@@exercise Warm-up: Allowlist a legal basis
GDPR Art. 6 recognises exactly six lawful bases. Write `isAllowedBasis(basis)` that returns `true` only when `basis` is one of: `'consent'`, `'legitimate_interests'`, `'contract'`, `'legal_obligation'`, `'vital_interests'`, `'public_task'`.
@@starter
function isAllowedBasis(basis) {
  throw new Error("TODO: implement isAllowedBasis");
}
@@tests
check(isAllowedBasis("consent"), true, "consent is a legal basis");
check(isAllowedBasis("legitimate_interests"), true, "legitimate interests is a legal basis");
check(isAllowedBasis("vibes"), false, "unknown basis rejected");
check(isAllowedBasis(""), false, "empty string rejected");
check(isAllowedBasis("Consent"), false, "case matters — the register is exact");
check(isAllowedBasis("legitimate interest"), false, "singular form is not the Art. 6 term — exact strings only");
@@hint
Tier 1 — concept: lawful bases are a closed list of six Art. 6 terms; anything else, however plausible-sounding, is not a basis.
Tier 2 — approach: membership-test the input against the six exact strings, with no case folding or fuzzy matching.
Tier 3 — code: an array of the six strings plus `.includes(basis)`.
@@solution
function isAllowedBasis(basis) {
  return ["consent", "legitimate_interests", "contract", "legal_obligation", "vital_interests", "public_task"].includes(basis);
}
@@exercise Warm-up: Is this transfer legal?
Chapter V rule: a transfer mechanism must exist for non-EEA regions, but `'none'` is only acceptable when the data stays in the EEA. Write `transferOk(transfers)` where `transfers` is `{ mechanism, region }` — return `true` when the mechanism is one of `'adequacy'`, `'sccs'`, `'bcrs'`, `'derogation'`, OR when it is `'none'` and `region` is `'EU'` or `'EEA'`.
@@starter
function transferOk(transfers) {
  throw new Error("TODO: implement transferOk");
}
@@tests
check(transferOk({ mechanism: "sccs", region: "US" }), true, "SCCs cover US transfers");
check(transferOk({ mechanism: "none", region: "EU" }), true, "no transfer needed within the EEA (EU)");
check(transferOk({ mechanism: "none", region: "EEA" }), true, "EEA tag counts as intra-EEA, not a third country");
check(transferOk({ mechanism: "none", region: "US" }), false, "none + US is an unlawful transfer");
check(transferOk({ mechanism: "vibes", region: "EU" }), false, "unknown mechanism rejected even intra-EEA");
check(transferOk({ mechanism: "adequacy", region: "US" }), true, "adequacy (EU-US DPF) covers US");
@@hint
Tier 1 — concept: Chapter V is about data leaving the EEA; inside the EEA there is no transfer to mechanise, outside it a mechanism must exist.
Tier 2 — approach: two independent ways to pass — a real mechanism, or no mechanism with an intra-EEA region. Unknown mechanisms pass neither.
Tier 3 — code: `["adequacy","sccs","bcrs","derogation"].includes(mechanism) || (mechanism === "none" && (region === "EU" || region === "EEA"))`.
@@solution
function transferOk(transfers) {
  const mechs = ["adequacy", "sccs", "bcrs", "derogation"];
  return mechs.includes(transfers.mechanism) ||
    (transfers.mechanism === "none" && (transfers.region === "EU" || transfers.region === "EEA"));
}
@@exercise Write a ROPA row validator
Write `validateRopaRow(row)` returning `{ ok: boolean, missing: string[] }`. A valid ROPA row must have: `activity` (non-empty string), `purpose` (non-empty string), `legalBasis` (one of `'consent'`, `'legitimate_interests'`, `'contract'`, `'legal_obligation'`, `'vital_interests'`, `'public_task'`), `retention` (string describing the purpose-specific duration — a bare "13 months" copied from the TCF clock is a conflation, but the validator checks presence; the retention *basis* is a human judgment the row must carry), `recipients` (array, may be empty), `transfers` (object with `mechanism` being one of `'adequacy'`, `'sccs'`, `'bcrs'`, `'derogation'`, `'none'` — `'none'` is only allowed when `transfers.region === 'EU'` or `'EEA'`). Missing/invalid fields go into `missing` as the field names.
@@starter
function validateRopaRow(row) {
  throw new Error("TODO: validateRopaRow");
}
@@tests
const good = { activity: "analytics cookies", purpose: "measure traffic", legalBasis: "consent", retention: "until purpose ends (policy/DPA schedule)", recipients: ["GA"], transfers: { mechanism: "sccs", region: "US" } };
check(validateRopaRow(good).ok, true, "valid row");
check(validateRopaRow({ ...good, legalBasis: "vibes" }).missing.includes("legalBasis"), true, "bad basis flagged");
check(validateRopaRow({ ...good, retention: "" }).missing.includes("retention"), true, "empty retention flagged");
check(validateRopaRow({ ...good, transfers: { mechanism: "none", region: "US" } }).missing.includes("transfers"), true, "none+US flagged");
check(validateRopaRow({ ...good, transfers: { mechanism: "none", region: "EU" } }).ok, true, "none+EU ok");
check(validateRopaRow({ activity: "", purpose: "x", legalBasis: "consent", retention: "1y", recipients: [], transfers: { mechanism: "none", region: "EEA" } }).missing.includes("activity"), true, "empty activity flagged");
check(validateRopaRow({ ...good, recipients: "GA" }).missing.includes("recipients"), true, "recipients must be an array");
check(validateRopaRow({ ...good, purpose: "  " }).missing.includes("purpose"), true, "whitespace-only purpose flagged");
@@hint
Tier 1 — concept: a ROPA row is complete only when every Art. 30 field is present *and* the basis and transfer mechanism are from the closed lists.
Tier 2 — approach: build the missing list field by field; treat `transfers` as one field that fails as a whole when the mechanism is unknown or when `'none'` points outside the EEA.
Tier 3 — code: trim-check the string fields, `.includes` the two allowlists, and guard `row.transfers` for null before reading `mechanism`/`region`.
@@solution
function validateRopaRow(row) {
  const missing = [];
  const bases = ['consent', 'legitimate_interests', 'contract', 'legal_obligation', 'vital_interests', 'public_task'];
  const mechs = ['adequacy', 'sccs', 'bcrs', 'derogation', 'none'];
  if (typeof row.activity !== 'string' || !row.activity.trim()) missing.push('activity');
  if (typeof row.purpose !== 'string' || !row.purpose.trim()) missing.push('purpose');
  if (!bases.includes(row.legalBasis)) missing.push('legalBasis');
  if (typeof row.retention !== 'string' || !row.retention.trim()) missing.push('retention');
  if (!Array.isArray(row.recipients)) missing.push('recipients');
  const t = row.transfers;
  if (!t || !mechs.includes(t.mechanism) || (t.mechanism === 'none' && t.region !== 'EU' && t.region !== 'EEA')) missing.push('transfers');
  return { ok: missing.length === 0, missing };
}
@@exercise Decide when a DPIA is mandatory
The placeholder `needsDPIA({ highRisk: true })` in the opening block teaches nothing: `highRisk` is the conclusion, not the evidence. Write `needsDPIA(facts)` returning `true` only when a named Art. 35 trigger is present in `facts`: `systematicMonitoring === true`, or `sensitiveData === true && largeScaleProfiling === true`, or `otherHighRisk === true`. A bare `highRisk` flag, a cookie count, or a single ordinary analytics cookie does not trigger a DPIA.
@@starter
function needsDPIA(facts) {
  throw new Error("TODO: implement needsDPIA");
}
@@tests
check(needsDPIA({ systematicMonitoring: true }), true, "cross-site systematic monitoring triggers a DPIA");
check(needsDPIA({ sensitiveData: true, largeScaleProfiling: true }), true, "sensitive data at large scale triggers a DPIA");
check(needsDPIA({ sensitiveData: true, largeScaleProfiling: false }), false, "sensitive data alone, without large-scale profiling, is not the combined trigger");
check(needsDPIA({ otherHighRisk: true }), true, "a named other high-risk case triggers a DPIA");
check(needsDPIA({ highRisk: true }), false, "bare highRisk flag is a conclusion, not evidence — the placeholder this exercise replaces");
check(needsDPIA({ cookieCount: 12 }), false, "cookie count is not a DPIA trigger");
check(needsDPIA({}), false, "no triggers = no DPIA");
@@hint
Tier 1 — concept: Art. 35 triggers on likely high risk from named patterns — systematic monitoring, large-scale sensitive-data profiling — not on size or on a bare risk label.
Tier 2 — approach: test each named trigger separately; the sensitive-data trigger needs both halves (sensitive *and* large-scale), and ignore any other fields the caller passes.
Tier 3 — code: `return facts.systematicMonitoring === true || (facts.sensitiveData === true && facts.largeScaleProfiling === true) || facts.otherHighRisk === true;`
@@solution
function needsDPIA(facts) {
  return facts.systematicMonitoring === true ||
    (facts.sensitiveData === true && facts.largeScaleProfiling === true) ||
    facts.otherHighRisk === true;
}

@@text
## Try it, then Lab 2
Next: **Lab 2 — Anti-Dark-Pattern UI & Choice Symmetry** applies law1's consent-validity checklist to real banner UI. After that, **Lab 4 — State Persistence, Versioning & Audit Logs** turns the Art. 7(1) demonstration duty into versioned receipts — the audit log this lesson's integrity principle points at.

Sandbox check (exploratory, not credited): set the region to **EU**, leave consent unset, and open the Audit Log. Expected: the scan flags non-essential trackers firing before a decision and the receipt fields from opening block 1 are the ones an auditor can check. If the scan passes with pre-consent firing, re-read the Why-it-matters section — that is the failure this lesson exists to catch.

## Sources & check date

Checked **2026-12-21**. GDPR Arts. 5, 6, 9, 30, 35 and Chapter V; EDPB/CNIL positions on legitimate interests and ePrivacy storage as cited in the lesson. Fast-moving DPF and SCC guidance should be re-checked against the Commission and EDPB before asserting a current status.
