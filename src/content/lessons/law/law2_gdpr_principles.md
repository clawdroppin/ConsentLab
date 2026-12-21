@@lesson law2_gdpr_principles Data Principles, DPIA, ROPA & Transfers
@@concepts gdpr, minimization, dpia, ropa, transfers

@@objectives
- Apply the GDPR Article 5 principles and the distinct retention figures (TCF 13-month cap, US 12-month re-ask, purpose-specific retention) without conflating them.
- Decide when a DPIA is mandatory, what a ROPA must contain, and run the legitimate-interests three-part test — including why it does not save most cookies.
- Apply the Chapter V transfer rules and the Article 9 special-categories regime to a CMP design.

@@text
Consent is the visible tip; the rest of GDPR is the architecture underneath it. A CMP engineer who only understands banners fails audits — the auditor's checklist starts long before the cookie dialog.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Data minimization applies to your own receipts.** A consent receipt needs a pseudonymous id — not the user's identity:

```javascript
const needed = ["consentId", "categories", "policyVersion", "timestamp"];
const notNeeded = ["email", "fullName", "ipAddress"];
console.log("collect:", needed.join(", "));
console.log("do NOT collect into the audit trail:", notNeeded.join(", "));
```

**2. Purpose limitation:** each purpose toggle maps to distinct destinations. No repurposing:

```javascript
const destinations = { analytics: "analytics.example", marketing: "adexchange.example" };
function canRepurpose() { return false; } // purpose limitation is absolute
console.log("feed analytics data into ad bidding?", canRepurpose());
```

**3. Transfers need a mechanism — consent is not one.** Consent is a lawful basis for *processing*; Chapter V governs *transfer*:

```javascript
function transferOk(mechanism) { return ["adequacy", "sccs", "bcrs", "derogation"].includes(mechanism); }
console.log("EU -> US endpoint with SCCs:", transferOk("sccs"));
console.log("EU -> US endpoint with nothing:", transferOk("none"));
```

**4. DPIA triggers on risk, not on cookie count:**

```javascript
function needsDPIA(processing) { return processing.highRisk; }
console.log("cross-site profiling:", needsDPIA({ highRisk: true }));
console.log("'the site has 12 cookies':", needsDPIA({ highRisk: false }), "<- not the trigger");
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
- **Storage limitation** → retention schedules for consent records. There is **no universal consent-evidence retention period**: keep evidence as long as the decision may be challenged, per your policy/DPA, and delete it when the purpose dies. Do not confuse evidence retention with two different clocks: (a) the US **12-month opt-out re-ask** window — California opt-outs only; honor the opt-out for at least 12 months before re-asking, and it is *not* consent expiry; (b) the **13-month maximum validity of a TCF TC string** (TCF 2.2 only) — a TC string past 13 months is stale even if your own policy retention is longer. Neither duration — and no blanket multi-year period — sets how long you keep consent evidence.
- **Integrity & confidentiality** → consent records must be tamper-evident (hash chains, signed receipts) — see Lab 's audit log.
- **Accountability (Art. 5(2), 24)** → *you* must be able to prove all of the above. This is the principle that turns engineering into evidence.

## ROPA (Art. 30) and DPIA (Art. 35)

**ROPA** — the Record of Processing Activities — is a mandatory register for organizations ≥250 employees (and for risky processing at any size). A CMP touches ROPA directly: every cookie category is a processing activity with purpose, legal basis, retention, and recipients. Your Lab  tracker registry *is* a ROPA input.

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
? Minimization: a consent receipt needs a pseudonymous id, not identity. Collecting PII into the audit trail creates a second, unconsented processing purpose.

@@quiz
When is a DPIA mandatory?
* When processing is likely high risk — e.g., large-scale systematic monitoring or profiling
- Always, for any website with cookies
- Only after a breach occurs
- Only for government bodies
? Art. 35(3): high-risk processing triggers a DPIA. A cross-site tracking stack typically qualifies as systematic monitoring.

@@quiz
EU visitor data sent to a US analytics endpoint without any transfer mechanism is:
* An unlawful transfer under GDPR Chapter V — needs SCCs or an adequacy framework (e.g., EU-US DPF)
- Fine, because consent covers transfers
- Fine if the endpoint is HTTPS
- Only a problem for governments
? Consent is a lawful basis for processing, not a transfer mechanism. Transfers need SCCs/adequacy/derogations on top.

@@quiz
A vendor claims "our analytics cookies run on legitimate interest, so no consent is needed." The correct engineering response is…
* Reject it — ePrivacy governs the storage/access act itself; LI is a GDPR processing basis and never overrides the consent requirement for non-essential cookies
- Accept it — legitimate interest covers everything GDPR allows
- Accept it, but only for EU-based vendors
- Accept it if the LIA exists — an LIA converts LI into a storage exemption
? Regulator position (EDPB/CNIL): the storage act requires consent or the narrow strictly-necessary exemption regardless of the processing basis. Even a perfect LIA does not create an ePrivacy exemption.

@@quiz
Which pairing of durations to rules is correct?
* US opt-out re-ask window ≥12 months (California only, not consent expiry); TCF TC-string maximum validity 13 months (TCF 2.2 only); consent-evidence retention is purpose-specific, per policy/DPA
- Consent expires after 12 months everywhere, and evidence must be kept for a blanket multi-year period
- A TCF TC string stays valid for 12 months, then US opt-outs expire after 13 months
- Consent evidence is always kept for 13 months, and US opt-outs are never re-asked
? Three different clocks: 12 months is a US opt-out re-ask window, 13 months caps TCF TC-string validity, and evidence retention has no universal period — it follows purpose and policy/DPA.

@@drill
Name the four transfer mechanisms a controller can rely on for sending EU personal data to a non-adequate country (hint: one is adequacy itself; the others come from Chapter V / the 2021 SCC package).
= adequacy decision, standard contractual clauses, binding corporate rules, derogations
= adequacy, SCCs, BCRs, derogations for specific situations
? The four: an adequacy decision (e.g., EU-US DPF), SCCs, Binding Corporate Rules, or narrow derogations (Art. 49).

@@drill
Name the three parts of a Legitimate Interests Assessment (LIA), in order.
= purpose test, necessity test, balancing test
= purpose, necessity, balancing
? Purpose (is there a real legitimate interest?), necessity (is this processing needed — any less intrusive alternative?), balancing (does the interest override data subjects' rights and reasonable expectations?). All three, documented, or the basis fails.

@@flashcards
Data minimization :: collect the least data for the purpose — applies to the CMP's own receipts
Purpose limitation :: each purpose toggle maps to distinct destinations; no repurposing
Accountability (Art 5(2)) :: the controller must DEMONSTRATE compliance — evidence is the job
ROPA (Art 30) :: Record of Processing Activities — required register, ≥250 staff or risky processing
DPIA (Art 35) :: impact assessment for high-risk processing — tracking stacks qualify
SCCs :: Standard Contractual Clauses — the 2021 transfer mechanism after Schrems II
EU-US DPF :: Data Privacy Framework — adequacy for certified US companies since July 2023
Art 9 :: special categories need explicit consent or another condition — block inference entirely
LIA :: Legitimate Interests Assessment — purpose / necessity / balancing test; undocumented = no basis
LI ≠ storage bypass :: GDPR legitimate interest never overrides ePrivacy Art. 5(3) — non-essential cookies still need consent
US 12-month rule :: opt-out re-ask window only (California) — honor opt-out ≥12 months before re-asking; not consent expiry
TCF TC-string cap :: 13 months maximum validity (TCF 2.2 only) — stale after that, re-consent
Consent evidence retention :: purpose-specific — no universal fixed period; keep while the decision may be challenged, per policy/DPA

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
@@hint
An allowlist array plus `.includes(basis)`. The capstone validator uses this exact pattern for two fields.
@@solution
function isAllowedBasis(basis) {
  return ["consent", "legitimate_interests", "contract", "legal_obligation", "vital_interests", "public_task"].includes(basis);
}
@@exercise Warm-up: Is this transfer legal?
Chapter V rule: a transfer mechanism must exist for non-EU regions, but `'none'` is only acceptable when the data stays in the EU. Write `transferOk(transfers)` where `transfers` is `{ mechanism, region }` — return `true` when the mechanism is one of `'adequacy'`, `'sccs'`, `'bcrs'`, `'derogation'`, OR when it is `'none'` and `region === 'EU'`.
@@starter
function transferOk(transfers) {
  throw new Error("TODO: implement transferOk");
}
@@tests
check(transferOk({ mechanism: "sccs", region: "US" }), true, "SCCs cover US transfers");
check(transferOk({ mechanism: "none", region: "EU" }), true, "no transfer needed within EU");
check(transferOk({ mechanism: "none", region: "US" }), false, "none + US is an unlawful transfer");
check(transferOk({ mechanism: "vibes", region: "EU" }), false, "unknown mechanism rejected");
check(transferOk({ mechanism: "adequacy", region: "US" }), true, "adequacy (EU-US DPF) covers US");
@@hint
Two conditions ORed together: allowlisted mechanism, OR `mechanism === "none" && region === "EU"`.
@@solution
function transferOk(transfers) {
  const mechs = ["adequacy", "sccs", "bcrs", "derogation"];
  return mechs.includes(transfers.mechanism) || (transfers.mechanism === "none" && transfers.region === "EU");
}
@@exercise Write a ROPA row validator
Write `validateRopaRow(row)` returning `{ ok: boolean, missing: string[] }`. A valid ROPA row must have: `activity` (non-empty string), `purpose` (non-empty string), `legalBasis` (one of `'consent'`, `'legitimate_interests'`, `'contract'`, `'legal_obligation'`, `'vital_interests'`, `'public_task'`), `retention` (string describing duration), `recipients` (array, may be empty), `transfers` (object with `mechanism` being one of `'adequacy'`, `'sccs'`, `'bcrs'`, `'derogation'`, `'none'` — `'none'` is only allowed when `transfers.region === 'EU'`). Missing/invalid fields go into `missing` as the field names.
@@starter
function validateRopaRow(row) {
  throw new Error("TODO: validateRopaRow");
}
@@tests
const good = { activity: "analytics cookies", purpose: "measure traffic", legalBasis: "consent", retention: "13 months", recipients: ["GA"], transfers: { mechanism: "sccs", region: "US" } };
check(validateRopaRow(good).ok, true, "valid row");
check(validateRopaRow({ ...good, legalBasis: "vibes" }).missing.includes("legalBasis"), true, "bad basis flagged");
check(validateRopaRow({ ...good, retention: "" }).missing.includes("retention"), true, "empty retention flagged");
check(validateRopaRow({ ...good, transfers: { mechanism: "none", region: "US" } }).missing.includes("transfers"), true, "none+US flagged");
check(validateRopaRow({ ...good, transfers: { mechanism: "none", region: "EU" } }).ok, true, "none+EU ok");
check(validateRopaRow({ activity: "", purpose: "x", legalBasis: "consent", retention: "1y", recipients: [], transfers: { mechanism: "none", region: "EU" } }).missing.includes("activity"), true, "empty activity flagged");
@@hint
Build the missing list field by field; legalBasis/transfers use allowlists. transfers is invalid as a whole when mechanism==='none' && region!=='EU'.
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
  if (!t || !mechs.includes(t.mechanism) || (t.mechanism === 'none' && t.region !== 'EU')) missing.push('transfers');
  return { ok: missing.length === 0, missing };
}