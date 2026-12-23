import React, { useMemo, useState } from 'react'
import type { ProjectDef, CheckResult, TaskProps } from '../types'
import CodeEditor from '../components/CodeEditor'
import { runLearner } from '../engine'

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
  const setFix = (id: string, v: string) => setDraft(JSON.stringify({ ...answers, [`${id}_fix`]: v }))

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
          <input
            type="text"
            value={answers[`${s.id}_fix`] ?? ''}
            onChange={(e) => setFix(s.id, e.target.value)}
            placeholder="Remediation: what would you change before launch? (required for Non-compliant / Blocker)"
            className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[12.5px] text-slate-200 placeholder:text-slate-500"
          />
        </div>
      ))}
    </div>
  )
}

/** Append a misconception + re-read pointer, but only on failure. */
function diag(ok: boolean, label: string, diagnosis: string): CheckResult {
  return { ok, label: ok ? label : `${label} — ${diagnosis}` }
}

function stripHtmlComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, ' ')
}
function htmlAttr(tag: string, name: string): string | null {
  const m = new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)
  return m ? m[1] : null
}
function htmlTags(html: string): string[] {
  return html.match(/<[a-zA-Z][^>]*>/g) ?? []
}
function findActionTag(html: string, action: string): string | null {
  return htmlTags(html).find((t) => htmlAttr(t, 'data-action') === action) ?? null
}
function classTokens(tag: string | null): string[] {
  const cls = tag ? htmlAttr(tag, 'class') : null
  return cls ? cls.split(/\s+/).filter(Boolean) : []
}
function tagText(html: string, tag: string): string {
  const idx = html.indexOf(tag)
  if (idx < 0) return ''
  const close = html.indexOf('<', idx + tag.length)
  return close < 0 ? '' : html.slice(idx + tag.length, close).trim()
}

const NUM_WORDS = '(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|sixty|ninety)'
/** Countdown / forced-continuity pressure, in digits or words. */
function hasTimerPressure(html: string): boolean {
  return /\b\d+\s*(?:seconds?|secs?|minutes?|mins?)\b/i.test(html)
    || new RegExp(`\\b${NUM_WORDS}\\s+(?:seconds?|minutes?)\\b`, 'i').test(html)
    || /id\s*=\s*["']timer["']/i.test(html)
    || /\bwithin\s+\d+\b/i.test(html)
}

function verifyProject4(draft: string): CheckResult[] {
  let answers: Record<string, string> = {}
  try { answers = JSON.parse(draft) } catch { answers = {} }
  const checks: CheckResult[] = []
  for (const s of SCENARIOS) {
    const n = SCENARIOS.indexOf(s) + 1
    checks.push(diag(answers[s.id] === s.key,
      `Scenario ${n}: verdict correct`,
      `Misconception: you called it "${answers[s.id] ?? '—'}". Think in severity: blocker = active violation now; fail = defect to fix before launch; pass = pattern correct. Rationale: ${s.why}`))
    // Beyond classification: a defective scenario needs a remediation note,
    // not just a label. Compliant scenarios need none.
    if (s.key !== 'pass') {
      const fix = (answers[`${s.id}_fix`] ?? '').trim()
      checks.push(diag(fix.length >= 20,
        `Scenario ${n}: remediation note present (what you would change)`,
        'Misconception: a verdict without a fix is not an audit. Write at least one concrete change (gate, re-prompt, relabel, block) for defective scenarios.'))
    }
  }
  return checks
}

/* ------------------------------------------------------------------ */
/* Project verifiers                                                     */
/* ------------------------------------------------------------------ */

function verifyProject1(draft: string): CheckResult[] {
  // Combined engine test: loadTrackers + saveConsent/shouldShowBanner + GPC
  // + region config — including partial grants and one end-to-end flow.
  const checks: CheckResult[] = []

  // --- loadTrackers: partial grants, not just all-false / all-true ---
  const mkScripts = () => [
    { type: 'text/plain', dataset: { category: 'analytics' }, src: 'ga' },
    { type: 'text/plain', dataset: { category: 'marketing' }, src: 'fb' },
    { type: 'text/plain', dataset: { category: 'functional' }, src: 'hj' },
    { type: 'text/javascript', dataset: { category: 'essential' }, src: 'cart' },
  ]
  const activatedCats = (r: { ok: boolean; value?: any[] }) =>
    (r.ok ? (r.value ?? []) : []).filter((s: any) => s.type === 'text/javascript' && s.dataset.category !== 'essential').map((s: any) => s.dataset.category).sort()
  const lt = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: false, analytics: false, marketing: false });`)
  checks.push(diag(lt.ok && JSON.stringify(activatedCats(lt)) === '[]',
    `loadTrackers: all-false consent activates nothing (non-essential)${lt.ok ? '' : ` — threw: ${lt.error}`}`,
    'Misconception: any-false still activates something. Blocking is per-category; all denied means all inert. Re-read Lab 3.'))
  const lt2 = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: true, analytics: true, marketing: true });`)
  checks.push(diag(lt2.ok && JSON.stringify(activatedCats(lt2)) === JSON.stringify(['analytics', 'functional', 'marketing']),
    'loadTrackers: full consent activates all three non-essential trackers',
    'Misconception: full consent activates only some categories — or the essential check was a tautology. Verify all four tags.'))
  const lt3 = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: true, analytics: false, marketing: false });`)
  checks.push(diag(lt3.ok && JSON.stringify(activatedCats(lt3)) === JSON.stringify(['functional']),
    'loadTrackers: functional-only consent activates exactly [functional] (partial grant, no leak)',
    'Misconception: one grant activates every category (scalar any-grant bug). This is the integration Lab 3 alone under-tests.'))
  const lt4 = runLearner<any[]>(draft, `return loadTrackers(${JSON.stringify(mkScripts())}, { functional: false, analytics: true, marketing: true });`)
  checks.push(diag(lt4.ok && JSON.stringify(activatedCats(lt4)) === JSON.stringify(['analytics', 'marketing']),
    'loadTrackers: analytics+marketing consent leaves functional inert',
    'Misconception: grants are a single switch. Each category gates its own tags.'))

  // --- saveConsent / shouldShowBanner ---
  const r = runLearner<any[]>(draft, `return [saveConsent({ functional: false, analytics: true, marketing: false }), saveConsent({ functional: false, analytics: true, marketing: false })];`)
  checks.push(diag(r.ok && Array.isArray(r.value) && r.value.length === 2 &&
    !!r.value[0] && r.value[0].version === 3 && typeof r.value[0].timestamp === 'number' &&
    typeof r.value[0].consentId === 'string' && r.value[0].consentId.length >= 8 && r.value[0].consentId !== r.value[1]?.consentId &&
    r.value[0].categories?.functional === false && r.value[0].categories?.analytics === true && r.value[0].categories?.marketing === false,
    'saveConsent: receipt has exact categories + version 3 + timestamp + fresh consentId per call',
    'Misconception: a receipt that drops denials, reuses an id, or omits the version cannot be audited. Re-read Lab 4.'))
  const bannerCases: Array<{ saved: any; expect: boolean; label: string; why: string }> = [
    { saved: null, expect: true, label: 'shouldShowBanner: never asked → re-prompt', why: 'No record is not consent.' },
    { saved: { version: 2, timestamp: Date.now() }, expect: true, label: 'shouldShowBanner: stale version forces re-prompt', why: 'A stale receipt does not cover the new policy.' },
    { saved: { version: 3, timestamp: Date.now() - 400 * 86400000 }, expect: false, label: 'shouldShowBanner: 400-day-old current-version receipt stays silent (age alone does not expire EU/UK consent)', why: 'Misconception: universal 12-month expiry. 12 months is a US opt-out re-ask window only — this contradicts review f14/q18 if graded otherwise.' },
    { saved: { version: 3, timestamp: Date.now() }, expect: false, label: 'shouldShowBanner: fresh current-version receipt stays silent', why: 'Re-asking a valid current decision is nagging.' },
    { saved: {}, expect: true, label: 'shouldShowBanner: malformed receipt fails closed', why: 'No provable version must re-prompt.' },
  ]
  for (const c of bannerCases) {
    const res = runLearner<boolean>(draft, `return shouldShowBanner(${JSON.stringify(c.saved)}, 3);`)
    checks.push(res.ok ? diag(res.value === c.expect, c.label, c.why) : { ok: false, label: `shouldShowBanner threw: ${res.error}` })
  }

  // --- End-to-end: receipt drives the loader, banner stays silent ---
  const flow = runLearner<any>(draft, `
    const rec = saveConsent({ functional: true, analytics: false, marketing: false });
    const show = shouldShowBanner(rec, 3);
    const scripts = loadTrackers(${JSON.stringify(mkScripts())}, rec.categories);
    return { show, activated: scripts.filter(s => s.type === 'text/javascript' && s.dataset.category !== 'essential').map(s => s.dataset.category).sort() };
  `)
  checks.push(diag(flow.ok && flow.value?.show === false && JSON.stringify(flow.value?.activated) === JSON.stringify(['functional']),
    'Integration: a saved receipt re-shows nothing and drives loadTrackers with exactly its categories',
    'Misconception: the pieces pass alone but do not compose. The receipt\'s categories must be the loader\'s input — re-read Lab 4 then Lab 3.'))

  // --- GPC ---
  const g1 = runLearner<boolean>(draft, `return shouldHonorGPC({ globalPrivacyControl: true });`)
  const g2 = runLearner<boolean>(draft, `return shouldHonorGPC(null);`)
  const g3 = runLearner<boolean>(draft, `return shouldHonorGPC({ globalPrivacyControl: 1 });`)
  checks.push(diag(g1.ok && g1.value === true && g2.ok && g2.value === false && g3.ok && g3.value === false,
    'shouldHonorGPC: strict true only, graceful false for null / truthy-non-boolean',
    'Misconception: truthiness check. The signal is a boolean — guard null, require === true. Re-read Lab 6.'))

  // --- bannerConfig ---
  const cfg = runLearner<any>(draft, `return typeof bannerConfig !== 'undefined' ? bannerConfig : null;`)
  checks.push(diag(cfg.ok && !!cfg.value?.EU && cfg.value.EU.mode === 'opt-in' && cfg.value.EU.blocking === true &&
    !!cfg.value?.US && cfg.value.US.mode === 'opt-out' && cfg.value.US.blocking === false && cfg.value.US.footerLink === true,
    'bannerConfig: EU = blocking opt-in, US = non-blocking opt-out with footer link',
    'Misconception: one regime\'s settings applied globally. Re-read Lab 5.'))
  return checks
}

function verifyProject2(draft: string): CheckResult[] {
  // Same tag-level audit as Lab 2 (Accept vs Reject compared directly,
  // every handler inspected), plus remediation-specific checks that the
  // starter's defects cannot evade by paraphrase.
  const html = stripHtmlComments(draft || '')
  const checks: CheckResult[] = []
  const acceptTag = findActionTag(html, 'accept')
  const rejectTag = findActionTag(html, 'reject')
  const closeTags = htmlTags(html).filter((t) => htmlAttr(t, 'data-action') === 'close')
  const isButton = (t: string | null) => !!t && /^<button\b/i.test(t)
  checks.push(diag(isButton(acceptTag) && isButton(rejectTag) && /reject/i.test(tagText(html, rejectTag!)),
    '"Accept All" and "Reject All" are both real, labelled <button>s',
    'Misconception: reject as a link/anchor, or a vaguely labelled control, is not a choice. Re-read Lab 2.'))
  const aTokens = classTokens(acceptTag)
  const rTokens = classTokens(rejectTag)
  const shared = aTokens.filter((t) => rTokens.includes(t))
  checks.push(diag(!!acceptTag && !!rejectTag && rTokens.length >= 3 && shared.length >= 2 &&
    rTokens.some((t) => /^(text-sm|text-base|text-lg|text-xl)$/.test(t)) && rTokens.some((t) => /^(px|py)-/.test(t)),
    '"Reject All" has equal visual weight to Accept (shared sizing/padding, readable size)',
    'Misconception: any class attribute is “styled”. Compare Reject against Accept — a 10px grey control fails.'))
  checks.push(diag(!/<input\b[^>]*\bchecked\b/i.test(html),
    'No pre-ticked checkboxes',
    'Misconception: pre-ticked = consent. Remove the checked attributes entirely.'))
  const closeSaves = closeTags.some((t) => /saveconsent|rejectall|\baccept\b/i.test(htmlAttr(t, 'onclick') ?? ''))
  const straySave = htmlTags(html).some((t) => /saveconsent/i.test(htmlAttr(t, 'onclick') ?? '') && htmlAttr(t, 'data-action') !== 'accept')
  checks.push(diag(closeTags.length > 0 && !closeSaves && !straySave,
    'Close (data-action="close") is inert — no consent handler on it or anywhere except Accept',
    'Misconception: fixing only the X tag while another element still saves consent on dismiss. Inspect every handler.'))
  checks.push(diag(!hasTimerPressure(html),
    'No countdown-timer pressure ("accept in 10 seconds", "within ten seconds", timer elements)',
    'Misconception: writing the countdown in words or moving it to an id escapes the check. Pressure copy in any form fails.'))
  checks.push(diag(!/\b(must accept|you have no choice|accept to continue|enable cookies to use|by closing you accept|accept all to continue|consent required to continue|only use the site if|or leave the site)\b/i.test(html),
    'No cookie-wall / forced-continuity copy',
    'Misconception: paraphrasing “must accept” as “only use the site if…” is still a cookie wall. Refusal must be possible.'))
  checks.push(diag(htmlTags(html).some((t) => /^<a\b/i.test(t) && /^(?!#).*?(privacy|cookie)/i.test(htmlAttr(t, 'href') ?? '')),
    'A real <a href> privacy / cookie-policy link is present (not just the word “privacy” in prose)',
    'Misconception: mentioning privacy in a sentence is transparency. It needs a working link.'))
  return checks
}

function verifyProject3(draft: string): CheckResult[] {
  // Sequence-strict, all four signals every time: default → accept → reject
  // → revoke must emit exactly four calls, in order. Existence of one
  // granting update somewhere proves nothing; neither does denying only
  // two of the four signals on reject/revoke.
  const checks: CheckResult[] = []
  const SIGNALS = ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization']
  const runSeq = (actions: string[]): unknown[][] | null => {
    const log: unknown[][] = []
    const gtag = (...args: unknown[]) => { log.push(args) }
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('gtag', `"use strict";\n${draft}\n${actions.map((a) => `dispatchConsentMode(${JSON.stringify(a)});`).join('\n')}`)
      fn(gtag)
      return log
    } catch { return null }
  }
  const matches = (call: unknown[] | undefined, mode: string, state: string) =>
    !!call && call[0] === 'consent' && call[1] === mode &&
    SIGNALS.every((k) => (call[2] as Record<string, string>)[k] === state)
  const log = runSeq(['default', 'accept', 'reject', 'revoke'])
  if (!log) return [{ ok: false, label: 'dispatchConsentMode threw — re-read Lab 7’s two-verb model (default once, update on action).' }]
  checks.push(diag(log.length === 4 && matches(log[0], 'default', 'denied'),
    'Sequence: default first, ALL FOUR signals denied (incl. ad_user_data + ad_personalization)',
    'Misconception: defaulting only the two obvious signals. The baseline denies every Consent Mode signal.'))
  checks.push(diag(matches(log[1], 'update', 'granted'),
    'Sequence: accept grants ALL FOUR signals, set per-signal (no shared toggle)',
    'Misconception: one grant flag for everything. Accept must set each signal individually.'))
  checks.push(diag(matches(log[2], 'update', 'denied'),
    'Sequence: reject denies ALL FOUR signals',
    'Misconception: revoking only ad_storage/analytics_storage. ad_user_data and ad_personalization are still personal data.'))
  checks.push(diag(matches(log[3], 'update', 'denied'),
    'Sequence: revoke (withdrawal) ends denied on ALL FOUR signals, exactly like reject',
    'Misconception: withdrawal is weaker than rejection. Art. 7(3): withdrawal must be as easy as giving consent.'))
  const log2 = runSeq(['default', 'revoke', 'accept'])
  checks.push(diag(!!log2 && log2.length === 3 && matches(log2[0], 'default', 'denied') && matches(log2[1], 'update', 'denied') && matches(log2[2], 'update', 'granted'),
    'Sequence default→revoke→accept ends granted (last action wins, no sticky denial)',
    'Misconception: once denied, always denied. Each action emits a fresh full update.'))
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

/** Distinctive reason terms per rule family: a generic "FIRE"/"DROP" reason
 *  (or the word "consent" alone) cannot pass. */
function reasonTerms(rule: string): string[] {
  if (rule.startsWith('R1')) return ['essential', 'exempt', 'strictly']
  if (rule.startsWith('R2')) return ['gpc', 'opt-in', 'tcf']
  if (rule.startsWith('R3')) return ['opt-in', 'tcf', 'consent']
  if (rule.startsWith('R4')) return ['usp', 'opt-out', 'malformed']
  if (rule.startsWith('R5')) return ['pipl', 'explicit', 'consent']
  if (rule.includes('Art. 31')) return ['31']
  if (rule.includes('Art. 28')) return ['28', 'notice', '外部送信']
  if (rule.includes('Art. 20')) return ['20']
  if (rule.includes('self-return')) return ['self-return', 'first-party']
  if (rule.includes('外部送信')) return ['外部送信', 'notice', 'first-party', 'allow']
  return ['japan', 'allow', 'notice']
}

function verifyProject5(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  FINAL_EXAM_CASES.forEach((c, i) => {
    const r = runLearner<{ action?: string; reason?: string }>(
      draft,
      `const ev = ${JSON.stringify(c.ev)}; return decide(ev);`,
    )
    const reason = typeof r.value?.reason === 'string' ? r.value.reason : ''
    const reasonOk = reason.length > 0 && reasonTerms(c.rule).some((t) => reason.toLowerCase().includes(t.toLowerCase()))
    const ok = r.ok && !!r.value && r.value.action === c.expect && reasonOk
    checks.push(diag(ok,
      `Case ${i + 1} (${c.ev.region}/${c.ev.category}, expected ${c.expect}) — action and reason name the rule`,
      r.ok
        ? `Misconception: action="${r.value?.action ?? '—'}" or a reason that does not name the governing rule. ${c.rule} — make the reason cite the rule (e.g. Art. 31 / TCF / USP / GPC).`
        : `decide() threw: ${r.error}`))
  })
  // TCF shape probes (beyond FINAL_EXAM_CASES): a non-null placeholder string
  // is not a TCF string. With consent granted, malformed tcStrings must DROP
  // — including strings that pass a bare startsWith('C') check but fail the
  // full shape (too short, illegal character), and a well-formed one must FIRE.
  for (const bad of ['garbage', '', '1YNN', 'Cabc', 'C1234567!']) {
    const probe = { region: 'EU', gpc: false, usap: '1NNN', tcString: bad, consent: { analytics: true, marketing: true }, category: 'marketing' }
    const r = runLearner<{ action?: string }>(draft, `return decide(${JSON.stringify(probe)});`)
    checks.push(diag(r.ok && r.value?.action === 'DROP',
      `TCF probe: tcString=${JSON.stringify(bad)} with consent granted → DROP (a non-null string is not a TCF string)`,
      'Misconception: any truthy tcString (or a bare "C" prefix) counts as TCF. Validate the full shape — base64-like, starting with "C", 9+ chars; fail closed otherwise.'))
  }
  const goodProbe = { region: 'EU', gpc: false, usap: '1NNN', tcString: 'C9xYk2mQv7Rt4Lp8NwZ1Ab', consent: { analytics: true, marketing: true }, category: 'marketing' }
  const gr = runLearner<{ action?: string }>(draft, `return decide(${JSON.stringify(goodProbe)});`)
  checks.push(diag(gr.ok && gr.value?.action === 'FIRE',
    `TCF probe: well-formed tcString=${JSON.stringify(goodProbe.tcString)} with consent granted → FIRE (shape validation must not reject real strings)`,
    'Misconception: shape validation rejects everything (or only accepts the literal "TCP_STRING" placeholder). Accept base64-like "C…" strings of 9+ chars; DROP only malformed ones.'))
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
  // TODO: null/malformed -> true; stale version -> true; else false.
  // Age alone NEVER expires EU/UK consent (12 months is a US opt-out
  // re-ask window only).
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
//       AND a well-formed tcString (base64-like, starts with "C", 9+ chars —
//       a bare startsWith('C') check is not enough). Anything missing or
//       malformed = DROP (fail closed).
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
  if (!saved || typeof saved !== 'object') return true;               // never asked / malformed
  if (typeof saved.version !== 'number' || saved.version < currentVersion) return true; // policy changed
  return false; // age alone never expires EU/UK consent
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

  proj4: JSON.stringify(Object.fromEntries([
    ...SCENARIOS.map((s) => [s.id, s.key]),
    ['s1_fix', 'Block the Meta pixel until marketing consent is recorded (text/plain until granted).'],
    ['s2_fix', 'Make Reject a real, equally weighted button beside Accept; remove micro-text styling.'],
    ['s4_fix', 'Store version, timestamp, and consentId with every decision so it is audit-grade.'],
    ['s5_fix', 'Re-prompt on material policy change and stop granting from stale-version receipts.'],
    ['s7_fix', 'Make the close button inert; only explicit Accept/Reject record consent.'],
  ]), null, 2),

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
    // A TCF string is base64-like, 9+ chars, starting "C" (real) or "T"
    // (this course's TCP_STRING placeholder); any other truthy string fails closed.
    const hasTcf = typeof event.tcString === 'string' && /^[CT][0-9A-Za-z_-]{8,}$/.test(event.tcString);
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

const P_HINTS: Record<string, string[]> = {
  proj1: [
    'Every piece already exists in Labs 3–6 — this is integration, not new theory.',
    'Assemble the loader, receipt factory, re-prompt guard, GPC boolean and region config, then make one function’s output feed the next.',
    'loadTrackers gates per category (essential always). shouldShowBanner: null/malformed → true; version missing or < current → true; else false (age alone never expires). shouldHonorGPC: !!(nav && nav.globalPrivacyControl === true). EU blocking opt-in, US non-blocking opt-out + footerLink.',
  ],
  proj2: [
    'Fix choice symmetry and consent integrity — dismissal must never record a decision.',
    'Audit each defect class in turn: pre-ticked state, reject control, close handler, pressure copy, discoverability of the policy.',
    'Reject becomes a <button data-action="reject"> sharing Accept’s sizing/padding; delete checked; ✕ gets data-action="close" with no consent handler; drop timer/forced-continuity copy; add a real <a href="/privacy"> link.',
  ],
  proj3: [
    'Baseline first, then one update per action — every action covers every signal.',
    'Only the first call differs in verb; all later calls share one shape, with the state derived from the action.',
    'if (action === "default") gtag("consent","default", all four denied); else state = action === "accept" ? granted : denied for all four (reject and revoke identical — Art. 7(3)).',
  ],
  proj4: [
    'Severity first: is the violation live, fixable before launch, or correct as-is?',
    'For each scenario ask who the visitor is, what was written and when, and whether consent could even have been valid.',
    'Blocker: pixel before consent, dismissal writing cookies. Fail: asymmetric reject, boolean-only receipts, stale-version grants. Pass: GPC honored, essential-only exemption, US footer opt-out. Defective scenarios need a concrete remediation note (≥20 chars).',
  ],
  proj5: [
    'Order of evaluation decides the traps — exemption, then Japan, then GPC, then region.',
    'Each region branch is a conjunction of guards that fails closed; write early returns and make every reason name its rule.',
    'R1 essential → FIRE. JP: sensitive (Art. 20) / recipientMatches (Art. 31, domestic too) / personal+foreign+!adequate+!equivalent (Art. 28, consent AND disclosureGiven) → consent-gated; external send, not self-return → FIRE (notice). US: gpc+marketing → DROP; USP must match /^1[YN][YN][YN]$/, chars 2/3 Y → DROP. EU/UK: consent AND tcString matching /^[CT][0-9A-Za-z_-]{8,}$/ else DROP. CN: explicit consent only.',
  ],
}

export const PROJECTS: ProjectDef[] = [
  {
    id: 'proj1', index: 1, title: 'Build a Mini CMP SDK', estTime: '45 min',
    brief: (
      <p>The capstone build: assemble everything from Labs 3–6 into one production-shaped consent engine module — prior script blocking, consent receipts with versioning, GPC handling, and regional config. The verifier also runs one end-to-end flow: a saved receipt re-shows nothing and drives the loader with exactly its categories. This is the artifact you put in a portfolio and talk about in interviews.</p>
    ),
    milestones: ['loadTrackers passes partial-grant scenarios', 'saveConsent emits an audit-grade receipt', 'shouldShowBanner handles null, stale version, and malformed receipts (age alone never expires)', 'GPC honored gracefully', 'Regional config correct', 'Receipt drives the loader end-to-end'],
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
      <p>The skill that gets you paid: reading a live setup and calling it. Eight scenarios, three verdicts each — Compliant, Non-compliant, or Blocker — plus a remediation note for every defective one. Your score is the audit.</p>
    ),
    milestones: ['8/8 correct verdicts', 'Remediation note for every Non-compliant / Blocker scenario'],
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
export function getProjectHint(id: string): string[] { return P_HINTS[id] ?? [] }

/* Re-export for App wiring */
export const _ProjectTaskComponents: Record<string, React.ComponentType<TaskProps>> = {
  proj4: Lab4ProjectTask,
}