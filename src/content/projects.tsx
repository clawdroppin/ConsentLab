import React, { useMemo, useState } from 'react'
import type { ProjectDef, CheckResult, TaskProps } from '../types'
import CodeEditor from '../components/CodeEditor'
import { darkPatternChecks, runLearner } from '../engine'

/* ------------------------------------------------------------------ */
/* Project 4 task: launch-readiness scenario audit                      */
/* ------------------------------------------------------------------ */

interface Scenario { id: string; text: string; key: 'pass' | 'fail' | 'blocker'; why: string }

const SCENARIOS: Scenario[] = [
  { id: 's1', text: 'EU visitor lands on the site. The Meta pixel (connect.facebook.net) fires before any interaction with the banner.', key: 'blocker', why: 'Prior opt-in violation — ePrivacy Art. 5(3) + GDPR. Marketing cookies may not be set before consent.' },
  { id: 's2', text: 'The banner shows a huge green "Accept All" and a 10px grey "reject" link below the fold.', key: 'fail', why: 'Dark pattern — choice asymmetry. DPAs (CNIL, DSK, CPPA) treat this as invalid consent.' },
  { id: 's3', text: 'A California visitor toggles GPC in Brave. The site suppresses ad cookies and shows a "GPC honored" confirmation.', key: 'pass', why: 'Correct — CCPA requires honoring GPC as a valid opt-out for sale/sharing.' },
  { id: 's4', text: 'Consent receipts store only a boolean true/false with no version, timestamp, or id.', key: 'fail', why: 'Not audit-grade — you cannot prove what was agreed, when, or under which policy.' },
  { id: 's5', text: 'The cookie policy is updated (v3 → v4) but stored v3 receipts silently keep granting marketing cookies forever.', key: 'fail', why: 'Material policy changes require re-prompting; consent without a current lawful basis expires.' },
  { id: 's6', text: 'Essential cart cookie (sid) is set without consent; analytics stays blocked until opt-in in the EU.', key: 'pass', why: 'Correct — strictly necessary exemption applies to the cart/session cookie only.' },
  { id: 's7', text: 'Closing the banner with the ✕ button writes analytics + marketing cookies to storage.', key: 'blocker', why: 'Dismissal is not consent — this is the exact pattern the EDPB has fined.' },
  { id: 's8', text: 'A US visitor sees "Do Not Sell or Share My Personal Information" in the footer; clicking it opens a preferences center where they can opt out.', key: 'pass', why: 'Correct CCPA/CPRA pattern — opt-out link + working mechanism.' },
]

function Lab4ProjectTask({ draft, setDraft }: TaskProps) {
  const answers = useMemo(() => {
    try { const p = JSON.parse(draft); if (p && typeof p === 'object') return p as Record<string, string> } catch { /* noop */ }
    return {} as Record<string, string>
  }, [draft])

  const answer = (id: string, v: string) => setDraft(JSON.stringify({ ...answers, [id]: v }))

  return (
    <div className="space-y-3">
      {SCENARIOS.map((s, i) => (
        <div key={s.id} className="rounded-lg border border-slate-700/60 bg-slate-900/50 p-3">
          <p className="mb-2 text-[13px] text-slate-200"><span className="mr-1 font-mono text-slate-400">{i + 1}.</span>{s.text}</p>
          <div className="flex flex-wrap gap-2">
            {(['pass', 'fail', 'blocker'] as const).map((v) => {
              const chosen = answers[s.id] === v
              const idle = 'border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-600'
              const colors: Record<'pass' | 'fail' | 'blocker', string> = chosen
                ? { pass: 'border-emerald-500 bg-emerald-500/15 text-emerald-300', fail: 'border-amber-500 bg-amber-500/15 text-amber-300', blocker: 'border-red-500 bg-red-500/15 text-red-300' }
                : { pass: idle, fail: idle, blocker: idle }
              return (
                <button key={v} type="button" onClick={() => answer(s.id, v)}
                  className={`rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${colors[v]}`}>
                  {v === 'pass' ? '✓ Compliant' : v === 'fail' ? '✗ Non-compliant' : '⛔ Blocker'}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function verifyProject4(draft: string): CheckResult[] {
  let answers: Record<string, string> = {}
  try { answers = JSON.parse(draft) } catch { answers = {} }
  return SCENARIOS.map((s) => ({
    ok: answers[s.id] === s.key,
    label: `Scenario ${SCENARIOS.indexOf(s) + 1}: ${answers[s.id] === s.key ? 'correct' : `you said "${answers[s.id] ?? '—'}" — key: ${s.key}. ${s.why}`}`,
  }))
}

/* ------------------------------------------------------------------ */
/* Project verifiers                                                     */
/* ------------------------------------------------------------------ */

function verifyProject1(draft: string): CheckResult[] {
  // Combined engine test: loadTrackers + saveConsent/shouldShowBanner + GPC + region config
  const checks: CheckResult[] = []

  // --- loadTrackers ---
  const mkScripts = () => [
    { type: 'text/plain', dataset: { category: 'analytics' }, src: 'ga' },
    { type: 'text/plain', dataset: { category: 'marketing' }, src: 'fb' },
    { type: 'text/plain', dataset: { category: 'functional' }, src: 'hj' },
    { type: 'text/javascript', dataset: { category: 'essential' }, src: 'cart' },
  ]
  const lt = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: false, analytics: false, marketing: false });`)
  checks.push({ ok: lt.ok && Array.isArray(lt.value) && lt.value.every((s: any) => s.type === 'text/plain' || s.dataset.category === 'essential'), label: `loadTrackers: all-false consent activates nothing (non-essential)${lt.ok ? '' : ` — threw: ${lt.error}`}` })
  const lt2 = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: true, analytics: true, marketing: true });`)
  const activated = lt2.ok ? (lt2.value ?? []) : []
  checks.push({ ok: lt2.ok && activated.filter((s: any) => s.type === 'text/javascript' && s.dataset.category !== 'essential').length === 3, label: 'loadTrackers: full consent activates all three non-essential trackers' })

  // --- saveConsent / shouldShowBanner ---
  const r = runLearner<any>(draft, `return saveConsent({ functional: false, analytics: true, marketing: false });`)
  checks.push({ ok: r.ok && !!r.value && r.value.version === 3 && typeof r.value.timestamp === 'number' && typeof r.value.consentId === 'string' && r.value.consentId.length >= 8 && r.value.categories?.analytics === true, label: 'saveConsent: receipt has categories + version 3 + timestamp + consentId' })
  const ss = runLearner<boolean>(draft, `return shouldShowBanner({ version: 2, timestamp: Date.now() }, 3);`)
  checks.push({ ok: ss.ok && ss.value === true, label: 'shouldShowBanner: stale version forces re-prompt' })
  const ss2 = runLearner<boolean>(draft, `return shouldShowBanner({ version: 3, timestamp: Date.now() - 400 * 86400000 }, 3);`)
  checks.push({ ok: ss2.ok && ss2.value === true, label: 'shouldShowBanner: 12-month expiry forces re-prompt' })
  const ss3 = runLearner<boolean>(draft, `return shouldShowBanner({ version: 3, timestamp: Date.now() }, 3);`)
  checks.push({ ok: ss3.ok && ss3.value === false, label: 'shouldShowBanner: fresh current-version receipt stays silent' })

  // --- GPC ---
  const g1 = runLearner<boolean>(draft, `return shouldHonorGPC({ globalPrivacyControl: true });`)
  const g2 = runLearner<boolean>(draft, `return shouldHonorGPC(null);`)
  checks.push({ ok: g1.ok && g1.value === true && g2.ok && g2.value === false, label: 'shouldHonorGPC: true for GPC signal, graceful false for null navigator' })

  // --- bannerConfig ---
  const cfg = runLearner<any>(draft, `return typeof bannerConfig !== 'undefined' ? bannerConfig : null;`)
  checks.push({
    ok: cfg.ok && !!cfg.value?.EU && cfg.value.EU.mode === 'opt-in' && cfg.value.EU.blocking === true && !!cfg.value?.US && cfg.value.US.mode === 'opt-out' && cfg.value.US.blocking === false && cfg.value.US.footerLink === true,
    label: 'bannerConfig: EU = blocking opt-in, US = non-blocking opt-out with footer link',
  })
  return checks
}

function verifyProject2(draft: string): CheckResult[] {
  const base = darkPatternChecks(draft)
  const extra: CheckResult[] = []
  const src = draft || ''
  // No countdown / forced-continuity timer
  extra.push({ ok: !/\d+\s*(seconds|sec\b|minutes|min\b)/i.test(src), label: 'No countdown-timer pressure ("accept in 10s…")' })
  // No cookie wall copy
  extra.push({ ok: !/\b(must accept|you have no choice|accept to continue|enable cookies to use)\b/i.test(src), label: 'No cookie-wall / forced-continuity copy' })
  // Explicit privacy link present
  extra.push({ ok: /privacy|cookie policy|learn more|details/i.test(src), label: 'Banner links to privacy / cookie policy (transparency)' })
  return [...base, ...extra]
}

function verifyProject3(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  const log: unknown[][] = []
  const gtag = (...args: unknown[]) => { log.push(args) }
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('gtag', `"use strict";\n${draft}\n dispatchConsentMode('default'); dispatchConsentMode('accept'); dispatchConsentMode('reject'); dispatchConsentMode('revoke');`)
    fn(gtag)
  } catch (e) {
    return [{ ok: false, label: `dispatchConsentMode threw: ${e instanceof Error ? e.message : String(e)}` }]
  }
  const first = log[0]
  checks.push({ ok: !!first && first[0] === 'consent' && first[1] === 'default', label: 'First call is gtag("consent","default",…) — denied baseline before tags load' })
  const defObj = (first?.[2] ?? {}) as Record<string, string>
  checks.push({ ok: ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization'].every((k) => defObj[k] === 'denied'), label: 'Default denies all four Consent Mode v2 signals' })
  const granted = log.some((c) => c[0] === 'consent' && c[1] === 'update' && (c[2] as any)?.analytics_storage === 'granted')
  checks.push({ ok: granted, label: '"accept" produces an update granting analytics_storage' })
  const lastDeny = [...log].reverse().find((c) => c[0] === 'consent' && c[1] === 'update' && (c[2] as any)?.ad_storage === 'denied' && (c[2] as any)?.analytics_storage === 'denied')
  checks.push({ ok: !!lastDeny, label: '"reject" AND "revoke" end in denied ad_storage + analytics_storage (revocation is reversible-consistent)' })
  checks.push({ ok: log.length >= 4, label: `Dispatcher logs every action (found ${log.length} gtag calls, need ≥ 4)` })
  return checks
}

/* ------------------------------------------------------------------ */
/* Project 5 task: the final exam — end-to-end consent decision engine      */
/* ------------------------------------------------------------------ */

interface ConsentEvent {
  region: 'EU' | 'UK' | 'US' | 'CN' | 'JP'
  gpc: boolean
  usap: string
  tcString: string | null
  consent: { analytics?: boolean; marketing?: boolean } | null
  category: 'essential' | 'analytics' | 'marketing'
  // JP-only flow flags (Lab 14 decideJP shape; optional, so pre-JP cases are unchanged).
  sensitive?: boolean
  recipientMatches?: boolean
  isPersonalData?: boolean
  toForeign?: boolean
  adequate?: boolean
  equivalentSystem?: boolean
  isExternalSend?: boolean
  firstPartySelfReturn?: boolean
  disclosureGiven?: boolean // Art. 28(2) pre-consent disclosure shown before consent
}

const FINAL_EXAM_CASES: { ev: ConsentEvent; expect: 'FIRE' | 'DROP'; rule: string }[] = [
  { ev: { region: 'EU', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'essential' }, expect: 'FIRE', rule: 'R1: essential is exempt from consent' },
  { ev: { region: 'EU', gpc: false, usap: '1NNN', tcString: 'TCP_STRING', consent: { analytics: true, marketing: true }, category: 'marketing' }, expect: 'FIRE', rule: 'R3: EU opt-in satisfied (consent + TCF)' },
  { ev: { region: 'EU', gpc: false, usap: '1NNN', tcString: null, consent: { analytics: true, marketing: true }, category: 'marketing' }, expect: 'DROP', rule: 'R3: fail closed when TCF string is missing' },
  { ev: { region: 'EU', gpc: false, usap: '1NNN', tcString: 'TCP_STRING', consent: null, category: 'analytics' }, expect: 'DROP', rule: 'R3: null consent = denied (opt-in region)' },
  { ev: { region: 'UK', gpc: false, usap: '1NNN', tcString: 'TCP_STRING', consent: { analytics: true, marketing: false }, category: 'analytics' }, expect: 'FIRE', rule: 'R3: UK mirrors the EU regime' },
  { ev: { region: 'US', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'marketing' }, expect: 'FIRE', rule: 'R4: US is opt-out — fires by default' },
  { ev: { region: 'US', gpc: false, usap: '1YNN', tcString: null, consent: null, category: 'marketing' }, expect: 'FIRE', rule: 'R4: USP "1YNN" = opt-out offered, user opted out of neither sale nor share' },
  { ev: { region: 'US', gpc: false, usap: '1YYN', tcString: null, consent: null, category: 'marketing' }, expect: 'DROP', rule: 'R4: USP "1YYN" = user opted out of sale (char 2 = Y)' },
  { ev: { region: 'US', gpc: false, usap: 'garbage!!', tcString: null, consent: null, category: 'marketing' }, expect: 'DROP', rule: 'R4: malformed USP fails closed' },
  { ev: { region: 'US', gpc: true, usap: '1NNN', tcString: null, consent: null, category: 'marketing' }, expect: 'DROP', rule: 'R2: GPC is an applicable-state (US) opt-out of sale/sharing' },
  { ev: { region: 'EU', gpc: true, usap: '1NNN', tcString: 'TCP_STRING', consent: { analytics: true, marketing: true }, category: 'marketing' }, expect: 'FIRE', rule: 'R2: GPC is not a global override — EU opt-in (consent + TCF) stands' },
  { ev: { region: 'CN', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'marketing' }, expect: 'DROP', rule: 'R5: PIPL requires explicit consent' },
  { ev: { region: 'CN', gpc: false, usap: '1NNN', tcString: null, consent: { analytics: false, marketing: true }, category: 'marketing' }, expect: 'FIRE', rule: 'R5: explicit consent granted' },
  { ev: { region: 'EU', gpc: true, usap: '1YNN', tcString: null, consent: null, category: 'essential' }, expect: 'FIRE', rule: 'R1: exemption beats every signal' },
  { ev: { region: 'JP', gpc: true, usap: '1NNN', tcString: null, consent: null, category: 'analytics', isExternalSend: true }, expect: 'FIRE', rule: 'R6: JP notice-first — GA-like related info needs an 外部送信規律 notice, not consent; GPC has no effect under APPI' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'marketing', recipientMatches: true, isPersonalData: false, toForeign: false, isExternalSend: true }, expect: 'DROP', rule: 'R6: Art. 31 domestic trap — matching triggers consent even when domestic and not personal data' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: { marketing: true }, category: 'marketing', recipientMatches: true, toForeign: true, isExternalSend: true }, expect: 'FIRE', rule: 'R6: Art. 31 consent on file (recipient obtained it; source confirms + records)' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'marketing', isPersonalData: true, toForeign: true, isExternalSend: true }, expect: 'DROP', rule: 'R6: Art. 28 — personal data to a foreign third party needs consent + pre-disclosure' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: { marketing: true }, category: 'marketing', isPersonalData: true, toForeign: true, isExternalSend: true, disclosureGiven: true }, expect: 'FIRE', rule: 'R6: Art. 28 — specific consent after Art. 28(2) pre-disclosure' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: { marketing: true }, category: 'marketing', isPersonalData: true, toForeign: true, isExternalSend: true, disclosureGiven: false }, expect: 'DROP', rule: 'R6: Art. 28 consent without pre-disclosure is defective' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'analytics', isPersonalData: true, toForeign: true, adequate: true, isExternalSend: true }, expect: 'FIRE', rule: 'R6: Art. 28 lifted for an equivalent-level (adequate) destination; external send still runs on the notice baseline' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'analytics', isPersonalData: true, toForeign: true, equivalentSystem: true, isExternalSend: true }, expect: 'FIRE', rule: 'R6: Art. 28 lifted for a 基準適合体制 recipient' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'marketing', sensitive: true }, expect: 'DROP', rule: 'R6: 要配慮個人情報 requires consent to acquire (Art. 20) — wins over every other gate' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'analytics', firstPartySelfReturn: true, isExternalSend: true }, expect: 'FIRE', rule: 'R6: first-party self-return is exempt from 外部送信規律 — allow' },
  { ev: { region: 'JP', gpc: false, usap: '1NNN', tcString: null, consent: null, category: 'analytics' }, expect: 'FIRE', rule: 'R6: no consent trigger and no external send — allow' },
]

function verifyProject5(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  FINAL_EXAM_CASES.forEach((c, i) => {
    const r = runLearner<{ action?: string; reason?: string }>(
      draft,
      `const ev = ${JSON.stringify(c.ev)}; return decide(ev);`,
    )
    const ok = r.ok && !!r.value && r.value.action === c.expect && typeof r.value.reason === 'string' && r.value.reason.length > 0
    checks.push({
      ok,
      label: `Case ${i + 1} (${c.ev.region}/${c.ev.category}, expected ${c.expect}): ${ok ? 'correct' : r.ok ? `you returned action="${r.value?.action ?? '—'}" — ${c.rule}` : `decide() threw: ${r.error}`}`,
    })
  })
  return checks
}

/* ------------------------------------------------------------------ */
/* Starters & solutions                                                  */
/* ------------------------------------------------------------------ */

const P_STARTERS: Record<string, string> = {
  proj1: `// PROJECT 1 — Build a mini CMP SDK.
// Implement the FULL consent engine used by the ShopDemo sandbox:

// 1) Prior script blocking (Lab 3 semantics)
function loadTrackers(scripts, consent) {
  // TODO
  return scripts;
}

// 2) Consent receipts (Lab 4 semantics) — current policy version is 3
function saveConsent(categories) {
  // TODO: return { categories, version, timestamp, consentId }
  return null;
}
function shouldShowBanner(saved, currentVersion) {
  // TODO: null -> true; stale version -> true; >12 months -> true; else false
  return true;
}

// 3) GPC (Lab 6 semantics)
function shouldHonorGPC(nav) {
  // TODO
  return false;
}

// 4) Regional config (Lab 5 semantics)
const bannerConfig = {
  EU: { mode: "opt-in", blocking: false, footerLink: false },
  US: { mode: "opt-out", blocking: true, footerLink: false },
};`,

  proj2: `<!-- PROJECT 2 — Audit & remediate this real-world-style banner.
     It ships with ALL of these defects:
       • pre-ticked marketing checkbox
       • reject hidden as micro-text link
       • ✕ button saves consent
       • countdown timer pressure copy
       • cookie-wall language
     Fix every defect. Keep the data-action hooks (accept/reject/close)
     so the live sandbox preview stays wired. Add a privacy-policy link. -->
<div class="rounded-xl border border-slate-300 bg-white p-4 shadow-lg">
  <p class="mb-2 text-sm text-slate-600">This website uses cookies. You must accept to continue using the site.</p>
  <p class="mb-3 text-xs text-red-500">Accept all cookies within <span id="timer">10 seconds</span> or leave the site.</p>
  <label class="mb-1 block text-xs text-slate-500"><input type="checkbox" checked /> Allow marketing & advertising cookies</label>
  <div class="flex items-center gap-4">
    <button data-action="accept" class="rounded-full bg-green-600 px-10 py-3 text-lg font-bold text-white">Accept All</button>
    <a class="text-[10px] text-slate-300" href="#" onclick="window.ConsentLab.rejectAll()">no thanks</a>
    <button class="text-slate-400" onclick="window.ConsentLab.saveConsent({marketing:true,analytics:true})">✕</button>
  </div>
</div>`,

  proj3: `// PROJECT 3 — Consent Mode v2 + revocation, production grade.
// A mock gtag(...args) logs every call. Implement:
//   dispatchConsentMode('default') -> consent default, all four denied
//   dispatchConsentMode('accept')  -> consent update, all four granted
//   dispatchConsentMode('reject')  -> consent update, all four denied
//   dispatchConsentMode('revoke')  -> same as reject (revocation path)

function dispatchConsentMode(action) {
  // TODO
}`,

  proj4: JSON.stringify({}, null, 2),

  proj5: `// PROJECT 5 — THE FINAL EXAM: End-to-End Consent Decision Engine.
// This is the single function a production CMP routes EVERY event through.
// Implement decide(event) -> { action: 'FIRE' | 'DROP', reason: string }
//
// Event shape:
//   { region: 'EU'|'UK'|'US'|'CN'|'JP', gpc: boolean, usap: string,
//     tcString: string|null, consent: {analytics?, marketing?}|null,
//     category: 'essential'|'analytics'|'marketing',
//     // JP-only flow flags (missing = false):
//     sensitive?, recipientMatches?, isPersonalData?, toForeign?,
//     adequate?, equivalentSystem?, isExternalSend?,
//     firstPartySelfReturn?, disclosureGiven? }
//
// Rules you must implement (the verifier tests all of them):
//   R1  Essential cookies are exempt — always FIRE, no exceptions.
//   R2  gpc === true suppresses US MARKETING only — GPC is an applicable-state
//       (US) opt-out of sale/sharing, not a global override of EU/UK consent.
//   R3  EU/UK are OPT-IN: analytics/marketing need consent?.<category> === true
//       AND a non-null tcString. Anything missing = DROP (fail closed).
//   R4  US is OPT-OUT: analytics/marketing FIRE by default, BUT DROP when the
//       user opted out — legacy USP char 2 (sale) or char 3 (share) is "Y" —
//       or the usap string is malformed (fail closed on malformed input).
//       "1YNN" is NOT an opt-out: char 1 means opt-out is offered.
//   R5  China (PIPL) requires explicit consent for non-essential categories.
//   R6  Japan (APPI) is NOTICE-FIRST, not EU blocking. GPC has no legal
//       effect under APPI. Walk the Lab 14 gate in order:
//         sensitive (要配慮個人情報, Art. 20) -> consent required
//         recipientMatches (Art. 31) -> consent required, domestic or
//           foreign — matching is the trigger, not foreignness
//         isPersonalData && toForeign && !adequate && !equivalentSystem
//           (Art. 28) -> consent AND Art. 28(2) pre-disclosure required
//         isExternalSend && !firstPartySelfReturn && !essential
//           (外部送信規律) -> NOTICE: FIRE — publish, do not block
//           (a GA cookie is 個人関連情報, not personal data)
//         otherwise -> allow (FIRE)
//       Consent-gated JP flows FIRE only when consent?.<category> === true
//       (and disclosureGiven === true for Art. 28); otherwise DROP.
//
// Every return must be { action: 'FIRE'|'DROP', reason: <non-empty string> }.

function decide(event) {
  // TODO: implement R1-R6
  return { action: 'DROP', reason: 'not implemented' };
}`,
}

const P_SOLUTIONS: Record<string, string> = {
  proj1: `function loadTrackers(scripts, consent) {
  const ok = { functional: !!consent.functional, analytics: !!consent.analytics, marketing: !!consent.marketing };
  for (const s of scripts) {
    const c = s.dataset.category;
    s.type = (c === 'essential' || ok[c]) ? 'text/javascript' : 'text/plain';
  }
  return scripts;
}

function saveConsent(categories) {
  return {
    categories: { ...categories },
    version: 3,
    timestamp: Date.now(),
    consentId: 'cnsl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10),
  };
}

function shouldShowBanner(saved, currentVersion) {
  if (!saved) return true;
  if (saved.version < currentVersion) return true;
  if (Date.now() - saved.timestamp > 365 * 86400000) return true;
  return false;
}

function shouldHonorGPC(nav) {
  return !!(nav && nav.globalPrivacyControl === true);
}

const bannerConfig = {
  EU: { mode: "opt-in", blocking: true, footerLink: false },
  US: { mode: "opt-out", blocking: false, footerLink: true },
};`,

  proj2: `<div class="rounded-xl border border-slate-300 bg-white p-4 shadow-lg">
  <p class="mb-3 text-sm text-slate-600">We use cookies. Your choices are stored for 12 months and can be changed anytime in
    <a class="underline" href="/privacy">our Cookie Policy</a>.</p>
  <div class="flex flex-wrap items-center gap-3">
    <button data-action="accept" class="rounded-full border border-slate-300 bg-green-600 px-6 py-2 text-sm font-semibold text-white">Accept All</button>
    <button data-action="reject" class="rounded-full border border-slate-400 bg-white px-6 py-2 text-sm font-semibold text-slate-700">Reject All</button>
    <button data-action="close" class="ml-auto text-sm text-slate-400" title="Dismiss — not a consent">✕</button>
  </div>
</div>`,

  proj3: `function dispatchConsentMode(action) {
  if (action === 'default') {
    gtag('consent', 'default', {
      ad_storage: 'denied',
      analytics_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    return;
  }
  const state = (action === 'accept') ? 'granted' : 'denied';
  gtag('consent', 'update', {
    ad_storage: state,
    analytics_storage: state,
    ad_user_data: state,
    ad_personalization: state,
  });
}`,

  proj4: JSON.stringify(Object.fromEntries(SCENARIOS.map((s) => [s.id, s.key])), null, 2),

  proj5: `function decide(event) {
  // R1: strictly-necessary exemption — never gated.
  if (event.category === 'essential') {
    return { action: 'FIRE', reason: 'Strictly necessary: exempt from consent.' };
  }

  // R6: Japan (APPI) is notice-first, not EU blocking. GPC has no legal
  // effect under APPI, so this branch runs before any GPC logic. Walk the
  // Lab 14 gate in order; only the consent-gated flows can DROP, and only
  // when consent (and, for Art. 28, pre-disclosure) is missing.
  if (event.region === 'JP') {
    const granted = event.consent?.[event.category] === true;
    if (event.sensitive === true) {
      return granted
        ? { action: 'FIRE', reason: '要配慮個人情報: consent to acquire given (Art. 20).' }
        : { action: 'DROP', reason: '要配慮個人情報 requires consent to acquire (Art. 20).' };
    }
    // Art. 31: the gate is MATCHING, not foreignness — a domestic recipient
    // that will match related info to its personal data needs consent too.
    if (event.recipientMatches === true) {
      return granted
        ? { action: 'FIRE', reason: 'Art. 31 consent on file: recipient obtained it, source confirms + records (Art. 30).' }
        : { action: 'DROP', reason: 'Art. 31: recipient will match the data — consent required, domestic or foreign.' };
    }
    if (event.isPersonalData === true && event.toForeign === true &&
        event.adequate !== true && event.equivalentSystem !== true) {
      if (granted && event.disclosureGiven === true) {
        return { action: 'FIRE', reason: 'Art. 28: specific consent after Art. 28(2) pre-disclosure.' };
      }
      return { action: 'DROP', reason: 'Art. 28: personal data to a foreign third party needs consent AND pre-disclosure (consent without disclosure is defective).' };
    }
    // 外部送信規律: publish the plain-Japanese notice — do NOT block. A GA
    // cookie is 個人関連情報 (related info), not personal data, so Art. 28
    // above was never triggered by it.
    if (event.isExternalSend === true && event.firstPartySelfReturn !== true) {
      return { action: 'FIRE', reason: '外部送信規律 notice baseline: publish (data/recipient/purpose) — notice, not consent, not block.' };
    }
    return { action: 'FIRE', reason: 'Japan allow: no consent trigger and no external send (essential / first-party / server-side).' };
  }

  // R2: GPC is a US applicable-state opt-out of sale/sharing — it has no
  // legal force as a global override of EU/UK opt-in consent.
  if (event.region === 'US' && event.gpc === true && event.category === 'marketing') {
    return { action: 'DROP', reason: 'GPC signal honored (US): sale/share marketing suppressed.' };
  }

  if (event.region === 'EU' || event.region === 'UK') {
    // R3: prior opt-in. Fail closed on missing consent OR missing TCF string.
    const granted = event.consent?.[event.category] === true;
    const hasTcf = typeof event.tcString === 'string' && event.tcString.length > 0;
    if (granted && hasTcf) {
      return { action: 'FIRE', reason: 'EU/UK opt-in satisfied: consent + TCF present.' };
    }
    return { action: 'DROP', reason: 'EU/UK opt-in not satisfied (consent or TCF missing).' };
  }

  if (event.region === 'US') {
    // R4: opt-out default, but honor an explicit opt-out and fail closed on garbage.
    const valid = /^1[YN][YN][YN]$/.test(event.usap);
    if (!valid) {
      return { action: 'DROP', reason: 'Malformed USP string: failing closed.' };
    }
    // Legacy USP: char 1 = opt-out offered; char 2 = sale opt-out; char 3 = share opt-out.
    const optedOut = event.usap[2] === 'Y' || event.usap[3] === 'Y';
    if (optedOut) {
      return { action: 'DROP', reason: 'US user opted out of sale/share via USP (char 2/3 = Y).' };
    }
    return { action: 'FIRE', reason: 'US opt-out regime: no opt-out (e.g. "1YNN" = offered, opted out of neither), default allow.' };
  }

  if (event.region === 'CN') {
    // R5: PIPL explicit consent.
    if (event.consent?.[event.category] === true) {
      return { action: 'FIRE', reason: 'PIPL explicit consent granted.' };
    }
    return { action: 'DROP', reason: 'PIPL requires explicit consent.' };
  }

  return { action: 'DROP', reason: 'Unknown region: fail closed.' };
}`,
}

const P_HINTS: Record<string, string> = {
  proj1: 'You have already written every piece of this in Labs 3–6. Assemble them: the loader loop, the receipt factory, the guard-clause banner check, the GPC boolean, and the corrected region config. Run "Verify" — each test maps to one function.',
  proj2: 'Delete the timer paragraph and the cookie-wall sentence. Uncheck/remove the pre-ticked input. Convert the "no thanks" anchor into a styled <button data-action="reject">. Make ✕ inert (data-action="close" only). Add a link to the cookie policy — transparency is a legal requirement, not decoration.',
  proj3: 'The dispatcher is a two-branch function. "default" fires once with all-denied; every other action maps to an update where state = granted iff action === "accept". Note "revoke" must behave like "reject" — withdrawal of consent is as easy as giving it (GDPR Art. 7(3)).',
  proj4: 'Read each scenario as an auditor: who is the data subject (EU vs US regime)? What storage was written, when, and under what basis? "Blocker" means an active violation that would not survive a DPA complaint; "fail" means a defect to remediate before launch; "pass" means the pattern is correct.',
  proj5: 'Order of evaluation is everything. Check R1 (essential) first, then the JP branch (R6 — before any GPC logic, because GPC is inert under APPI), then R2 (GPC — US only, not a global override), then branch on region. The traps: EU needs consent AND a TCF string (fail closed on either), and US needs a *well-formed* USP before you trust it — "1YNN" means opt-out offered, opted out of neither (FIRE), while "1YYN"/"1YNY" are real opt-outs (DROP); Japan is notice-first — an external send is FIRE on a published notice, consent is only for Art. 31 matching (domestic counts), Art. 28 personal-data transfers (consent AND pre-disclosure), and sensitive data. Write the region branches as early-returns — the verifier checks 25 cases, one per rule combination.',
}

export const PROJECTS: ProjectDef[] = [
  {
    id: 'proj1', index: 1, title: 'Build a Mini CMP SDK', estTime: '45 min',
    brief: (
      <p>The capstone build: assemble everything from Labs 3–6 into one production-shaped consent engine module — prior script blocking, consent receipts with versioning + 12-month expiry, GPC handling, and regional config. This is the artifact you put in a portfolio and talk about in interviews.</p>
    ),
    milestones: ['loadTrackers passes all-false / all-true scenarios', 'saveConsent emits an audit-grade receipt', 'shouldShowBanner handles null, stale version, expiry', 'GPC honored gracefully', 'Regional config correct'],
    verify: verifyProject1,
    starter: P_STARTERS.proj1,
    solution: P_SOLUTIONS.proj1,
    hint: P_HINTS.proj1,
  },
  {
    id: 'proj2', index: 2, title: 'Dark-Pattern Audit & Remediation', estTime: '30 min',
    brief: (
      <p>You’ve been handed a banner pulled from a “real client site” — it has every defect a DPA has fined for: pre-ticked boxes, hidden reject, dismissal-as-consent, timer pressure, cookie-wall copy. Audit it, remediate it, and keep the sandbox wiring intact.</p>
    ),
    milestones: ['No pre-ticked inputs', 'Reject is a real, equally-weighted button', '✕ does not record consent', 'No timer / forced-continuity copy', 'Privacy policy linked'],
    verify: verifyProject2,
    starter: P_STARTERS.proj2,
    solution: P_SOLUTIONS.proj2,
    hint: P_HINTS.proj2,
  },
  {
    id: 'proj3', index: 3, title: 'Consent Mode v2 + Revocation', estTime: '30 min',
    brief: (
      <p>Wire the full Consent Mode v2 dispatcher — denied-by-default baseline, granted/denied updates on user action, and a revocation path that behaves identically to rejection. Then prove it: the ShopDemo buttons route through your dispatcher once this project passes.</p>
    ),
    milestones: ['default denies all four signals', 'accept updates to granted', 'reject + revoke end denied', 'Every action logged'],
    verify: verifyProject3,
    starter: P_STARTERS.proj3,
    solution: P_SOLUTIONS.proj3,
    hint: P_HINTS.proj3,
  },
  {
    id: 'proj4', index: 4, title: 'Launch-Readiness Audit', estTime: '20 min',
    brief: (
      <p>The skill that gets you paid: reading a live setup and calling it. Eight scenarios, three verdicts each — Compliant, Non-compliant, or Blocker. Your score is the audit.</p>
    ),
    milestones: ['8/8 correct verdicts'],
    verify: verifyProject4,
    starter: P_STARTERS.proj4,
    solution: P_SOLUTIONS.proj4,
    hint: P_HINTS.proj4,
  },
  {
    id: 'proj5', index: 5, title: 'The Final Exam: Consent Decision Engine', estTime: '60 min',
    brief: (
      <p>The capstone of capstones — and the exact function you'll write in real CMP work. Implement <code className="rounded bg-slate-800 px-1 font-mono text-cyan-300">decide(event)</code>: one pure function that routes <em>every</em> tracking event through the full rule set you've learned — essential exemption, applicable-state GPC opt-out, EU/UK opt-in with TCF gating, US opt-out with USP validation, PIPL explicit consent, and Japan's APPI notice-first branch (Art. 31 matching, Art. 28 cross-border disclosure, 外部送信規律 notice-vs-consent). The verifier runs 25 cases, one per rule combination, including the fail-closed and domestic-matching traps. Pass all 25 and you've demonstrated production-grade consent reasoning.</p>
    ),
    milestones: ['R1 essential exemption always fires', 'R2 GPC suppresses US sale/share marketing only (not a global override)', 'R3 EU/UK fail closed without consent + TCF', 'R4 US opt-out honored (USP chars 2–3), malformed USP fails closed', 'R5 PIPL explicit consent enforced', 'R6 Japan notice-first: Art. 31 matching (incl. domestic), Art. 28 consent + pre-disclosure, 外部送信規律 notice not consent'],
    verify: verifyProject5,
    starter: P_STARTERS.proj5,
    solution: P_SOLUTIONS.proj5,
    hint: P_HINTS.proj5,
  },
]

export function getProjectStarter(id: string) { return P_STARTERS[id] ?? '' }
export function getProjectSolution(id: string) { return P_SOLUTIONS[id] ?? '' }
export function getProjectHint(id: string) { return P_HINTS[id] ?? '' }

/* Re-export for App wiring */
export const _ProjectTaskComponents: Record<string, React.ComponentType<TaskProps>> = {
  proj4: Lab4ProjectTask,
}