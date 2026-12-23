import React, { useMemo, useState } from 'react'
import type { LabDef, TaskProps, CheckResult } from '../types'
import CodeEditor from '../components/CodeEditor'
import Checkpoint from '../components/Checkpoint'
import {
  TRACKERS, L1_KEY, emptyL1Answers, runLearner,
} from '../engine'
import { LAB14_STARTER, LAB14_SOLUTION, verifyLab14 } from './lab14'

/* ------------------------------------------------------------------ */
/* Shared content helpers                                               */
/* ------------------------------------------------------------------ */

const C = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[12px] text-amber-300">{children}</code>
)
const H = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mt-4 mb-1 text-[13px] font-bold uppercase tracking-wider text-cyan-400">{children}</h3>
)
const P = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-2 text-[13.5px] leading-relaxed text-slate-300">{children}</p>
)
const Li = ({ children }: { children: React.ReactNode }) => (
  <li className="mb-1 ml-4 list-disc text-[13.5px] leading-relaxed text-slate-300">{children}</li>
)

/* ------------------------------------------------------------------ */
/* Runnable concept demo — the IT-Quest rhythm: see the mechanic work    */
/* BEFORE you are asked to implement it yourself.                       */
/* ------------------------------------------------------------------ */

function demoFmt(a: unknown): string {
  if (typeof a === 'string') return a
  if (a === undefined) return 'undefined'
  if (a === null) return 'null'
  try { const j = JSON.stringify(a); return j ?? String(a) } catch { return String(a) }
}

function LabDemo({ title, code }: { title: string; code: string }) {
  const [draft, setDraft] = useState(code)
  const [output, setOutput] = useState<{ text: string; isError: boolean }[] | null>(null)

  const run = () => {
    const lines: { text: string; isError: boolean }[] = []
    const shim = {
      log: (...a: unknown[]) => lines.push({ text: a.map(demoFmt).join(' '), isError: false }),
      info: (...a: unknown[]) => lines.push({ text: a.map(demoFmt).join(' '), isError: false }),
      warn: (...a: unknown[]) => lines.push({ text: a.map(demoFmt).join(' '), isError: true }),
      error: (...a: unknown[]) => lines.push({ text: a.map(demoFmt).join(' '), isError: true }),
      table: (v: unknown) => lines.push({ text: demoFmt(v), isError: false }),
    }
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('console', `"use strict";\n${draft}`)
      fn(shim)
      if (!lines.length) lines.push({ text: '(ran cleanly — no output. Add a console.log to see values.)', isError: false })
    } catch (e) {
      lines.push({ text: e instanceof Error ? `${e.name}: ${e.message}` : String(e), isError: true })
    }
    setOutput(lines)
  }

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-cyan-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-3 py-1">
        <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-500">▶ try it — {title} (edit, then run)</span>
        <button
          onClick={run}
          className="rounded-md bg-emerald-700 min-h-11 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
        >
          Run
        </button>
      </div>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        rows={Math.max(draft.split('\n').length, 3)}
        className="block w-full resize-y bg-[#0d1220] p-3 font-mono text-base leading-relaxed text-slate-300 focus:ring-1 focus:ring-cyan-700/60"
      />
      {output && (
        <div className="border-t border-slate-800 bg-black/40 px-3 py-2">
          {output.map((l, j) => (
            <div key={j} className={`font-mono text-[12px] leading-relaxed ${l.isError ? 'text-red-400' : 'text-emerald-300'}`}>
              {l.isError ? '✗ ' : '→ '}{l.text}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Append a misconception + re-read pointer, but only on failure. */
function diag(ok: boolean, label: string, diagnosis: string): CheckResult {
  return { ok, label: ok ? label : `${label} — ${diagnosis}` }
}

/** Strip JS comments so static-analysis verifiers grade CODE, not prose. */
function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1 ')
}

/** Strip comments AND string/template literals (Lab 12): a token that only
 *  appears inside a string or a comment cannot satisfy a check. */
function stripJsStringsAndComments(code: string): string {
  let out = ''
  let i = 0
  while (i < code.length) {
    const c = code[i]
    const next = code[i + 1]
    if (c === '/' && next === '/') { while (i < code.length && code[i] !== '\n') i++; continue }
    if (c === '/' && next === '*') { i += 2; while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++; i += 2; continue }
    if (c === "'" || c === '"' || c === '`') {
      const q = c; i++
      while (i < code.length) { if (code[i] === '\\') { i += 2; continue } if (code[i] === q) { i++; break } i++ }
      out += ' '
      continue
    }
    out += c; i++
  }
  return out
}

/* --- HTML banner audit helpers (Lab 2 / Project 2) --- */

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

/* ------------------------------------------------------------------ */
/* Lab 1 task: tracker categorization matrix                           */
/* ------------------------------------------------------------------ */

function Lab1Task({ draft, setDraft }: TaskProps) {
  const answers = useMemo(() => {
    try {
      const parsed = JSON.parse(draft)
      if (parsed && typeof parsed === 'object') return parsed
    } catch { /* fall through */ }
    return emptyL1Answers() as Record<string, { category: string; eu: boolean; us: boolean }>
  }, [draft])

  const update = (id: string, patch: Record<string, unknown>) => {
    const next = { ...answers, [id]: { ...(answers[id] ?? { category: 'essential', eu: false, us: false }), ...patch } }
    setDraft(JSON.stringify(next, null, 2))
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-slate-700 text-[11px] uppercase tracking-wider text-slate-400">
            <th className="py-2 pr-2">Tracker</th>
            <th className="py-2 pr-2">Category</th>
            <th className="py-2 pr-2 text-center">Consent req. in EU?</th>
            <th className="py-2 text-center">Consent req. in US?</th>
          </tr>
        </thead>
        <tbody>
          {TRACKERS.map((t) => {
            const a = answers[t.id] ?? { category: 'essential', eu: false, us: false }
            return (
              <tr key={t.id} className="border-b border-slate-800/70 align-top">
                <td className="py-2.5 pr-2">
                  <div className="font-mono text-[12px] text-emerald-300">{t.name}</div>
                  <div className="text-[11px] text-slate-400">{t.host}</div>
                </td>
                <td className="py-2.5 pr-2">
                  <select
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-base text-slate-200"
                    value={a.category}
                    onChange={(e) => update(t.id, { category: e.target.value })}
                  >
                    <option value="essential">Essential</option>
                    <option value="functional">Functional</option>
                    <option value="analytics">Analytics</option>
                    <option value="marketing">Marketing</option>
                  </select>
                </td>
                <td className="py-2.5 pr-2 text-center">
                  <Toggle checked={!!a.eu} onChange={(v) => update(t.id, { eu: v })} labelOn="Yes — opt-in" labelOff="No — exempt" />
                </td>
                <td className="py-2.5 text-center">
                  <Toggle checked={!!a.us} onChange={(v) => update(t.id, { us: v })} labelOn="Yes — opt-in" labelOff="No — opt-out" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[11.5px] text-slate-400">
        Tip: “US” here means the CCPA/CPRA opt-out regime. A tracker can still be restricted in the US (e.g. GPC, sensitive data) — think about what “consent required” means in each regime.
      </p>
    </div>
  )
}

function Toggle({ checked, onChange, labelOn, labelOff }: { checked: boolean; onChange: (v: boolean) => void; labelOn: string; labelOff: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`inline-flex min-w-[110px] items-center justify-center rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
        checked ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300' : 'border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-600'
      }`}
    >
      {checked ? labelOn : labelOff}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Code-task wrapper for labs 2–7                                        */
/* ------------------------------------------------------------------ */

function CodeTask({ draft, setDraft, height = 300 }: TaskProps & { height?: number }) {
  return <CodeEditor value={draft} onChange={setDraft} height={height} />
}

/* ------------------------------------------------------------------ */
/* Verification engines — these ACTUALLY run the learner's code          */
/* ------------------------------------------------------------------ */

function verifyLab1(draft: string): CheckResult[] {
  let answers: Record<string, { category: string; eu: boolean; us: boolean }> = {}
  try { answers = JSON.parse(draft) } catch { answers = {} }
  const checks: CheckResult[] = []
  for (const t of TRACKERS) {
    const a = answers[t.id]
    const key = L1_KEY[t.id]
    checks.push(diag(!!a && a.category === key.category,
      `${t.name} → category should be “${key.category}”`,
      'Misconception: first-party / “useful” is not a category — ask whether the service works without it (essential) and who the data serves. Re-read the four categories above.'))
    checks.push(diag(!!a && !!a.eu === key.eu,
      `${t.name} → EU prior consent required? ${key.eu ? 'YES (not exempt — ePrivacy applies)' : 'NO (strictly necessary exemption)'}`,
      key.eu
        ? 'Misconception: first-party analytics is not exempt in the EU — the “first-party analytics exception” is a myth. Re-read the Analytics bullet.'
        : 'Misconception: only storage the service “would be unavailable” without is exempt. Re-read the Essential bullet.'))
    checks.push(diag(!!a && !!a.us === key.us,
      `${t.name} → US prior consent required? ${key.us ? 'YES' : 'NO (opt-out regime — but GPC & sale rules still bind)'}`,
      'Misconception: “no prior consent” (US opt-out) is not “unregulated” — sale/share and GPC still bind. Re-read the US mental-model bullet.'))
  }
  return checks
}

function verifyLab2(draft: string): CheckResult[] {
  // Behavioural proxy for static HTML: parse the actual tags, compare the
  // Accept and Reject controls against EACH OTHER, and inspect every
  // element that could record consent — not just data-action="close" tags.
  const html = stripHtmlComments(draft || '')
  const checks: CheckResult[] = []
  const acceptTag = findActionTag(html, 'accept')
  const rejectTag = findActionTag(html, 'reject')
  const closeTags = htmlTags(html).filter((t) => htmlAttr(t, 'data-action') === 'close')

  const isButton = (t: string | null) => !!t && /^<button\b/i.test(t)
  checks.push(diag(isButton(acceptTag),
    '"Accept All" is a real <button data-action="accept">',
    'Misconception: a span/anchor wired by JS is not an equal, accessible control. Re-read “Equal visual weight” above.'))
  checks.push(diag(isButton(rejectTag),
    '"Reject All" is a real <button data-action="reject"> (not a buried link)',
    'Misconception: reject-as-link is the dark pattern itself. Re-read the Checkpoint on compliant Reject.'))
  checks.push(diag(!!rejectTag && /reject/i.test(tagText(html, rejectTag)),
    '"Reject All" button is labelled Reject (not “no thanks” / micro-text)',
    'Misconception: hiding the reject label behind vague wording defeats choice symmetry. Re-read “Equal visual weight”.'))

  const aTokens = classTokens(acceptTag)
  const rTokens = classTokens(rejectTag)
  const shared = aTokens.filter((t) => rTokens.includes(t))
  const sized = (tokens: string[]) => tokens.some((t) => /^(text-sm|text-base|text-lg|text-xl)$/.test(t)) && tokens.some((t) => /^(px|py)-/.test(t))
  checks.push(diag(!!acceptTag && !!rejectTag && rTokens.length >= 3 && shared.length >= 2 && sized(rTokens) && !/text-\[(?:9|10|11)px\]/.test(rTokens.join(' ')),
    '"Reject All" has equal visual weight to Accept (same control, comparable size/padding, shared styling)',
    'Misconception: two class tokens is not symmetry — compare Reject against Accept directly: shared sizing/padding and a readable font size. Re-read the Checkpoint on compliant Reject.'))

  checks.push(diag(!/<input\b[^>]*\bchecked\b/i.test(html),
    'No pre-ticked checkboxes (GDPR Art. 4(11) — consent must be a free, specific, informed action)',
    'Misconception: a pre-ticked box reads as consent. It is silence, not consent (CJEU Planet49). Re-read “No pre-ticked boxes”.'))

  const closeSaves = closeTags.some((t) => {
    const onclick = (htmlAttr(t, 'onclick') ?? '').toLowerCase()
    return /saveconsent|rejectall|\baccept\b/.test(onclick)
  })
  const straySave = htmlTags(html).some((t) => {
    const onclick = (htmlAttr(t, 'onclick') ?? '').toLowerCase()
    return /saveconsent/.test(onclick) && htmlAttr(t, 'data-action') !== 'accept'
  })
  checks.push(diag(closeTags.length > 0 && !closeSaves && !straySave,
    'Closing via X / dismiss does NOT count as consent (no saveConsent handler anywhere except Accept)',
    'Misconception: dismissal is being recorded as consent. Inspect EVERY element\'s handler, not just the X tag. Re-read “Dismissal ≠ consent”.'))

  checks.push(diag(!/\b(must accept|you have no choice|accept to continue|enable cookies to use|by closing you accept|accept all to continue|consent required to continue)\b/i.test(html),
    'No manipulative / forced-continuity copy',
    'Misconception: “accept to continue” makes refusal impossible — that is forced continuity. Re-read “Plain language”.'))
  return checks
}

function verifyLab3(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  const mkScripts = () => [
    { type: 'text/plain', dataset: { category: 'analytics' }, src: 'https://www.google-analytics.com/g/collect' },
    { type: 'text/plain', dataset: { category: 'marketing' }, src: 'https://connect.facebook.net/en_US/fbevents.js' },
    { type: 'text/plain', dataset: { category: 'functional' }, src: 'https://cdn.hjassets.com/146132/hj.js' },
    { type: 'text/javascript', dataset: { category: 'essential' }, src: '/js/cart.js' },
  ]
  type MockScript = { type: string; dataset: { category: string }; src: string }

  const run = (consent: { functional: boolean; analytics: boolean; marketing: boolean }): MockScript[] | null => {
    const scripts = mkScripts()
    const res = runLearner<MockScript[]>(draft, `return loadTrackers(${JSON.stringify(scripts)}, ${JSON.stringify(consent)});`)
    if (!res.ok) { checks.push({ ok: false, label: `Your loadTrackers threw: ${res.error}` }); return null }
    return res.value ?? null
  }

  // Test 1: nothing consented → nothing activated
  const s1 = run({ functional: false, analytics: false, marketing: false })
  if (s1) {
    const activated = s1.filter((s) => s.type === 'text/javascript' && s.dataset.category !== 'essential').length
    checks.push({ ok: activated === 0, label: `Consent = all false → 0 trackers activated (found ${activated})` })
  }
  // Test 2: only functional consented → only functional fires
  const s2 = run({ functional: true, analytics: false, marketing: false })
  if (s2) {
    const on = s2.filter((s) => s.type === 'text/javascript' && s.dataset.category !== 'essential').map((s) => s.dataset.category).sort()
    checks.push({ ok: on.length === 1 && on[0] === 'functional', label: `Consent = functional only → exactly [functional] activated (found ${JSON.stringify(on)})` })
  }
  // Test 3: everything consented → all three fire
  const s3 = run({ functional: true, analytics: true, marketing: true })
  if (s3) {
    const on = s3.filter((s) => s.type === 'text/javascript' && s.dataset.category !== 'essential').length
    checks.push({ ok: on === 3, label: `Consent = all true → all 3 trackers activated (found ${on})` })
  }
  // Test 4: essential script never downgraded
  const s4 = run({ functional: false, analytics: false, marketing: false })
  if (s4) {
    const ess = s4.find((s) => s.dataset.category === 'essential')
    checks.push(diag(!!ess && ess.type === 'text/javascript',
      'Essential script stays active in every scenario (never downgraded)',
      'Misconception: essential is gated by consent like everything else. It is the exemption — keep it text/javascript. Re-read “The technique”.'))
  }
  // Test 5: partial grants — analytics only (functional/marketing must stay inert)
  const s5 = run({ functional: false, analytics: true, marketing: false })
  if (s5) {
    const on = s5.filter((s) => s.type === 'text/javascript' && s.dataset.category !== 'essential').map((s) => s.dataset.category).sort()
    checks.push(diag(on.length === 1 && on[0] === 'analytics',
      `Consent = analytics only → exactly [analytics] activated (found ${JSON.stringify(on)})`,
      'Misconception: any single grant activates every category (a scalar any-grant bug). Gate per category. Re-read the consent-object lookup in the hint.'))
  }
  // Test 6: marketing only
  const s6 = run({ functional: false, analytics: false, marketing: true })
  if (s6) {
    const on = s6.filter((s) => s.type === 'text/javascript' && s.dataset.category !== 'essential').map((s) => s.dataset.category).sort()
    checks.push(diag(on.length === 1 && on[0] === 'marketing',
      `Consent = marketing only → exactly [marketing] activated (found ${JSON.stringify(on)})`,
      'Misconception: marketing and analytics share one switch. They are separate categories with separate decisions.'))
  }
  // Test 7: an unknown category is never activated by a grant
  const unkRes = runLearner<MockScript[]>(draft, `return loadTrackers([{ type: 'text/plain', dataset: { category: 'unknown' }, src: 'https://example.com/x.js' }], { functional: true, analytics: true, marketing: true });`)
  checks.push(diag(unkRes.ok && unkRes.value?.[0]?.type === 'text/plain',
    'Unknown category stays text/plain even when every known category is granted',
    'Misconception: “not essential → activate if anything is granted”. Unknown categories fail closed. Re-read the consent lookup.'))
  return checks
}

function verifyLab4(draft: string): CheckResult[] {
  const checks: CheckResult[] = []

  // Receipt shape + uniqueness: two calls must mint different consentIds.
  const r = runLearner<any[]>(draft, `return [saveConsent({ functional: false, analytics: true, marketing: false }), saveConsent({ functional: false, analytics: true, marketing: false })];`)
  if (!r.ok) {
    checks.push({ ok: false, label: `saveConsent threw: ${r.error}` })
  } else if (Array.isArray(r.value) && r.value.length === 2) {
    const [rec, rec2] = r.value
    checks.push(diag(!!rec && typeof rec === 'object', 'saveConsent returns a receipt object',
      'Misconception: returning the raw categories object is not a receipt. Stamp version/timestamp/id. Re-read “Anatomy of a receipt”.'))
    if (rec && typeof rec === 'object') {
      checks.push(diag(rec.categories?.functional === false && rec.categories?.analytics === true && rec.categories?.marketing === false,
        'Receipt stores the exact category choices (per-category, including denials)',
        'Misconception: storing only the granted categories loses the denials — a receipt must prove what was refused too.'))
      checks.push(diag(rec.version === 3, 'Receipt stamps the current policy version (v3)',
        'Misconception: version is cosmetic. Without it a policy change cannot invalidate old receipts.'))
      checks.push(diag(typeof rec.timestamp === 'number' && Math.abs(Date.now() - rec.timestamp) < 10000, 'Receipt timestamp is “now”',
        'Misconception: a missing/fixed timestamp makes the receipt unauditable. Use the decision time.'))
      checks.push(diag(typeof rec.consentId === 'string' && rec.consentId.length >= 8 && rec.consentId !== rec2?.consentId,
        'Receipt carries a unique consentId per call (tamper-evidence)',
        'Misconception: a constant consentId (or Math.random alone reused) cannot correlate decisions. Mint a fresh id each call.'))
    }
  } else {
    checks.push({ ok: false, label: 'saveConsent did not return two receipts for the uniqueness check' })
  }

  // shouldShowBanner logic. Age alone NEVER expires EU/UK consent — the
  // 12-month figure is a US opt-out re-ask window only (review f14/q18).
  const cases: Array<{ saved: any; expect: boolean; label: string; why: string }> = [
    { saved: null, expect: true, label: 'shouldShowBanner(null, 3) → true (never asked)', why: 'Misconception: treating “no record” as consent. No decision = ask.' },
    { saved: { version: 2, timestamp: Date.now() }, expect: true, label: 'shouldShowBanner(v2 receipt, current v3) → true (policy changed → re-prompt)', why: 'Misconception: a stale-version receipt still covers the new policy. It does not — re-prompt on material change.' },
    { saved: { version: 3, timestamp: Date.now() }, expect: false, label: 'shouldShowBanner(fresh v3 receipt, v3) → false (no nagging)', why: 'Misconception: re-asking a valid, current receipt. That is nagging, itself a dark pattern.' },
    { saved: { version: 3, timestamp: Date.now() - 400 * 86400000 }, expect: false, label: 'shouldShowBanner(400-day-old v3 receipt, v3) → false (age alone does not expire EU/UK consent)', why: 'Misconception: “consent expires after 12 months” as a universal rule. 12 months is a US opt-out re-ask window only; a current-version EU/UK receipt stays valid. Re-read the re-prompt matrix.' },
    { saved: {}, expect: true, label: 'shouldShowBanner({}, 3) → true (malformed receipt with no version fails closed)', why: 'Misconception: missing version is treated as current. A receipt that cannot prove its version must re-prompt.' },
  ]
  for (const c of cases) {
    const res = runLearner<boolean>(draft, `return shouldShowBanner(${JSON.stringify(c.saved)}, 3);`)
    if (!res.ok) { checks.push({ ok: false, label: `shouldShowBanner case threw: ${res.error}` }); continue }
    checks.push(diag(res.value === c.expect, c.label, c.why))
  }
  return checks
}

function verifyLab5(draft: string): CheckResult[] {
  const res = runLearner<any>(draft, `return typeof bannerConfig !== 'undefined' ? bannerConfig : null;`)
  if (!res.ok) return [{ ok: false, label: `Your config threw: ${res.error}` }]
  const cfg = res.value
  if (!cfg || typeof cfg !== 'object') return [{ ok: false, label: 'Define a `bannerConfig` object with EU and US keys' }]
  const checks: CheckResult[] = []
  checks.push(diag(!!cfg.EU && cfg.EU.mode === 'opt-in', 'EU/EEA mode is strict prior opt-in',
    'Misconception: EU consent can be collected after trackers fire. Prior means prior — re-read “EU / EEA / UK”.'))
  checks.push(diag(!!cfg.EU && cfg.EU.blocking === true, 'EU banner is BLOCKING (trackers held until consent)',
    'Misconception: a non-blocking EU banner still “gates” trackers. It does not — blocking is what makes opt-in real.'))
  checks.push(diag(!!cfg.US && cfg.US.mode === 'opt-out', 'US mode is opt-out',
    'Misconception: every region needs prior opt-in. US state laws are opt-out by default — re-read “US state laws”.'))
  checks.push(diag(!!cfg.US && cfg.US.blocking === false, 'US banner is NON-BLOCKING (site usable before choice)',
    'Misconception: blocking the US site before any choice. Opt-out means the site runs until the visitor opts out.'))
  checks.push(diag(!!cfg.US && cfg.US.footerLink === true, 'US footer exposes a “Do Not Sell or Share / Your Privacy Choices” link',
    'Misconception: opt-out rights exist without a discoverable mechanism. The footer link IS the mechanism.'))
  return checks
}

function verifyLab6(draft: string): CheckResult[] {
  const cases: Array<{ nav: any; expect: boolean; label: string; why: string }> = [
    { nav: { globalPrivacyControl: true }, expect: true, label: 'GPC = true → honor the signal (block marketing/sale)', why: 'Misconception: GPC is advisory. California law treats it as a valid opt-out — honor it before the banner renders.' },
    { nav: { globalPrivacyControl: false }, expect: false, label: 'GPC = false → do not block', why: 'Misconception: the mere presence of the property means opt-out. Only true counts.' },
    { nav: {}, expect: false, label: 'GPC missing → graceful false (no crash)', why: 'Misconception: an absent signal crashes or defaults to blocked. Absent = not opted out.' },
    { nav: null, expect: false, label: 'nav = null → graceful false (no crash)', why: 'Misconception: unguarded nav.globalPrivacyControl. Guard null first.' },
    { nav: { globalPrivacyControl: 1 }, expect: false, label: 'GPC = 1 (truthy, not boolean true) → false (strict check)', why: 'Misconception: truthiness is good enough. The spec signal is a boolean — check === true, not !!value.' },
    { nav: { globalPrivacyControl: 'true' }, expect: false, label: 'GPC = "true" (string) → false (strict check)', why: 'Misconception: a truthy string is the signal. It is not — strict boolean only.' },
  ]
  const checks: CheckResult[] = []
  for (const c of cases) {
    const res = runLearner<boolean>(draft, `return shouldHonorGPC(${c.nav === null ? 'null' : JSON.stringify(c.nav)});`)
    if (!res.ok) { checks.push({ ok: false, label: `shouldHonorGPC case threw: ${res.error}` }); continue }
    checks.push(diag(res.value === c.expect, c.label, c.why))
  }
  return checks
}

const CM_SIGNALS = ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization']

function runConsentSequence(draft: string, actions: string[]): unknown[][] | null {
  const log: unknown[][] = []
  const gtag = (...args: unknown[]) => { log.push(args) }
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('gtag', `"use strict";\n${draft}\n${actions.map((a) => `dispatchConsentMode(${JSON.stringify(a)});`).join('\n')}`)
    fn(gtag)
    return log
  } catch {
    return null
  }
}

function callMatches(call: unknown[] | undefined, mode: string, state: string): boolean {
  if (!call || call[0] !== 'consent' || call[1] !== mode) return false
  const o = (call[2] ?? {}) as Record<string, string>
  return CM_SIGNALS.every((k) => o[k] === state)
}

function verifyLab7(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  // Sequence-strict: default -> accept -> reject must produce EXACTLY those
  // three calls in order, each with all four signals set. Existence of any
  // granting/denying call anywhere proves nothing.
  const log = runConsentSequence(draft, ['default', 'accept', 'reject'])
  if (!log) return [{ ok: false, label: 'dispatchConsentMode threw — re-read the two-verb model (default once, update on action) above.' }]
  checks.push(diag(log.length === 3 && callMatches(log[0], 'default', 'denied'),
    'Sequence default→accept→reject: first call is gtag("consent","default", all four denied)',
    'Misconception: the baseline can be granted or fire after tags load. Default must be first, all four denied. Re-read “The 2026 baseline”.'))
  checks.push(diag(callMatches(log[1], 'update', 'granted'),
    'Sequence: the call after default is an update granting ALL FOUR signals (incl. ad_user_data + ad_personalization)',
    'Misconception: granting only one signal (e.g. analytics_storage) proves accept. Accept grants all four — check every signal.'))
  checks.push(diag(callMatches(log[2], 'update', 'denied'),
    'Sequence: the FINAL call after reject is an update denying ALL FOUR signals (revocation ends denied)',
    'Misconception: a denied update appearing anywhere in the log proves rejection. The final state must be denied, in order.'))
  // Second sequence: reject first, then accept — the final state must flip.
  const log2 = runConsentSequence(draft, ['default', 'reject', 'accept'])
  checks.push(diag(!!log2 && log2.length === 3 && callMatches(log2[0], 'default', 'denied') && callMatches(log2[1], 'update', 'denied') && callMatches(log2[2], 'update', 'granted'),
    'Sequence default→reject→accept ends GRANTED (state follows the last action, no sticky denial)',
    'Misconception: once denied, always denied. Each action emits a fresh update; the last one wins.'))
  return checks
}

/* ------------------------------------------------------------------ */
/* Advanced track (labs 8–12): TCF, GPP, server-side, global law, arch     */
/* ------------------------------------------------------------------ */

/* Lab 8 — IAB TCF: decoded TC-string gate + 13-month freshness --------- */

function verifyLab8(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  // Decoded Core String shape (GVL names checked 2026-12-17, vendorListVersion 190).
  const tcFull = { vendorConsents: { '347': 1 }, purposeConsents: { '1': 1, '3': 1 }, purposeLegitInterests: {}, specialFeatureOptins: {} }
  const tcNoVendor = { vendorConsents: { '347': 0 }, purposeConsents: { '3': 1 }, purposeLegitInterests: {}, specialFeatureOptins: {} }
  const tcP1NoVendor = { vendorConsents: { '347': 0 }, purposeConsents: { '1': 1 }, purposeLegitInterests: {}, specialFeatureOptins: {} }
  const tcP1Ok = { vendorConsents: { '347': 1 }, purposeConsents: { '1': 1 }, purposeLegitInterests: {}, specialFeatureOptins: {} }
  const tcP1LI = { vendorConsents: { '347': 1 }, purposeConsents: { '1': 0 }, purposeLegitInterests: { '1': 1 }, specialFeatureOptins: {} }
  const tcLI7 = { vendorConsents: { '347': 1 }, purposeConsents: { '7': 0 }, purposeLegitInterests: { '7': 1 }, specialFeatureOptins: {} }
  const tcLI3 = { vendorConsents: { '347': 1 }, purposeConsents: { '3': 0 }, purposeLegitInterests: { '3': 1 }, specialFeatureOptins: {} }
  const tcLI4 = { vendorConsents: { '347': 1 }, purposeConsents: { '4': 0 }, purposeLegitInterests: { '4': 1 }, specialFeatureOptins: {} }
  const tcLI7NoVendor = { vendorConsents: { '347': 0 }, purposeConsents: { '7': 0 }, purposeLegitInterests: { '7': 1 }, specialFeatureOptins: {} }
  const tcSfOff = { vendorConsents: { '347': 1 }, purposeConsents: { '1': 1 }, purposeLegitInterests: {}, specialFeatureOptins: { '1': 0 } }
  const tcSfOn = { vendorConsents: { '347': 1 }, purposeConsents: { '1': 1 }, purposeLegitInterests: {}, specialFeatureOptins: { '1': 1 } }
  const tcEmpty = { vendorConsents: {}, purposeConsents: {}, purposeLegitInterests: {}, specialFeatureOptins: {} }
  const cases: Array<{ tc: unknown; vendor: number; purpose: number; specialFeature?: number; expect: boolean; label: string; why: string }> = [
    { tc: tcFull, vendor: 347, purpose: 3, expect: true, label: 'Vendor consented + purpose consented → fire (Purpose 3: Create profiles for personalised advertising)', why: 'Both gates must pass — vendor AND purpose.' },
    { tc: tcNoVendor, vendor: 347, purpose: 3, expect: false, label: 'Vendor consent missing (0) → block even if purpose granted', why: 'Misconception: purpose consent alone suffices. The vendor gate is independent.' },
    { tc: tcP1NoVendor, vendor: 347, purpose: 1, expect: false, label: 'Purpose 1 without vendor consent → block (no Purpose-1 bypass)', why: 'Misconception: Purpose 1 bypasses the vendor gate. It does not — re-read “The firing rule”.' },
    { tc: tcP1Ok, vendor: 347, purpose: 1, expect: true, label: 'Purpose 1 with vendor consent + purpose consent → fire', why: 'Both gates pass.' },
    { tc: tcP1LI, vendor: 347, purpose: 1, expect: true, label: 'Purpose 1 with vendor consent + legitimate interest → fire', why: 'LI covers Purpose 1.' },
    { tc: tcLI7, vendor: 347, purpose: 7, expect: true, label: 'Purpose 7 (Measure advertising performance) denied but legitimate interest recorded → fire', why: 'LI still covers Purpose 7.' },
    { tc: tcLI3, vendor: 347, purpose: 3, expect: false, label: 'Purpose 3 legitimate interest only → block (LI removed for purposes 3–6)', why: 'Misconception: LI covers every purpose. It was removed for purposes 3–6 in TCF 2.2.' },
    { tc: tcLI4, vendor: 347, purpose: 4, expect: false, label: 'Purpose 4 legitimate interest only → block (LI removed for purposes 3–6)', why: 'Same 3–6 exclusion as Purpose 3 — do not special-case only 3.' },
    { tc: tcLI7NoVendor, vendor: 347, purpose: 7, expect: false, label: 'Purpose 7 LI + vendor consent missing → block (vendor gate precedes LI)', why: 'Misconception: LI rescues a missing vendor consent. The vendor gate runs first.' },
    { tc: tcSfOff, vendor: 347, purpose: 1, specialFeature: 1, expect: false, label: 'Special Feature 1 opt-in = 0 → block even when vendor + purpose pass', why: 'Misconception: special features are decorative. Precise geolocation (SF 1) needs its own opt-in — a fourth gate when requested.' },
    { tc: tcSfOn, vendor: 347, purpose: 1, specialFeature: 1, expect: true, label: 'Special Feature 1 opt-in = 1 + vendor + purpose → fire', why: 'All gates pass, including the special-feature opt-in.' },
    { tc: tcEmpty, vendor: 347, purpose: 3, expect: false, label: 'Nothing on file → block', why: 'Fail closed on an empty string.' },
    { tc: null, vendor: 347, purpose: 3, expect: false, label: 'Null / malformed TC string → fail closed', why: 'Fail closed — never assume consent.' },
  ]
  for (const c of cases) {
    const sfArg = c.specialFeature !== undefined ? `, ${c.specialFeature}` : ''
    const res = runLearner<boolean>(draft, `return canFire(${c.tc === null ? 'null' : JSON.stringify(c.tc)}, ${c.vendor}, ${c.purpose}${sfArg});`)
    if (!res.ok) { checks.push({ ok: false, label: `canFire threw: ${res.error}` }); continue }
    checks.push(diag(res.value === c.expect, c.label, c.why))
  }
  const freshCases: Array<{ age: unknown; expect: boolean; label: string }> = [
    { age: 0, expect: true, label: 'isTcStringFresh(0) → true' },
    { age: 13, expect: true, label: 'isTcStringFresh(13) → true (exactly at the cap)' },
    { age: 14, expect: false, label: 'isTcStringFresh(14) → false (over the 13-month cap)' },
    { age: -1, expect: false, label: 'isTcStringFresh(-1) → false (invalid age, fail closed)' },
    { age: '13', expect: false, label: 'isTcStringFresh("13") → false (non-number, fail closed)' },
  ]
  for (const c of freshCases) {
    const res = runLearner<boolean>(draft, `return isTcStringFresh(${JSON.stringify(c.age)});`)
    if (!res.ok) { checks.push({ ok: false, label: `isTcStringFresh threw: ${res.error}` }); continue }
    checks.push({ ok: res.value === c.expect, label: c.label })
  }
  return checks
}

/* Lab 9 — GPP 1.0 / legacy USP / GPC: three separate layers --------------- */

function verifyLab9(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  const parse = (s: string | null) => runLearner<any>(draft, `return parseUSP(${s === null ? 'null' : JSON.stringify(s)});`)

  // Legacy USP layer — one canonical reading of 1YNN: offered, opted out of neither.
  const p1 = parse('1YNN')
  checks.push({ ok: p1.ok && p1.value?.valid === true, label: 'parseUSP("1YNN") → valid: true' })
  checks.push({ ok: p1.ok && p1.value?.version === 1, label: 'parseUSP("1YNN") → version: 1 (numeric)' })
  checks.push({ ok: p1.ok && p1.value?.saleOptOutOffered === true, label: 'parseUSP("1YNN") → saleOptOutOffered: true (char 1 = offered, not opted out)' })
  checks.push({ ok: p1.ok && p1.value?.userOptedOutSale === false && p1.value?.userOptedOutShare === false, label: 'parseUSP("1YNN") → user has opted out of neither sale nor share' })

  const p2 = parse('1YYN')
  checks.push({ ok: p2.ok && p2.value?.userOptedOutSale === true && p2.value?.userOptedOutShare === false, label: 'parseUSP("1YYN") → userOptedOutSale: true, share: false' })

  const p3 = parse('1XNN')
  checks.push({ ok: p3.ok && p3.value?.valid === false, label: 'parseUSP("1XNN") → valid: false (invalid char)' })

  const p4 = parse(null)
  checks.push({ ok: p4.ok && p4.value?.valid === false, label: 'parseUSP(null) → valid: false (no crash)' })
  checks.push({ ok: parse('2YNN').ok && parse('2YNN').value?.valid === false, label: 'parseUSP("2YNN") → valid: false (wrong version, fail closed)' })
  checks.push({ ok: parse('1YN').ok && parse('1YN').value?.valid === false, label: 'parseUSP("1YN") → valid: false (wrong length, fail closed)' })
  checks.push({ ok: parse('1YNY').ok && parse('1YNY').value?.userOptedOutShare === true && parse('1YNY').value?.userOptedOutSale === false, label: 'parseUSP("1YNY") → share opt-out only (char 3 = Y, char 2 = N)' })

  const fire = (s: string | null, g: boolean, state: string) => runLearner<boolean>(draft, `return shouldFireMarketing(${s === null ? 'null' : JSON.stringify(s)}, ${g}, ${JSON.stringify(state)});`)
  checks.push({ ok: (() => { const r = fire('1YNN', false, 'CA'); return r.ok && r.value === true })(), label: 'shouldFireMarketing("1YNN", gpc=false, "CA") → true (no opt-out)' })
  checks.push({ ok: (() => { const r = fire('1YNN', true, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireMarketing("1YNN", gpc=true, "CA") → false (GPC is an applicable-state opt-out)' })
  checks.push({ ok: (() => { const r = fire('1YNN', true, 'FR'); return r.ok && r.value === true })(), label: 'shouldFireMarketing("1YNN", gpc=true, "FR") → true (GPC has no opt-out force outside applicable US states)' })
  checks.push({ ok: (() => { const r = fire('1YYN', false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireMarketing("1YYN", false, "CA") → false (sale opt-out)' })
  checks.push({ ok: (() => { const r = fire('1YNY', false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireMarketing("1YNY", false, "CA") → false (share opt-out)' })
  checks.push({ ok: (() => { const r = fire('1XNN', false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireMarketing("1XNN", false, "CA") → false (malformed → fail closed)' })
  checks.push({ ok: (() => { const r = fire(null, false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireMarketing(null, false, "CA") → false (fail closed)' })
  checks.push({ ok: (() => { const r = fire('1YNN', true, 'TX'); return r.ok && r.value === false })(), label: 'shouldFireMarketing("1YNN", gpc=true, "TX") → false (TX is a GPC-applicable state in the teaching model)' })
  checks.push({ ok: (() => { const r = fire('1YNN', true, 'NY'); return r.ok && r.value === true })(), label: 'shouldFireMarketing("1YNN", gpc=true, "NY") → true (NY is not in the applicable-state list — do not hard-code CA only, do not globalise GPC)' })

  // GPP layer — decoded teaching payload, header + versioned sections.
  const gppOk = { header: { type: 3, version: 1 }, sections: { '7': { version: '1.0', optedOut: false }, '8': { version: '1.0', optedOut: false } } }
  const gppCaOut = { header: { type: 3, version: 1 }, sections: { '7': { version: '1.0', optedOut: false }, '8': { version: '1.0', optedOut: true } } }
  const gppNatOut = { header: { type: 3, version: 1 }, sections: { '7': { version: '1.0', optedOut: true }, '8': { version: '1.0', optedOut: false } } }
  const gpp11 = { header: { type: 3, version: 1.1 }, sections: { '7': { version: '1.0', optedOut: false } } }
  const gppDeprecated = { header: { type: 3, version: 1 }, sections: { '6': { version: '1.0', optedOut: false }, '8': { version: '1.0', optedOut: false } } }
  const gppUnknown = { header: { type: 3, version: 1 }, sections: { '99': { version: '1.0', optedOut: false } } }
  const gppParse = (payload: unknown) => runLearner<any>(draft, `return parseGPP(${JSON.stringify(payload)});`)
  const fireGpp = (payload: unknown, g: boolean, state: string) => runLearner<boolean>(draft, `return shouldFireFromGPP(${JSON.stringify(payload)}, ${g}, ${JSON.stringify(state)});`)
  const g1 = gppParse(gppOk)
  checks.push({ ok: g1.ok && g1.value?.valid === true && g1.value?.version === 1 && g1.value?.type === 3, label: 'parseGPP(header type 3 / version 1) → valid: true' })
  checks.push({ ok: g1.ok && g1.value?.usNat?.optedOut === false && g1.value?.usCa?.optedOut === false, label: 'parseGPP exposes USNat (7) and usca (8) sections separately' })
  checks.push({ ok: gppParse(gpp11).ok && gppParse(gpp11).value?.valid === false, label: 'parseGPP(header version 1.1) → valid: false (GPP core is 1.0 only)' })
  checks.push({ ok: gppParse(gppDeprecated).ok && gppParse(gppDeprecated).value?.valid === false, label: 'parseGPP with deprecated uspv1 (6) → valid: false (legacy USP must not drive decisions)' })
  checks.push({ ok: gppParse(gppUnknown).ok && gppParse(gppUnknown).value?.valid === false, label: 'parseGPP with unknown section 99 → valid: false' })
  checks.push({ ok: (() => { const r = gppParse(null); return r.ok && r.value?.valid === false })(), label: 'parseGPP(null) → valid: false (no crash)' })
  checks.push({ ok: (() => { const r = gppParse({ sections: { '7': { version: '1.0', optedOut: false } } }); return r.ok && r.value?.valid === false })(), label: 'parseGPP with missing header → valid: false (header is required)' })
  checks.push({ ok: (() => { const r = gppParse({ header: { type: 3, version: 1 }, sections: { '7': { version: '1.0', optedOut: 'yes' } } }); return r.ok && r.value?.valid === false })(), label: 'parseGPP with optedOut as a string → valid: false (section shape is strict)' })
  checks.push({ ok: (() => { const r = fireGpp(gppOk, true, 'VA'); return r.ok && r.value === false })(), label: 'shouldFireFromGPP(gpc=true, "VA") → false (VA is GPC-applicable; the state-section map must be used, not CA only)' })

  checks.push({ ok: (() => { const r = fireGpp(gppOk, false, 'CA'); return r.ok && r.value === true })(), label: 'shouldFireFromGPP(no opt-outs, gpc=false, "CA") → true' })
  checks.push({ ok: (() => { const r = fireGpp(gppCaOut, false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireFromGPP(usca 8 optedOut, "CA") → false (state section, not USNat)' })
  checks.push({ ok: (() => { const r = fireGpp(gppNatOut, false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireFromGPP(usnat 7 optedOut, "CA") → false (single MSPA national signal)' })
  checks.push({ ok: (() => { const r = fireGpp(gppOk, true, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireFromGPP(gpc=true, "CA") → false (applicable-state GPC opt-out)' })
  checks.push({ ok: (() => { const r = fireGpp(gppOk, true, 'FR'); return r.ok && r.value === true })(), label: 'shouldFireFromGPP(gpc=true, "FR") → true (GPC inert outside applicable US states)' })
  checks.push({ ok: (() => { const r = fireGpp(gpp11, false, 'CA'); return r.ok && r.value === false })(), label: 'shouldFireFromGPP(header version 1.1) → false (fail closed)' })
  return checks
}

/* Lab 10 — Server-side consent relay -------------------------------- */

function verifyLab10(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  const cases: Array<{ o: Record<string, unknown>; expect: string; label: string }> = [
    { o: { vendor: 'security', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'RELAY', label: 'security vendor → RELAY even with all signals denied' },
    { o: { vendor: 'analytics', consent_mode: { ad_storage: 'denied', analytics_storage: 'granted' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'RELAY', label: 'analytics + analytics_storage granted → RELAY' },
    { o: { vendor: 'analytics', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'DROP', label: 'analytics + analytics_storage denied → DROP (never reach the vendor)' },
    { o: { vendor: 'marketing', consent_mode: { ad_storage: 'granted', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'RELAY', label: 'marketing + ad_storage granted → RELAY' },
    { o: { vendor: 'marketing', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'DROP', label: 'marketing + ad_storage denied → DROP' },
    { o: { vendor: 'first-party', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'ANONYMIZE', label: 'first-party measurement with denied analytics → ANONYMIZE (strip IP + user id, keep aggregate)' },
    { o: { vendor: 'marketing', ip: '203.0.113.7', user_id: 'u_42' }, expect: 'DROP', label: 'consent_mode missing entirely → treat as denied → DROP (fail closed)' },
  ]
  for (const c of cases) {
    const res = runLearner<string>(draft, `return serverRoute(${JSON.stringify(c.o)});`)
    if (!res.ok) { checks.push({ ok: false, label: `serverRoute threw: ${res.error}` }); continue }
    checks.push(diag(res.value === c.expect,
      `${c.label} — expected ${c.expect}, got ${JSON.stringify(res.value)}`,
      'Misconception: routing on vendor name alone, or treating a missing consent_mode as granted. Match the vendor to its own signal and fail closed. Re-read “Routing rules”.'))
  }
  // relayPayload makes ANONYMIZE observable: a label alone cannot prove the
  // IP / user id were stripped. DROP must produce NO payload at all.
  const payloadCases: Array<{ o: Record<string, unknown>; expect: 'RELAY' | 'ANONYMIZE' | 'DROP'; label: string }> = [
    { o: { vendor: 'marketing', consent_mode: { ad_storage: 'granted', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'RELAY', label: 'relayPayload(REL) preserves ip + user_id for a granted vendor' },
    { o: { vendor: 'first-party', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'ANONYMIZE', label: 'relayPayload(ANONYMIZE) strips ip + user_id but keeps vendor + consent_mode' },
    { o: { vendor: 'analytics', consent_mode: { ad_storage: 'denied', analytics_storage: 'denied' }, ip: '203.0.113.7', user_id: 'u_42' }, expect: 'DROP', label: 'relayPayload(DROP) returns null — nothing leaves your infrastructure' },
  ]
  for (const c of payloadCases) {
    const res = runLearner<any>(draft, `return relayPayload(${JSON.stringify(c.o)});`)
    if (!res.ok) { checks.push({ ok: false, label: `relayPayload threw: ${res.error}` }); continue }
    const p = res.value
    const ok = c.expect === 'DROP'
      ? p === null
      : !!p && p.vendor === c.o.vendor && JSON.stringify(p.consent_mode) === JSON.stringify(c.o.consent_mode) &&
        (c.expect === 'RELAY' ? p.ip === '203.0.113.7' && p.user_id === 'u_42' : p.ip === undefined && p.user_id === undefined)
    checks.push(diag(ok, c.label,
      c.expect === 'ANONYMIZE'
        ? 'Misconception: returning ANONYMIZE while still forwarding ip/user_id. Anonymization means the identifiers are GONE from the payload. Re-read “First-party measurement”.'
        : c.expect === 'DROP'
          ? 'Misconception: DROP still builds a payload. A dropped request must produce nothing.'
          : 'Misconception: a granted RELAY dropped identifiers. Preserve the event when the signal grants it.'))
  }
  return checks
}

/* Lab 11 — Global regime scenario audit ------------------------------- */

export type Basis = 'exempt' | 'opt-out' | 'opt-in' | 'explicit'

export interface Scenario {
  id: string
  flag: string
  jurisdiction: string
  situation: string
  answer: Basis
}

export const GLOBAL_SCENARIOS: Scenario[] = [
  { id: 's1', flag: '🇪🇺', jurisdiction: 'EU / EEA (ePrivacy + GDPR)', situation: 'Visitor lands on an e-commerce site; the page would load a Meta ad pixel.', answer: 'opt-in' },
  { id: 's2', flag: '🇺🇸', jurisdiction: 'California (CCPA/CPRA)', situation: 'Ad pixels transfer visitor data to third parties for value — a "sale/share".', answer: 'opt-out' },
  { id: 's3', flag: '🇨🇳', jurisdiction: 'China (PIPL)', situation: 'Sensitive personal information, including a cross-border transfer of it.', answer: 'explicit' },
  { id: 's4', flag: '🇪🇺', jurisdiction: 'EU / EEA (ePrivacy)', situation: 'First-party cart session cookie — the site fundamentally cannot work without it.', answer: 'exempt' },
  { id: 's5', flag: '🇺🇸', jurisdiction: 'US state laws (CCPA/CPRA & peers)', situation: 'Ad targeting derived from sensitive personal data (e.g. health-related purchases) — the consumer asks to limit its use to what is reasonably necessary.', answer: 'opt-out' },
  { id: 's6', flag: '🇬🇧', jurisdiction: 'UK (UK GDPR + PECR)', situation: 'Analytics cookies (e.g. GA4) on a UK visitor’s browser.', answer: 'opt-in' },
]

export const GLOBAL_SCENARIO_KEY: Record<string, Basis> = Object.fromEntries(
  GLOBAL_SCENARIOS.map((s) => [s.id, s.answer]),
) as Record<string, Basis>

function Lab11Task({ draft, setDraft }: TaskProps) {
  const answers = useMemo(() => {
    try {
      const parsed = JSON.parse(draft)
      if (parsed && typeof parsed === 'object') return parsed as Record<string, string>
    } catch { /* fall through */ }
    return {}
  }, [draft])

  const set = (id: string, basis: string) => setDraft(JSON.stringify({ ...answers, [id]: basis }, null, 2))

  const BASIS_OPTIONS: Array<{ value: Basis; label: string }> = [
    { value: 'exempt', label: 'Exempt — no consent needed' },
    { value: 'opt-out', label: 'Opt-out regime' },
    { value: 'opt-in', label: 'Prior opt-in required' },
    { value: 'explicit', label: 'Separate explicit consent' },
  ]

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-slate-700 text-[11px] uppercase tracking-wider text-slate-400">
            <th className="py-2 pr-2">Jurisdiction</th>
            <th className="py-2 pr-2">Situation</th>
            <th className="py-2">Correct legal basis</th>
          </tr>
        </thead>
        <tbody>
          {GLOBAL_SCENARIOS.map((s) => (
            <tr key={s.id} className="border-b border-slate-800/70 align-top">
              <td className="py-2.5 pr-3">
                <div className="text-[15px]">{s.flag}</div>
                <div className="text-[11.5px] font-semibold text-slate-300">{s.jurisdiction}</div>
              </td>
              <td className="py-2.5 pr-3 text-[12.5px] text-slate-400">{s.situation}</td>
              <td className="py-2.5">
                <select
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-base text-slate-200"
                  value={answers[s.id] ?? ''}
                  onChange={(e) => set(s.id, e.target.value)}
                >
                  <option value="" disabled>— choose —</option>
                  {BASIS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11.5px] text-slate-400">
        “Separate explicit consent” = PIPL-style: a distinct, documented, affirmative act — not a banner click bundled with everything else.
      </p>
    </div>
  )
}

function verifyLab11(draft: string): CheckResult[] {
  let answers: Record<string, string> = {}
  try { answers = JSON.parse(draft) } catch { answers = {} }
  const why: Record<string, string> = {
    s1: 'Misconception: a Meta pixel is “just an image”. In the EU it is non-essential storage before consent.',
    s2: 'Misconception: sale/share in the US needs prior opt-in. CCPA/CPRA is opt-out — with GPC honoring.',
    s3: 'Misconception: any non-essential PIPL processing needs separate consent. Separate consent is for sensitive PI and cross-border transfers (Art. 28/38) — this scenario has both.',
    s4: 'Misconception: every cookie needs consent. Strictly necessary storage is exempt.',
    s5: 'Misconception: sensitive data flips the US regime to a general opt-in. California\'s mechanism is the Right to Limit Use of Sensitive PI — an opt-out/limit right, separate from the sale/share opt-out. Re-read the Traps section.',
    s6: 'Misconception: post-Brexit UK cookies diverged from the EU. UK GDPR/PECR keeps prior opt-in for analytics.',
  }
  return GLOBAL_SCENARIOS.map((s) => diag(
    answers[s.id] === s.answer,
    `${s.flag} ${s.jurisdiction.split('(')[0].trim()} → basis should be “${s.answer}”`,
    why[s.id] ?? 'Re-read the four bases above and ask which regime governs first.',
  ))
}

/* Lab 12 — CMP architecture, graded behaviourally --------------------- */
/* The draft is EXECUTED against a fake DOM and graded on observed effects,
 * not on source shape: dead code mentioning attachShadow( / popstate /
 * minHeight / AbortController without running it cannot pass. */

interface FakeEl {
  tag: string; children: FakeEl[]; style: Record<string, string>
  attributes: Record<string, string>; async: boolean; defer: boolean; src: string
  innerHTML: string; shadowRoot: FakeEl | null; shadowMode: string | null
  listeners: { type: string; handler: unknown; signal?: AbortSignal }[]
  appendChild(c: FakeEl): FakeEl
  setAttribute(k: string, v: string): void
  attachShadow(init?: { mode?: string }): FakeEl
  addEventListener(t: string, h: unknown, o?: { signal?: AbortSignal }): void
  removeEventListener(t: string, h: unknown): void
}

function verifyLab12(draft: string): CheckResult[] {
  const appended: FakeEl[] = []
  const created: FakeEl[] = []
  let documentWriteCalled = false
  let executionError: string | null = null

  const makeEl = (tag: string): FakeEl => {
    const el: FakeEl = {
      tag, children: [], style: {}, attributes: {}, async: false, defer: false,
      src: '', innerHTML: '', shadowRoot: null, shadowMode: null, listeners: [],
      appendChild(c: FakeEl) { el.children.push(c); appended.push(c); return c },
      setAttribute(k: string, v: string) {
        el.attributes[k.toLowerCase()] = v
        if (k.toLowerCase() === 'async') el.async = true
        if (k.toLowerCase() === 'defer') el.defer = true
        if (k.toLowerCase() === 'src') el.src = v
      },
      attachShadow(init?: { mode?: string }) {
        el.shadowMode = init?.mode ?? null
        const root = makeEl('#shadow-root')
        el.shadowRoot = root
        appended.push(root)
        return root
      },
      addEventListener(t: string, h: unknown, o?: { signal?: AbortSignal }) { el.listeners.push({ type: t, handler: h, signal: o?.signal }) },
      removeEventListener(t: string, h: unknown) { el.listeners = el.listeners.filter((l) => !(l.type === t && l.handler === h)) },
    }
    created.push(el)
    return el
  }
  const head = makeEl('head')
  const body = makeEl('body')
  const windowListeners: FakeEl['listeners'] = []
  let windowListenerTotal = 0
  const windowStub: Record<string, unknown> = {
    addEventListener(t: string, h: unknown, o?: { signal?: AbortSignal }) { windowListenerTotal++; windowListeners.push({ type: t, handler: h, signal: o?.signal }) },
    removeEventListener(t: string, h: unknown) {
      const i = windowListeners.findIndex((l) => l.type === t && l.handler === h)
      if (i >= 0) windowListeners.splice(i, 1)
    },
  }
  const origPushState = (): void => {}
  const origReplaceState = (): void => {}
  const historyStub: Record<string, unknown> = { pushState: origPushState, replaceState: origReplaceState }
  const documentStub = {
    head, body,
    createElement: (tag: string) => makeEl(tag.toLowerCase()),
    write: () => { documentWriteCalled = true },
    querySelector: () => null,
  }
  try {
    new Function('document', 'window', 'history', 'AbortController', 'console', draft)
      (documentStub, windowStub, historyStub, AbortController, console)
  } catch (e) {
    executionError = e instanceof Error ? e.message : String(e)
  }
  const scriptOk = appended.some((el) => el.tag === 'script' && el.src.length > 0 && (el.async || el.defer || el.attributes.async !== undefined || el.attributes.defer !== undefined))
  const isolationOk = created.some((el) => el.shadowRoot !== null && appended.includes(el))
    || appended.some((el) => el.tag === 'iframe')
  const spaOk = windowListeners.some((l) => l.type === 'popstate')
    || historyStub.pushState !== origPushState || historyStub.replaceState !== origReplaceState
  const numericHeight = (v: string | undefined) => !!v && /^\d+(\.\d+)?px$/.test(v.trim())
  const clsOk = appended.some((el) => numericHeight(el.style.minHeight)
    || numericHeight(el.attributes['min-height'])
    || /min-height\s*:\s*\d+(\.\d+)?px/i.test(el.attributes.style ?? ''))
  // Cleanup is behavioural: a named teardown hook must actually abort the
  // signals (or remove the listeners) it registered. Dead AbortController /
  // abort() code that is never invoked leaves live listeners behind.
  for (const name of ['__cmpTeardown', 'teardown', 'cleanup', 'destroy', 'dispose', 'unmount']) {
    const hook = windowStub[name]
    if (typeof hook === 'function') { try { (hook as () => void)() } catch { /* teardown errors do not clean up */ } break }
  }
  // All window listeners must end aborted (AbortController) or removed
  // (removeEventListener) after teardown; live listeners = leak. Require at
  // least one listener to have been registered: history interception alone
  // registers none, so every() over an empty list must not pass vacuously.
  const cleanupOk = spaOk && windowListenerTotal > 0 && windowListeners.every((l) => l.signal?.aborted === true)
  const checks: CheckResult[] = []
  checks.push(diag(scriptOk,
    'Loader injects tags non-blocking (async/defer) — nothing render-blocking in <head>',
    executionError ? `Misconception: the loader threw (${executionError}) before injecting. Run the code, don't just write it.` : 'Misconception: a script was never appended with async/defer and a src. Dead code that only mentions async does not inject.'))
  checks.push(diag(isolationOk,
    'Banner UI isolated (Shadow DOM or iframe) so site CSS/JS can’t break or be broken by it',
    'Misconception: no shadow root was created on an appended host (and no iframe was appended). Calling attachShadow() in dead code isolates nothing.'))
  checks.push(diag(spaOk,
    'SPA-aware: consent re-evaluated on client-side navigation (no stale banner)',
    'Misconception: no popstate listener was registered at runtime (and history was not intercepted). Naming popstate in dead code re-evaluates nothing.'))
  checks.push(diag(clsOk,
    'CLS reserved: banner reserves a numeric vertical space before it renders (Core Web Vitals)',
    'Misconception: no appended element carries a numeric min-height (e.g. 96px). A skeleton class with no reserved height reserves nothing.'))
  checks.push(diag(cleanupOk,
    'Cleanup: listeners removed on teardown (AbortController abort or removeEventListener call)',
    'Misconception: after the teardown hook ran, listeners are still live — the AbortController was never aborted (or listeners never removed). Cleanup must happen, not merely be written.'))
  checks.push(diag(!documentWriteCalled,
    'No document.write (blocks the parser, CSP-hostile, deprecated)',
    'Misconception: document.write was actually called at runtime. Use createElement + appendChild instead.'))
  return checks
}

/* Lab 13 — consent-aware embed gating ------------------------------ */

function verifyLab13(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  const siteHost = 'example.com'
  const embeds = [
    { id: 'cart', provider: 'first-party', category: 'essential', url: 'https://example.com/cart/widget.js' },
    { id: 'promo-video', provider: 'youtube', category: 'marketing', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    { id: 'support-form', provider: 'typeform', category: 'functional', url: 'https://form.typeform.com/to/abc' },
    { id: 'brand-font', provider: 'google-fonts', category: 'functional', url: '/fonts/self-hosted.css' },
    { id: 'ad-pixel', provider: 'facebook', category: 'marketing', url: 'https://www.facebook.com/tr?id=123' },
  ]
  const scenarios: { consent: Record<string, boolean>; expect: string[]; label: string }[] = [
    { consent: { functional: false, analytics: false, marketing: false }, expect: ['cart', 'brand-font'], label: 'No consent → only essential + first-party (root-relative font URL) load' },
    { consent: { functional: true, analytics: false, marketing: false }, expect: ['cart', 'support-form', 'brand-font'], label: 'Functional on → form allowed, marketing embeds still blocked' },
    { consent: { functional: false, analytics: true, marketing: true }, expect: ['cart', 'promo-video', 'brand-font', 'ad-pixel'], label: 'Marketing on → video + pixel allowed' },
    { consent: { functional: true, analytics: true, marketing: true }, expect: ['cart', 'promo-video', 'support-form', 'brand-font', 'ad-pixel'], label: 'Everything on → all embeds allowed' },
  ]
  for (const sc of scenarios) {
    const res = runLearner<string[]>(draft, `return consentAwareEmbed(${JSON.stringify(embeds)}, ${JSON.stringify(sc.consent)}, ${JSON.stringify(siteHost)});`)
    if (!res.ok) { checks.push({ ok: false, label: `Your code threw: ${res.error}` }); continue }
    const got = res.value ?? []
    checks.push({
      ok: JSON.stringify(got) === JSON.stringify(sc.expect),
      label: `${sc.label} — expected [${sc.expect.join(', ')}], got [${got.join(', ')}]`,
    })
  }
  // URL/host traps: provider name and category alone must NOT exempt an embed.
  // A third-party font URL named "google-fonts" is still third-party — with no
  // functional consent it must stay blocked.
  const cdnFont = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'cdn-font', provider: 'google-fonts', category: 'functional', url: 'https://fonts.googleapis.com/css2?family=Inter' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push({
    ok: cdnFont.ok && JSON.stringify(cdnFont.value ?? []) === '[]',
    label: 'Third-party URL named google-fonts (fonts.googleapis.com), no consent → blocked (name alone is not self-hosting)',
  })
  // The same provider name with a first-party URL must pass with no consent.
  const firstPartyFont = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'self-font', provider: 'google-fonts', category: 'functional', url: 'https://example.com/fonts/self-hosted.css' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push({
    ok: firstPartyFont.ok && JSON.stringify(firstPartyFont.value ?? []) === JSON.stringify(['self-font']),
    label: 'First-party URL (host === siteHost), no consent → allowed (host, not provider name, decides)',
  })
  // Protocol-relative third-party URLs are third-party too.
  const protoRelative = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'proto-font', provider: 'google-fonts', category: 'functional', url: '//fonts.gstatic.com/s/inter/v1/font.woff2' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push({
    ok: protoRelative.ok && JSON.stringify(protoRelative.value ?? []) === '[]',
    label: 'Protocol-relative third-party font URL (//fonts.gstatic.com), no consent → blocked',
  })
  // Hardcoding trap: a marketing embed with NO marketing consent must stay blocked.
  const trap = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'x', provider: 'youtube', category: 'marketing', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push({
    ok: trap.ok && JSON.stringify(trap.value ?? []) === '[]',
    label: 'Marketing embed with no marketing consent → blocked (the gate is logic, not a hardcoded list)',
  })
  // Fail closed: a missing URL cannot be proved first-party.
  const noUrl = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'no-url', provider: 'youtube', category: 'marketing' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push(diag(noUrl.ok && JSON.stringify(noUrl.value ?? []) === '[]',
    'Missing embed URL, no consent → blocked (fail closed, not first-party by assumption)',
    'Misconception: a missing URL defaults to first-party. Unprovable = third-party = consent gate.'))
  // Subdomain is NOT the site host: strict hostname equality, no suffix match.
  const sub = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'sub-font', provider: 'google-fonts', category: 'functional', url: 'https://cdn.example.com/fonts/x.css' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push(diag(sub.ok && JSON.stringify(sub.value ?? []) === '[]',
    'Subdomain URL (cdn.example.com), no consent → blocked (hostname must EQUAL siteHost, suffix does not count)',
    'Misconception: “ends with example.com” is first-party. It is a different host — compare hostnames exactly.'))
  // Essential third-party embed: the exemption is about necessity, not host.
  const essTp = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'captcha', provider: 'recaptcha', category: 'essential', url: 'https://www.google.com/recaptcha/api.js' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push(diag(essTp.ok && JSON.stringify(essTp.value ?? []) === JSON.stringify(['captcha']),
    'Essential third-party URL, no consent → allowed (essential exemption beats host check)',
    'Misconception: third-party hosts are always blocked. Essential is checked first, before the host test.'))
  // Malformed URL cannot be proved first-party.
  const malformed = runLearner<string[]>(draft, `return consentAwareEmbed([{ id: 'bad', provider: 'youtube', category: 'marketing', url: 'http://' }], { functional: false, analytics: false, marketing: false }, ${JSON.stringify(siteHost)});`)
  checks.push(diag(malformed.ok && JSON.stringify(malformed.value ?? []) === '[]',
    'Malformed URL (http://), no consent → blocked (fail closed)',
    'Misconception: a parse failure is treated as relative/first-party. Unparseable = unprovable = consent gate.'))
  return checks
}

/* ------------------------------------------------------------------ */
/* Starter code                                                          */
/* ------------------------------------------------------------------ */

const STARTERS: Record<string, string> = {
  lab1: JSON.stringify(emptyL1Answers(), null, 2),

  lab2: `<!-- LAB 2: This banner is deliberately full of dark patterns.
     Fix it so the Audit Log flips from FAIL to PASS.
     Requirements (the verifier checks each one):
       1. "Reject All" must be a real <button data-action="reject">
       2. Remove every pre-ticked checkbox
       3. The X / close button must NOT record consent
       4. Give Reject equal visual weight to Accept
       5. No manipulative / forced-continuity copy
     The live ShopDemo preview (right pane) renders your markup. -->
<div class="rounded-xl border border-slate-300 bg-white p-4 shadow-lg">
  <p class="mb-3 text-sm text-slate-600">We use cookies to improve your experience.</p>
  <label class="mb-1 block text-xs text-slate-500"><input type="checkbox" checked /> Marketing cookies</label>
  <label class="mb-3 block text-xs text-slate-500"><input type="checkbox" checked /> Analytics cookies</label>
  <button data-action="accept" class="rounded-full bg-green-600 px-8 py-3 text-lg font-bold text-white">Accept All</button>
  <span class="text-[10px] text-slate-400 underline" onclick="window.ConsentLab.rejectAll()">reject</span>
  <button class="ml-2 text-xs text-slate-400" onclick="window.ConsentLab.saveConsent({marketing:true})">✕</button>
</div>`,

  lab3: `// LAB 3: Prior script blocking.
// \`scripts\` is an array of mock <script> tags:
//   { type: "text/plain" | "text/javascript", dataset: { category }, src }
// \`consent\` is { functional, analytics, marketing } (booleans).
//
// TASK: activate (type -> "text/javascript") ONLY the categories the
// visitor approved. Blocked scripts must stay type="text/plain" so the
// browser never executes them.

function loadTrackers(scripts, consent) {
  // TODO: your code here
  return scripts;
}`,

  lab4: `// LAB 4: Consent receipts & versioning.
const CURRENT_VERSION = 3;

// Return a tamper-evident receipt:
//   { categories, version, timestamp, consentId }
function saveConsent(categories) {
  // TODO
  return null;
}

// Return true when the banner MUST be shown again:
//   - never asked before            -> show
//   - stored version < current      -> show (policy changed)
//   - fresh, same version           -> don't show
//   - malformed receipt (no version) -> show (fail closed)
// Age alone NEVER expires EU/UK consent: the 12-month figure is a US
// opt-out re-ask window only, not a consent expiry.
function shouldShowBanner(saved, currentVersion) {
  // TODO
  return true;
}`,

  lab5: `// LAB 5: Regional geo-logic. Configure the banner engine.
// The ShopDemo preview reacts to this config via the Region Switcher.

const bannerConfig = {
  EU: { mode: "opt-in", blocking: false, footerLink: false },
  US: { mode: "opt-out", blocking: true, footerLink: false },
};`,

  lab6: `// LAB 6: Universal Opt-Out Signal (GPC).
// \`nav\` simulates navigator (may be null).
// Return true when the visitor's browser signals Global Privacy Control.

function shouldHonorGPC(nav) {
  // TODO
  return false;
}`,

  lab7: `// LAB 7: Google Consent Mode v2 + revocation.
// A mock \`gtag(...args)\` function logs every call for you.
// Wire the dispatcher for three actions:
//   'default' -> gtag('consent','default',{ all four signals: 'denied' })
//   'accept'  -> gtag('consent','update',{ all four: 'granted' })
//   'reject'  -> gtag('consent','update',{ all four: 'denied' })
// All-or-nothing only: partial category -> signal mapping (with ad_user_data
// distinct) is eng3's dispatcher, not this lab's.

function dispatchConsentMode(action) {
  // TODO
}`,

  lab8: `// LAB 8: IAB TCF 2.4 — gate a decoded TC string and check its age.
//
// The real TC string is dot-separated base64url segments
// (Core String.Disclosed Vendors[.Publisher TC]). Here \`tc\` is the
// decoded Core String:
//   { vendorConsents: { "347": 1|0 },
//     purposeConsents: { "1": 1|0, "3": 1|0 },
//     purposeLegitInterests: { "1": 1|0, "7": 1|0 },
//     specialFeatureOptins: { "1": 1|0 } }
//
// GVL names (vendorListVersion 190, 2026-12-17):
//   Purpose 1 = "Store and/or access information on a device"
//   Purpose 3 = "Create profiles for personalised advertising"
//   Purpose 7 = "Measure advertising performance"
//   Special Feature 1 = "Use precise geolocation data"
//
// RULES for canFire (the verifier tests all of them):
//   1. the VENDOR must be consented: tc.vendorConsents[vendorId] === 1.
//      This includes Purpose 1 — there is no Purpose-1 bypass.
//   2. the PURPOSE must be granted (purposeConsents) OR covered by
//      legitimate interest (purposeLegitInterests) — except that
//      legitimate interest was removed for purposes 3, 4, 5, 6.
//   3. malformed/missing tc → return false (fail closed)
//   4. when an optional specialFeatureId is passed, that special
//      feature's opt-in (specialFeatureOptins[id] === 1) is a fourth gate.
//
// RULES for isTcStringFresh(ageMonths):
//   A TC string must be re-surfaced at least every 13 months.
//   Return true only for a finite number from 0 to 13 inclusive.

function canFire(tc, vendorId, purposeId, specialFeatureId) {
  // TODO
  return false;
}

function isTcStringFresh(ageMonths) {
  // TODO
  return false;
}`,

  lab9: `// LAB 9: GPP 1.0, legacy USP, and GPC — three separate layers.
//
// LAYER 1 — Legacy USP (4 chars, deprecated GPP section 6, uspv1):
//   "1YNN": char 0 version ("1"); char 1 Y = business OFFERS an opt-out;
//           char 2 Y = user opted out of SALE; char 3 Y = user opted out of SHARE.
//           "1YNN" = offered, opted out of neither — NOT an opt-out.
//
// LAYER 2 — GPP 1.0 container (no 1.1 core): required header + versioned
//   sections joined by "~" on the wire (Fibonacci-encoded base64url).
//   This lab works on the DECODED teaching payload:
//     { header: { type: 3, version: 1 },
//       sections: { "<id>": { version: "1.0", optedOut: boolean }, ... } }
//   Section IDs 1..27: 6 = uspv1 (deprecated), 7 = usnat (single MSPA
//   national signal), 8..27 = individual US states (8 usca, 9 usva,
//   10 usco, 11 usut, 12 usct, 16 ustx, 17 usde, ...).
//
// LAYER 3 — GPC: a browser signal (navigator.globalPrivacyControl /
//   Sec-GPC: 1), NOT a GPP section. It is an applicable-state opt-out of
//   sale/sharing only — gate on state first, never use it as a global veto.
//
// TASK 1: parseUSP(s) -> { valid, version, saleOptOutOffered,
//                           userOptedOutSale, userOptedOutShare }
//         Invalid input (null, wrong length, bad chars, wrong version)
//         -> { valid: false, ... } without crashing.
//
// TASK 2: shouldFireMarketing(usap, gpc, state) -> boolean
//         Fire ONLY when: USP valid AND user opted out of neither sale
//         nor share AND (gpc is not true OR state is not a GPC-applicable
//         US state in the teaching model: CA, CO, CT, VA, UT, TX, DE).
//         Fail closed on anything malformed.
//
// TASK 3: parseGPP(payload) -> { valid, version, type, sections, usNat,
//                                 usCa, optedOutSectionIds }
//         Fail closed (valid: false) on: non-object, missing/bad header
//         (type !== 3 or version !== 1), unknown section id, malformed
//         section, or a deprecated uspv1 (6) section.
//
// TASK 4: shouldFireFromGPP(payload, gpc, state) -> boolean
//         Fire ONLY when: GPP valid AND neither USNat (7) nor the
//         state section for state (see map above) is opted out AND GPC
//         does not apply (same applicable-state rule as TASK 2).

function parseUSP(s) {
  // TODO
  return { valid: false, version: 0, saleOptOutOffered: false, userOptedOutSale: false, userOptedOutShare: false };
}

function shouldFireMarketing(usap, gpc, state) {
  // TODO
  return false;
}

function parseGPP(payload) {
  // TODO
  return { valid: false, version: 0, type: 0, sections: {}, usNat: null, usCa: null, optedOutSectionIds: [] };
}

function shouldFireFromGPP(payload, gpc, state) {
  // TODO
  return false;
}`,

  lab10: `// LAB 10: Server-side consent relay (your sGTM container).
//
// event = { vendor: "security"|"analytics"|"marketing"|"first-party",
//           consent_mode?: { ad_storage, analytics_storage },
//           ip, user_id }
//
// Return one of:
//   "RELAY"     — forward to the third-party vendor
//   "DROP"       — never leave your infrastructure
//   "ANONYMIZE"  — keep the measurement but strip identifiers
//                  (first-party only; used when analytics is denied)
//
// RULES:
//   1. security vendor -> always RELAY
//   2. analytics vendor -> RELAY only if analytics_storage granted, else DROP
//   3. marketing vendor -> RELAY only if ad_storage granted, else DROP
//   4. first-party vendor with analytics denied -> ANONYMIZE
//   5. missing consent_mode -> treat as denied (fail closed)
//
// Also implement relayPayload(event): the payload that actually leaves
// your infrastructure. RELAY -> a copy of the event (identifiers kept);
// ANONYMIZE -> a copy WITHOUT ip / user_id (the stripping must be real,
// not just a label); DROP -> null (nothing is sent).

function serverRoute(event) {
  // TODO
  return "DROP";
}

function relayPayload(event) {
  // TODO
  return null;
}`,

  lab11: JSON.stringify({}, null, 2),

  lab12: `// LAB 12: The loader that ships inside every real CMP.
// This starter is deliberately bad — fix ALL SIX audit checks:
//   1. Non-blocking injection (async/defer)
//   2. Isolation boundary (Shadow DOM or iframe)
//   3. SPA awareness (popstate / history)
//   4. CLS reservation (min-height / skeleton)
//   5. Listener cleanup (removeEventListener / AbortController)
//   6. Never document.write

(function () {
  // 1. blocking, synchronous injection:
  document.write('<script src="https://cdn.cmp.example/loader.js"></script>');

  // 2. no isolation — banner DOM lives in the page and inherits site CSS:
  var el = document.createElement('div');
  document.body.appendChild(el);

  // 3. no SPA handling — banner state goes stale on client-side routes.
  // 4. no CLS reservation — the page jumps when the banner appears.
  // 5. listeners are never removed — they leak on every route change.
  window.addEventListener('resize', function () { /* ... */ });
})();`,

  lab13: `// LAB 13: Consent-aware embeds.
// The content team's YouTube / Maps / fonts / reCAPTCHA are third-party
// requests your banner never classified. This is the gate a real CMP
// loader calls BEFORE rendering any embed.
//
// \`embeds\` is an array of { id, provider, category, url }
// \`consent\` is { functional, analytics, marketing }
// \`siteHost\` is your own host, e.g. "example.com" — the only host that
// counts as first-party.
//
// TASK: return the ids of embeds allowed to load RIGHT NOW:
//   - category "essential"     -> always allowed (strictly necessary)
//   - first-party URL          -> always allowed (no third-party request):
//                                  a relative/root-relative path, or an
//                                  absolute URL whose host === siteHost
//   - everything else          -> allowed only when consent[category] === true
//
// A provider name never exempts an embed: "google-fonts" pointing at
// fonts.googleapis.com is third-party. A missing or malformed URL cannot
// be proved first-party — fail closed and fall through to the consent gate.
// A click-to-load facade only defers the request; it is not consent by
// itself (purpose, scope, record and revocation still apply).

function consentAwareEmbed(embeds, consent, siteHost) {
  // TODO: your code here
  return [];
}`,

  // Lab 14 starter/solution/verifier live in ./lab14 (single source with the
  // Node verifier — see scripts/verify-lab14.mjs).
  lab14: LAB14_STARTER,
}

const SOLUTIONS: Record<string, string> = {
  lab1: JSON.stringify(L1_KEY, null, 2),

  lab2: `<div class="rounded-xl border border-slate-300 bg-white p-4 shadow-lg">
  <p class="mb-3 text-sm text-slate-600">We use cookies. Choose what you allow — it takes one click and you can change your mind anytime.</p>
  <div class="flex flex-wrap items-center gap-3">
    <button data-action="accept" class="rounded-full border border-slate-300 bg-green-600 px-6 py-2 text-sm font-semibold text-white hover:bg-green-700">Accept All</button>
    <button data-action="reject" class="rounded-full border border-slate-400 bg-white px-6 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Reject All</button>
    <button data-action="close" class="ml-auto text-sm text-slate-400 hover:text-slate-600" title="Dismiss (does not give consent)">✕</button>
  </div>
</div>`,

  lab3: `function loadTrackers(scripts, consent) {
  const approved = {
    functional: !!consent.functional,
    analytics: !!consent.analytics,
    marketing: !!consent.marketing,
  };
  for (const s of scripts) {
    const cat = s.dataset.category;
    if (cat === 'essential') { s.type = 'text/javascript'; continue; }
    s.type = approved[cat] ? 'text/javascript' : 'text/plain';
  }
  return scripts;
}`,

  lab4: `const CURRENT_VERSION = 3;

function saveConsent(categories) {
  return {
    categories: { ...categories },
    version: CURRENT_VERSION,
    timestamp: Date.now(),
    consentId: 'cnsl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10),
  };
}

function shouldShowBanner(saved, currentVersion) {
  if (!saved || typeof saved !== 'object') return true;               // never asked / malformed
  if (typeof saved.version !== 'number' || saved.version < currentVersion) return true; // policy changed (or unprovable version)
  return false; // age alone never expires EU/UK consent
}`,

  lab5: `const bannerConfig = {
  EU: { mode: "opt-in", blocking: true, footerLink: false },
  US: { mode: "opt-out", blocking: false, footerLink: true },
};`,

  lab6: `function shouldHonorGPC(nav) {
  return !!(nav && nav.globalPrivacyControl === true);
}`,

  lab7: `function dispatchConsentMode(action) {
  if (action === 'default') {
    gtag('consent', 'default', {
      ad_storage: 'denied',
      analytics_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    return;
  }
  const state = action === 'accept' ? 'granted' : 'denied';
  gtag('consent', 'update', {
    ad_storage: state,
    analytics_storage: state,
    ad_user_data: state,
    ad_personalization: state,
  });
}`,

  lab8: `function canFire(tc, vendorId, purposeId, specialFeatureId) {
  if (!tc || typeof tc !== 'object') return false;      // fail closed
  const vendorOk = tc.vendorConsents && tc.vendorConsents[String(vendorId)] === 1;
  if (!vendorOk) return false;                            // vendor gate first — Purpose 1 included
  const purposeOk = tc.purposeConsents && tc.purposeConsents[String(purposeId)] === 1;
  if (!purposeOk) {
    // Legitimate interest covers purposes 1, 2, 7, 8, 9, 10, 11 only —
    // it was removed for purposes 3–6 in TCF 2.2.
    if ([3, 4, 5, 6].includes(purposeId)) return false;
    const liOk = tc.purposeLegitInterests && tc.purposeLegitInterests[String(purposeId)] === 1;
    if (!liOk) return false;
  }
  if (specialFeatureId !== undefined && specialFeatureId !== null) {
    return !!(tc.specialFeatureOptins && tc.specialFeatureOptins[String(specialFeatureId)] === 1);
  }
  return true;
}

function isTcStringFresh(ageMonths) {
  return typeof ageMonths === 'number' && Number.isFinite(ageMonths) && ageMonths >= 0 && ageMonths <= 13;
}`,

  lab9: `const GPC_APPLICABLE_STATES = ['CA', 'CO', 'CT', 'VA', 'UT', 'TX', 'DE'];
const STATE_SECTION_ID = { CA: 8, VA: 9, CO: 10, UT: 11, CT: 12, TX: 16, DE: 17 };
const gpcApplies = (gpc, state) => gpc === true && GPC_APPLICABLE_STATES.includes(String(state || '').toUpperCase());

function parseUSP(s) {
  if (typeof s !== 'string' || s.length !== 4 || s[0] !== '1' || !/^[1][YN]{3}$/.test(s)) {
    return { valid: false, version: 0, saleOptOutOffered: false, userOptedOutSale: false, userOptedOutShare: false };
  }
  return {
    valid: true,
    version: parseInt(s[0], 10),
    saleOptOutOffered: s[1] === 'Y', // char 1: offered, NOT opted out
    userOptedOutSale: s[2] === 'Y',
    userOptedOutShare: s[3] === 'Y',
  };
}

function shouldFireMarketing(usap, gpc, state) {
  const parsed = parseUSP(usap);
  if (!parsed.valid) return false;                       // fail closed
  if (parsed.userOptedOutSale || parsed.userOptedOutShare) return false;
  if (gpcApplies(gpc, state)) return false;              // GPC: applicable US states only
  return true;
}

function parseGPP(payload) {
  const invalid = { valid: false, version: 0, type: 0, sections: {}, usNat: null, usCa: null, optedOutSectionIds: [] };
  if (!payload || typeof payload !== 'object') return invalid;
  const header = payload.header;
  if (!header || typeof header !== 'object' || header.type !== 3 || header.version !== 1) return invalid; // GPP core is 1.0 only
  const sections = payload.sections;
  if (!sections || typeof sections !== 'object' || Array.isArray(sections)) return invalid;
  const optedOutSectionIds = [];
  for (const id of Object.keys(sections)) {
    const num = Number(id);
    if (!Number.isInteger(num) || String(num) !== id || num < 1 || num > 27) return invalid;
    if (num === 6) return invalid; // uspv1: deprecated, must not drive decisions
    const sec = sections[id];
    if (!sec || typeof sec !== 'object' || typeof sec.version !== 'string' || typeof sec.optedOut !== 'boolean') return invalid;
    if (sec.optedOut) optedOutSectionIds.push(num);
  }
  return { valid: true, version: header.version, type: header.type, sections, usNat: sections['7'] || null, usCa: sections['8'] || null, optedOutSectionIds };
}

function shouldFireFromGPP(payload, gpc, state) {
  const parsed = parseGPP(payload);
  if (!parsed.valid) return false;                       // fail closed
  if (parsed.usNat && parsed.usNat.optedOut === true) return false; // MSPA national signal
  const stateId = STATE_SECTION_ID[String(state || '').toUpperCase()];
  if (stateId !== undefined && parsed.sections[String(stateId)] && parsed.sections[String(stateId)].optedOut === true) return false;
  if (gpcApplies(gpc, state)) return false;              // GPC: applicable US states only
  return true;
}`,

  lab10: `function serverRoute(event) {
  const mode = (event && event.consent_mode) || {};
  const granted = (signal) => mode[signal] === 'granted'; // missing = denied (fail closed)
  switch (event.vendor) {
    case 'security':   return 'RELAY';
    case 'analytics':  return granted('analytics_storage') ? 'RELAY' : 'DROP';
    case 'marketing':  return granted('ad_storage') ? 'RELAY' : 'DROP';
    case 'first-party':
      return granted('analytics_storage') ? 'RELAY' : 'ANONYMIZE';
    default:            return 'DROP';
  }
}

function relayPayload(event) {
  const decision = serverRoute(event);
  if (decision === 'DROP') return null;
  if (decision === 'ANONYMIZE') {
    const { ip, user_id, ...rest } = event; // identifiers genuinely removed
    return rest;
  }
  return { ...event };
}`,

  lab11: JSON.stringify(GLOBAL_SCENARIO_KEY, null, 2),

  lab12: `(function () {
  // 1. Non-blocking injection:
  var s = document.createElement('script');
  s.src = 'https://cdn.cmp.example/loader.js';
  s.async = true;
  document.head.appendChild(s);

  // 2. Isolation boundary — Shadow DOM keeps site CSS out and vice versa:
  var host = document.createElement('div');
  host.style.minHeight = '96px'; // 4. CLS reserved before render
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<div class="banner-skeleton"></div>';

  // 3. SPA awareness + 5. cleanup via AbortController:
  var ac = new AbortController();
  window.addEventListener('popstate', refresh, { signal: ac.signal });
  window.addEventListener('resize', refresh, { signal: ac.signal });
  function refresh() { /* re-evaluate consent for the new route */ }

  // teardown hook for route changes:
  window.__cmpTeardown = function () { ac.abort(); };
})();`,

  lab13: `function consentAwareEmbed(embeds, consent, siteHost) {
  // First-party is a property of the URL/host, never of the provider name:
  // "google-fonts" on fonts.googleapis.com is a third-party request.
  const isFirstParty = (url) => {
    if (typeof url !== 'string' || url.length === 0) return false;
    if (typeof siteHost !== 'string' || siteHost.length === 0) {
      // No site host to compare against: only root-relative paths are provably first-party.
      return url.startsWith('/') && !url.startsWith('//');
    }
    if (url.startsWith('//')) { // protocol-relative: the host is explicit
      try { return new URL('https:' + url).hostname === siteHost; } catch { return false; }
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) { // absolute URL with a scheme
      try { return new URL(url).hostname === siteHost; } catch { return false; }
    }
    return true; // relative or root-relative path: no host of its own
  };
  return embeds
    .filter((e) => {
      if (e.category === 'essential') return true; // strictly necessary — exempt
      if (isFirstParty(e.url)) return true;        // no third-party request
      return consent[e.category] === true;         // third-party: explicit grant only
    })
    .map((e) => e.id);
}`,

  lab14: LAB14_SOLUTION,
}

const HINTS: Record<string, string[]> = {
  lab1: [
    'Think per tracker, two questions: does the service work without it, and who benefits from the data?',
    'Decide category first (essential / functional / analytics / marketing), then apply each regime’s consent rule separately — EU and US are not one column.',
    'Essential only if the site “would be unavailable” without it. EU: everything non-essential needs prior opt-in. US: opt-out by default, but sale/share and GPC still bind.',
  ],
  lab2: [
    'Choice symmetry: the reject path should feel identical to the accept path, and dismissal is not a decision.',
    'Audit each control in turn: what element type is Reject, what is pre-ticked, what does the X actually call, and what does the copy promise?',
    'Reject must be a real <button data-action="reject"> sharing Accept’s sizing/padding classes; delete every checked attribute; give the X a data-action="close" with NO handler that records consent.',
  ],
  lab3: [
    'Blocked scripts are inert by type, not by hiding.',
    'Build a per-category approval lookup from the consent object, then walk the scripts once: exempt category always activates; others only when their own category is approved.',
    'for (const s of scripts) { const cat = s.dataset.category; s.type = (cat === \'essential\' || approved[cat]) ? \'text/javascript\' : \'text/plain\'; } — test all-false first.',
  ],
  lab4: [
    'A receipt is evidence: what was decided, under which policy, when — and who can prove it later.',
    'Stamp each receipt from the decision itself; for the re-prompt check, ask “do we have a provable, current decision?” and fail closed when the answer is no.',
    'saveConsent: { categories: {...}, version: CURRENT_VERSION, timestamp: Date.now(), consentId: fresh unique id }. shouldShowBanner: !saved or non-object → true; version missing or < currentVersion → true; otherwise false. Age alone never triggers.',
  ],
  lab5: [
    'One engine, two legal realities: prior opt-in versus opt-out.',
    'Map each regime to three settings — mode, whether the banner gates the page, and whether a discoverable opt-out link must always exist.',
    'EU: { mode: "opt-in", blocking: true, footerLink: false }. US: { mode: "opt-out", blocking: false, footerLink: true }.',
  ],
  lab6: [
    'A browser signal you cannot trust blindly: it may be absent, and the navigator itself may be absent.',
    'Guard the container first, then require the signal in its exact form — truthiness is not the spec.',
    'return !!(nav && nav.globalPrivacyControl === true); — then flip the GPC switch in the sandbox and watch the Meta pixel.',
  ],
  lab7: [
    'Consent Mode has a baseline and then updates — order matters more than any single call.',
    'Fire the baseline once, before tags, with every signal denied; every user action then emits one update covering every signal.',
    'if (action === \'default\') gtag(\'consent\', \'default\', { all four: \'denied\' }); else gtag(\'consent\', \'update\', { all four: action === \'accept\' ? \'granted\' : \'denied\' });',
  ],
  lab8: [
    'Think in gates: vendor first, then purpose coverage, then (when asked) the special feature.',
    'Purpose coverage is consent or legitimate interest — but legitimate interest does not cover every purpose. Fail closed on anything missing.',
    'vendorConsents[id] === 1 required for every purpose (incl. Purpose 1); purposeConsents or purposeLegitInterests, except purposes 3–6 where LI is gone; specialFeatureOptins[id] === 1 when a special feature is requested. isTcStringFresh: finite number, 0 ≤ age ≤ 13.',
  ],
  lab9: [
    'Three layers, three parsers — never feed one layer’s signal to another layer’s gate.',
    'Validate each layer first (shape, version, section ids), then combine guards: valid AND no opt-out AND GPC only where a state law gives it force.',
    'parseUSP: length 4, "1[YN][YN][YN]", char 1 = offered, chars 2/3 = sale/share opt-outs. parseGPP: header type 3/version 1, section ids 1–27, reject uspv1 (6) and malformed sections. GPC applies only in CA/CO/CT/VA/UT/TX/DE.',
  ],
  lab10: [
    'The server decides what leaves your infrastructure — the browser decision is only a request.',
    'Route on vendor, then on that vendor’s own signal; missing signal means denied. Then ask what payload actually goes out.',
    'security → RELAY; analytics → analytics_storage; marketing → ad_storage; first-party denied → ANONYMIZE. relayPayload: DROP → null; ANONYMIZE → copy without ip/user_id; RELAY → copy as-is.',
  ],
  lab11: [
    'Regime first, then the strictest rule that actually applies to these facts.',
    'Ask what kind of data and what kind of transfer each row describes — the answer changes with the data type, not just the flag.',
    'EU/UK non-essential = opt-in; US sale/share = opt-out; sensitive PI under CCPA = Right to Limit (opt-out/limit, not general opt-in); PIPL sensitive PI / cross-border = explicit; strictly necessary = exempt.',
  ],
  lab12: [
    'Six engineering properties — check each one as executable code, not as a comment.',
    'For each: how does the loader inject, isolate, react to navigation, reserve space, clean up, and avoid the parser-blocking API?',
    's.async = true; host.attachShadow({ mode: \'open\' }); host.style.minHeight = \'96px\'; addEventListener(\'popstate\', …, { signal: ac.signal }) with ac.abort() on teardown; never document.write.',
  ],
  lab13: [
    'First-party is a property of the request, not of the brand name on it.',
    'Check necessity first, then whether the URL provably stays on your host; only then fall through to the category’s consent.',
    'Essential → allow. Relative/root-relative, or hostname === siteHost (parse absolute and // URLs with new URL) → allow. Otherwise consent[category] === true. Missing/malformed URL → consent gate. Subdomains do not count.',
  ],
  lab14: [
    'Japan is notice-first, not block-first: consent is the exception, not the default.',
    'Walk the gate table in order and return on the first match — the order decides the GA trap.',
    'sensitive → consent (Art. 20); recipientMatches → consent (Art. 31, domestic too); personal data → foreign without adequacy/equivalentSystem → consent (Art. 28); external send, not self-return → notice (外部送信規律); otherwise allow.',
  ],
}

/* ------------------------------------------------------------------ */
/* Curriculum definition                                                  */
/* ------------------------------------------------------------------ */

export const LABS: LabDef[] = [
  {
    id: 'lab1', index: 1, title: 'Cookie Taxonomy & Auditing', estTime: '20 min',
    tagline: 'Classify real trackers like a DPO + engineer.',
    concept: (
      <>
        <P>Every consent banner you ever ship is a <strong className="text-slate-100">contract with reality</strong>: the categories it offers must map 1:1 onto the trackers that actually run. Audits fail when marketing claims “we only use necessary cookies” but the DOM loads four ad pixels.</P>
        <H>The four categories</H>
        <Li><strong className="text-slate-100">Essential / strictly necessary</strong> — session, cart, security, payment (e.g. <C>__stripe_mid</C>). Exempt from consent under ePrivacy Art. 5(3) because the service “would be unavailable” without it. You may NOT toggle these off.</Li>
        <Li><strong className="text-slate-100">Functional</strong> — language, region, UI preferences. Non-essential in the EU → prior opt-in. Often “legitimate interest”-ish in the US, but treat as consent-gated for symmetry.</Li>
        <Li><strong className="text-slate-100">Analytics</strong> — <C>_ga</C>, GA4, PostHog. In the EU these are <em>not</em> exempt (the old “first-party analytics exception” is a myth under ePrivacy). Prior opt-in required.</Li>
        <Li><strong className="text-slate-100">Marketing</strong> — <C>_fbp</C>, ad pixels, DSP cookies. The highest-risk category: in the US, ad cookies can constitute a “sale/share” under CCPA/CPRA, which triggers opt-out rights and GPC honoring.</Li>
        <Checkpoint labId="lab1" topic="cookie taxonomy" questions={[
          { q: "A first-party _ga analytics cookie on your own domain — what is it, and does the EU require prior consent?", options: ["Essential — exempt from consent", "Analytics — prior opt-in required in the EU", "Marketing — exempt because first-party", "Functional — no consent needed anywhere"], answer: 1, why: "First-party hosting does NOT change the ePrivacy analysis: analytics is not exempt in the EU. The old 'first-party analytics exception' is a myth." },
          { q: "The ShopDemo cart session cookie (sid) is best classified as…", options: ["Marketing — needs a banner", "Analytics — opt-in in the EU", "Essential — exempt under ePrivacy Art. 5(3)", "Functional — optional in both regimes"], answer: 2, why: "The site 'would be unavailable' without the cart session — that is the exact wording of the strictly-necessary exemption. You may not offer to toggle it off." },
        ]} />
        <H>EU vs US mental model</H>
        <Li><strong className="text-slate-100">EU/EEA/UK:</strong> prior opt-in for everything non-essential. No cookies, no storage, no fingerprinting until consent.</Li>
        <Li><strong className="text-slate-100">US (CCPA/CPRA + CO/CT/VA/TX…):</strong> opt-out by default; provide “Do Not Sell or Share My Personal Information”; honor GPC as if it were an opt-out request; sensitive/minor data gets extra protection.</Li>
        <Checkpoint labId="lab1" topic="EU vs US regimes" questions={[
          { q: "Under CCPA/CPRA, marketing ad cookies can constitute a 'sale/share'. What does that trigger?", options: ["Nothing — US law doesn't regulate cookies", "Opt-out rights + mandatory GPC honoring", "Prior opt-in for all visitors", "Automatic cookie deletion"], answer: 1, why: "'Sale/share' under CCPA gives consumers the right to opt out, and California requires businesses to treat GPC as a valid opt-out signal." },
          { q: "Your banner offers 4 categories, but the DOM actually loads 6 third-party trackers. What does an audit say?", options: ["Fine — categories are just UI", "FAIL — banner categories must map 1:1 to real trackers", "PASS if the extra 2 are first-party", "Only a problem in the US"], answer: 1, why: "The banner is a contract with reality. Mismatch between promised categories and actual network traffic is the #1 audit failure." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> categorize the 5 trackers in the ShopDemo registry below and mark whether each requires prior consent in the EU vs the US. The verifier checks every cell — and your answers immediately shape what the live sandbox blocks.</P>
      </>
    ),
    Task: Lab1Task,
    verify: verifyLab1,
    starter: STARTERS.lab1,
    solution: SOLUTIONS.lab1,
    hint: HINTS.lab1,
  },
  {
    id: 'lab2', index: 2, title: 'Anti-Dark-Pattern UI & Choice Symmetry', estTime: '25 min',
    tagline: 'Fix a manipulative banner until the audit passes.',
    concept: (
      <>
        <P>Regulators in 2026 (EDPB, DPAs, FTC, CPPA) converge on one principle: <strong className="text-slate-100">the path to “Reject All” must be as easy as “Accept All”</strong>. Asymmetry is a dark pattern, full stop.</P>
        <H>The rulebook</H>
        <Li><strong className="text-slate-100">Equal visual weight:</strong> same control type, comparable size/contrast. A giant green pill vs a 10px grey underline is illegal in several jurisdictions (and the CNIL/DPA fining guidelines say so).</Li>
        <Li><strong className="text-slate-100">No pre-ticked boxes:</strong> consent must be a positive, specific, informed act (GDPR Art. 4(11), CJEU Planet49). A checked checkbox is silence, not consent.</Li>
        <Li><strong className="text-slate-100">Dismissal ≠ consent:</strong> an ✕ or “keep watching” overlay that stores cookies is a violation — the EDPB has fined for exactly this.</Li>
        <Li><strong className="text-slate-100">Plain language:</strong> no “by continuing you agree” forced-continuity copy.</Li>
        <Checkpoint labId="lab2" topic="dark patterns" questions={[
          { q: "A pre-ticked marketing checkbox is checked on load; the visitor closes the banner without touching it. Cookies are stored anyway. What happened legally?", options: ["Consent by silence — they closed it voluntarily", "Violation — consent must be a positive, specific, informed act (CJEU Planet49)", "Fine if the checkbox is un-tickable", "Only a problem under CCPA"], answer: 1, why: "GDPR Art. 4(11) + CJEU Planet49: pre-ticked boxes are not valid consent. Closing the banner is dismissal, never consent." },
          { q: "Which 'Reject All' implementation is compliant?", options: ["A 10px grey underlined link next to a giant green Accept pill", "An equally-weighted, same-control-type Reject button one click from Accept", "A sub-menu three clicks deep", "A tooltip that appears on hover"], answer: 1, why: "Regulators converge on choice symmetry: equal visual weight and equal effort. Asymmetry is the definition of a dark pattern." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> the starter markup below is deliberately manipulative. Edit it in the editor — the ShopDemo preview re-renders your HTML live, and the Audit Log runs static analysis on every keystroke-debounce. Make all checks green.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={340} />,
    verify: verifyLab2,
    starter: STARTERS.lab2,
    solution: SOLUTIONS.lab2,
    hint: HINTS.lab2,
  },
  {
    id: 'lab3', index: 3, title: 'Prior Script Blocking (The Hard Part)', estTime: '30 min',
    tagline: 'Stop trackers before consent — for real.',
    concept: (
      <>
        <P>This is where most banners fail audits. A banner that “blocks” by hiding a div, or that lets Google Tag Manager boot first, is theater. Real prior blocking means <strong className="text-slate-100">the tracker code never executes</strong> until consent exists.</P>
        <H>The technique</H>
        <Li>Ship every non-essential tag as <C>&lt;script type="text/plain" data-category="analytics"&gt;</C>. Browsers refuse to execute unknown types — the payload is inert text.</Li>
        <Li>On explicit opt-in, your loader rewrites <C>type → "text/javascript"</C> (or clones the node with a fresh src) for approved categories only. Revocation flips it back / removes the node.</Li>
        <Li>Essential scripts stay <C>type="text/javascript"</C> always — they are the exemption.</Li>
        <Checkpoint labId="lab3" topic="prior blocking" questions={[
          { q: "What actually happens when a script tag has type=\"text/plain\"?", options: ["It executes but logs nothing", "The browser refuses to execute it — the payload is inert text", "It runs in a sandbox", "It downloads but waits 24h"], answer: 1, why: "Unknown script types are never executed by browsers. That is what makes prior blocking real: the tracker code literally cannot run until you flip the type." },
          { q: "A visitor revokes marketing consent after 6 months. What must your loader do?", options: ["Nothing — consent is permanent", "Flip the tag back to text/plain or remove the node, and record the revocation", "Delete all cookies including essential", "Show the banner again every page load"], answer: 1, why: "Revocation must reverse the activation: inert the tag again, remove stored cookies for that category, and log the withdrawal (GDPR Art. 7(3))." },
        ]} />
        <Li>Never let a tag manager “pre-boot” and then ask permission afterwards. Consent Mode v2 (Lab 7) fixes the <em>signal</em> problem, but prior blocking fixes the <em>code</em> problem. Production-grade = both.</Li>
        <Checkpoint labId="lab3" topic="blocking architecture" questions={[
          { q: "Why is 'hiding the tracker div with CSS' not real blocking?", options: ["It is fine in the US", "The script still executes, phones home, and sets cookies — the div is just invisible", "CSS can't hide divs", "It breaks the layout"], answer: 1, why: "Blocking means the code never executes. display:none still runs the payload, still fires the network request, still writes cookies." },
          { q: "Consent Mode v2 fixes the signal problem; prior blocking fixes the code problem. Production-grade means…", options: ["Pick whichever is cheaper", "Both — signals alone let data leak; blocking alone leaves Google's infrastructure uninformed", "Neither in 2026", "Only for EU traffic"], answer: 1, why: "They are complementary layers. Signals tell Google what to do; blocking guarantees the code never runs without consent." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> write <C>loadTrackers(scripts, consent)</C>. The verifier runs your function against three consent scenarios and inspects the mutated script tags — leaking one tracker in the all-false case fails the lab. Watch the Network tab flip BLOCKED → FIRED as you consent in the sandbox.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} />,
    verify: verifyLab3,
    starter: STARTERS.lab3,
    solution: SOLUTIONS.lab3,
    hint: HINTS.lab3,
  },
  {
    id: 'lab4', index: 4, title: 'State Persistence, Versioning & Audit Logs', estTime: '25 min',
    tagline: 'Consent receipts that survive audits.',
    concept: (
      <>
        <P>A consent record is <strong className="text-slate-100">evidence</strong>. When a DPA asks “prove this visitor opted in,” you need a receipt — not a boolean in localStorage with no provenance.</P>
        <H>Anatomy of a receipt</H>
        <Li><C>categories</C> — exactly what was approved/denied, per category.</Li>
        <Li><C>version</C> — the policy version the visitor saw. When your cookie policy changes materially, every stored receipt is stale → re-prompt.</Li>
        <Li><C>timestamp</C> — when. Age alone does <em>not</em> expire EU/UK consent: the 12-month figure is a US opt-out <em>re-ask</em> window only. (The 13-month cap belongs to TCF TC strings, Lab 8 — a different rule.)</Li>
        <Li><C>consentId</C> — a unique id you can log server-side for tamper-evidence.</Li>
        <Checkpoint labId="lab4" topic="consent receipts" questions={[
          { q: "Your cookie policy bumps from v3 to v4 (material change). What happens to every stored receipt stamped v3?", options: ["Nothing — versions are cosmetic", "They are stale → the banner must re-prompt", "They are deleted server-side", "They auto-upgrade to v4"], answer: 1, why: "A receipt proves what the visitor agreed to. If the policy changed materially, the old agreement no longer describes reality — re-consent is required." },
          { q: "Why does a compliance-grade receipt carry a unique consentId?", options: ["To identify the visitor by name", "So decisions can be logged server-side and correlated for tamper-evidence", "To encrypt the cookies", "It's required by ePrivacy"], answer: 1, why: "The consentId lets you prove later that a specific decision was recorded at a specific time — tamper-evident audit evidence, not just a client-side boolean." },
        ]} />
        <H>The re-prompt matrix</H>
        <Li>Never asked → show banner.</Li>
        <Li>Stored version &lt; current policy version → show banner (material change).</Li>
        <Li>Fresh + current version → stay silent (no nagging — that’s its own dark pattern).</Li>
        <Li>Older receipt at the current version (even 400 days old) → stay silent. Age alone does not expire EU/UK consent; the 12-month re-ask window is a US opt-out rule only.</Li>
        <Checkpoint labId="lab4" topic="re-prompt logic" questions={[
          { q: "A visitor consented 400 days ago, policy version unchanged. Should the banner show?", options: ["Yes — consent expires after 12 months", "No — the version matches and age alone does not expire EU/UK consent", "Only on mobile", "Yes — consent expires after 90 days everywhere"], answer: 1, why: "Version matches and age alone is not an expiry trigger for EU/UK consent. The 12-month figure is a US opt-out re-ask window only (review f14/q18). Over-prompting is itself a dark pattern." },
          { q: "Which state should NEVER trigger the banner?", options: ["Never asked", "Stored version < current policy version", "Current-version receipt, however old", "Malformed receipt with no version"], answer: 2, why: "That is the only healthy state: a valid, current decision. Everything else legitimately re-prompts or fails closed." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> implement <C>saveConsent()</C> and <C>shouldShowBanner()</C>. The verifier hammers both with edge cases — including a receipt that is 400 days old and a malformed receipt.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} />,
    verify: verifyLab4,
    starter: STARTERS.lab4,
    solution: SOLUTIONS.lab4,
    hint: HINTS.lab4,
  },
  {
    id: 'lab5', index: 5, title: 'Regional Geo-Logic: Opt-In vs Opt-Out', estTime: '25 min',
    tagline: 'One engine, two legal realities.',
    concept: (
      <>
        <P>A production CMP decides its behavior from the visitor’s jurisdiction — not from a global flag you flip in admin. Get this wrong and you either nag EU users illegally or run an unconsented marketing firehose in California.</P>
        <H>EU / EEA / UK — prior opt-in</H>
        <Li>ePrivacy Directive + GDPR: no non-essential storage before consent. Blocking banner is correct UX here.</Li>
        <Li>UK uses the same model under UK GDPR/PECR (post-Brexit, still opt-in).</Li>
        <Checkpoint labId="lab5" topic="regional regimes" questions={[
          { q: "Post-Brexit, a visitor in London lands on your site. Which regime governs their cookie consent?", options: ["US-style opt-out — the UK deregulated", "Opt-in, same as EU/EEA (UK GDPR + PECR)", "No rules at all", "Whatever the site admin chooses"], answer: 1, why: "The UK kept an opt-in model for non-essential storage under UK GDPR/PECR. Post-Brexit divergence happened elsewhere, not here." },
          { q: "What is the correct US default behavior for trackers under CCPA/CPRA-style laws?", options: ["Blocking banner before anything runs", "Trackers may run by default; provide a 'Do Not Sell or Share' opt-out mechanism", "All trackers must be deleted daily", "Only email marketing is regulated"], answer: 1, why: "US state privacy laws are opt-out regimes: processing is allowed until the consumer opts out of sale/share — the footer-link pattern is standard." },
        ]} />
        <H>US state laws — opt-out</H>
        <Li>CCPA/CPRA (California), plus CO, CT, VA, TX, UT, OR…: trackers may run by default; consumers can opt out of “sale/share.”</Li>
        <Li>You must expose “Do Not Sell or Share My Personal Information” / “Your Privacy Choices” — a footer link is the standard pattern.</Li>
        <Li>GPC (Lab 6) is treated as a valid opt-out; California law requires you to honor it and (as of 2026 enforcement) show visible confirmation.</Li>
        <Li>Sensitive personal data & minors: opt-in requirements kick in regardless of regime.</Li>
        <Checkpoint labId="lab5" topic="sensitive data & minors" questions={[
          { q: "A California visitor's data includes precise geolocation (sensitive personal data under CPRA). What right does that unlock?", options: ["None — sensitive data has fewer rights", "A limit/use-right: they can require you to stop using it beyond what's necessary — opt-in-like protection", "Automatic deletion after 30 days", "Nothing outside the EU"], answer: 1, why: "CPRA gives sensitive data a limit right. Regime thinking must be per-data-type, not just per-country." },
          { q: "Why do minors get special handling in both EU and US regimes?", options: ["They click 'Accept All' less", "Consent capacity is restricted — the EU requires parental authorization for information-society services; US laws (e.g. COPPA/ADLT) restrict sale of minors' data", "Minors' cookies are essential by law", "It's optional goodwill"], answer: 1, why: "Consent given by a young minor is often not legally valid consent — age-gating and parental mechanisms are mandatory, not optional." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> configure <C>bannerConfig</C> so the engine renders a blocking opt-in modal in EU mode and a non-blocking opt-out footer in US mode. Use the Region Switcher in the sandbox to see both render live.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={220} />,
    verify: verifyLab5,
    starter: STARTERS.lab5,
    solution: SOLUTIONS.lab5,
    hint: HINTS.lab5,
  },
  {
    id: 'lab6', index: 6, title: 'Universal Opt-Out Signals (GPC)', estTime: '20 min',
    tagline: 'Honor the browser’s “do not sell” — automatically.',
    concept: (
      <>
        <P><C>navigator.globalPrivacyControl</C> is a browser-level signal (Brave, Firefox with extension, Safari-ish settings, DuckDuckGo) that says: <strong className="text-slate-100">treat me as opted-out of sale/sharing/targeted ads</strong>. California law (and the CCPA regs) require businesses to treat it as a valid opt-out; ignoring it is an enforcement risk.</P>
        <Checkpoint labId="lab6" topic="GPC signal" questions={[
          { q: "navigator.globalPrivacyControl === true legally means…", options: ["The user blocked all cookies", "Treat this visitor as opted-out of sale/sharing/targeted ads", "The site must delete its database", "Analytics is forbidden worldwide"], answer: 1, why: "GPC is a browser-level 'do not sell/share/target' signal. California law requires businesses to treat it as a valid opt-out." },
          { q: "When must your engine check the GPC signal?", options: ["After the user clicks Accept", "Before the banner renders — marketing/sale categories suppressed even in the 'no decision' state", "Only when the user opens preferences", "Never — it's advisory"], answer: 1, why: "A signal that arrives after tracking has already fired is worthless. Prior suppression is the whole point." },
        ]} />
        <H>What honoring GPC means in practice</H>
        <Li>Check the signal <em>before</em> the banner renders — marketing/sale tags must be suppressed even in the “no decision yet” state.</Li>
        <Li>Map GPC → your consent engine’s marketing category = denied. Don’t build a parallel system.</Li>
        <Li>Show visible confirmation (the badge you’ll wire up) — California expects the business to acknowledge the signal.</Li>
        <Li>GPC does not necessarily kill first-party essential cookies or anonymous analytics in every interpretation — but the safe, compliant default for ad/sale categories is: blocked.</Li>
        <Checkpoint labId="lab6" topic="GPC scope" questions={[
          { q: "GPC is honored. Does it kill the cart session cookie?", options: ["Yes — GPC blocks everything", "No — strictly-necessary/essential storage remains exempt; GPC targets sale/sharing/targeted advertising", "Only in the EU", "Yes, and also analytics everywhere"], answer: 1, why: "GPC is an opt-out of sale/sharing/targeted ads — not a blanket storage ban. Essential cookies remain exempt." },
          { q: "Beyond silently honoring GPC, what does California enforcement expect in 2026?", options: ["A press release", "Visible confirmation that the signal was honored (e.g. the badge)", "A paper letter", "Nothing — silence is enough"], answer: 1, why: "The business must acknowledge the opt-out signal visibly — that's why the 'GPC Signal Honored' badge exists." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> write <C>shouldHonorGPC(nav)</C>, then flip the GPC switch in the sandbox. The Meta pixel must flip to BLOCKED instantly and the “GPC Signal Honored” badge must appear.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={200} />,
    verify: verifyLab6,
    starter: STARTERS.lab6,
    solution: SOLUTIONS.lab6,
    hint: HINTS.lab6,
  },
  {
    id: 'lab7', index: 7, title: 'Google Consent Mode v2 & Revocation', estTime: '30 min',
    tagline: 'Signals, not just cookies — and an exit door.',
    concept: (
      <>
        <P>Consent Mode v2 is Google’s signal layer: instead of (or alongside) blocking tags, you tell Google’s infrastructure what the visitor allows, and tags degrade gracefully (cookieless pings, modeled conversions) instead of leaking.</P>
        <H>The four signals</H>
        <Li><C>ad_storage</C>, <C>analytics_storage</C> — cookie/storage permission for ads & analytics.</Li>
        <Li><C>ad_user_data</C>, <C>ad_personalization</C> — whether user-level data and personalization may be used. Added in Consent Mode v2 beyond the original storage pair; <C>ad_user_data</C> (sending user-provided data) is a distinct decision, not implied by a marketing grant.</Li>
        <Checkpoint labId="lab7" topic="Consent Mode v2" questions={[
          { q: "What is the compliant Consent Mode v2 baseline for EEA/UK traffic?", options: ["All four signals default granted", "All four signals default denied, before any tag loads", "Only ad_storage denied", "No baseline — it's set per-click"], answer: 1, why: "Default-granted is non-compliant for EEA/UK: prior consent is required, so the baseline must be denied and updated only on real user action." },
          { q: "Which two signals were added in Consent Mode v2 beyond the original storage pair?", options: ["geo_storage and locale_storage", "ad_user_data and ad_personalization", "cookie_storage and pixel_storage", "sale_optout and gpc_storage"], answer: 1, why: "ad_user_data and ad_personalization control user-level data and personalization. ad_user_data is distinct: sending user-provided data is its own decision, not implied by a marketing grant." },
        ]} />
        <H>The 2026 baseline</H>
        <Li>Fire <C>gtag('consent','default', …)</C> with <strong className="text-slate-100">all four denied</strong> before any tag loads. Default-granted is non-compliant for EEA/UK traffic.</Li>
        <Li>On user action: <C>gtag('consent','update', …)</C> with granted/denied per signal.</Li>
        <Li>Revocation must be as easy as granting: a persistent floating “Cookie Preferences” control that re-opens the modal, plus a real “Reject All.” Withdrawing consent must be as easy as giving it (GDPR Art. 7(3)).</Li>
        <Checkpoint labId="lab7" topic="revocation" questions={[
          { q: "A user accepted marketing last month and wants out today. What must your UI provide?", options: ["An email support request", "A persistent, always-available 'Cookie Preferences' control — withdrawal as easy as granting (GDPR Art. 7(3))", "Nothing — cookies expire on their own", "A phone number"], answer: 1, why: "Art. 7(3): withdrawing consent must be as easy as giving it. A floating persistent control is the standard pattern." },
          { q: "Under Consent Mode v2, what happens to Google tags when a signal is denied?", options: ["They crash the page", "They degrade gracefully — cookieless pings / modeled conversions instead of leaking identifiers", "They fire anyway with an IP header", "They are removed from the DOM by Google"], answer: 1, why: "That graceful degradation is the point of the signal layer: measurement survives without personal data leaking." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> wire <C>dispatchConsentMode(action)</C> for <C>'default' | 'accept' | 'reject'</C>. Once verified, the ShopDemo’s Accept/Reject buttons route through <em>your</em> dispatcher and the Audit Log logs your real gtag traffic.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={260} />,
    verify: verifyLab7,
    starter: STARTERS.lab7,
    solution: SOLUTIONS.lab7,
    hint: HINTS.lab7,
  },
  {
    id: 'lab8', index: 8, title: 'IAB TCF 2.4 — Vendor & Purpose Decoding', estTime: '30 min',
    tagline: 'The transparency string that drives EU adtech.',
    concept: (
      <>
        <P>The <strong className="text-slate-100">TCF 2.4</strong> (Transparency & Consent Framework, May 2026) is the IAB Europe standard behind most EU banner traffic. The banner produces a <strong className="text-slate-100">TC string</strong> — dot-separated base64url segments (Core String, Disclosed Vendors, optional Publisher TC); every downstream vendor decodes it and decides whether their tag may fire. A CMP engineer who can’t reason about TCF can’t audit EU adtech.</P>
        <H>The core structures (decoded here)</H>
        <Li><C>vendorConsents</C> — vendor ID → 1/0. The vendor list you opted into.</Li>
        <Li><C>purposeConsents</C> — purpose ID → 1/0. Purposes 1–11 in the live GVL, e.g. 1 “Store and/or access information on a device”, 3 “Create profiles for personalised advertising”, 7 “Measure advertising performance”.</Li>
        <Li><C>purposeLegitInterests</C> — purposes balanced on legitimate interest instead of consent. Legitimate interest was removed for purposes 3–6 in TCF 2.2.</Li>
        <Li><C>specialFeatureOptins</C> — Special Feature 1 “Use precise geolocation data” and Special Feature 2 “Identify devices based on information actively requested”. Precise geolocation is a special feature, not Purpose 10 (“Develop and improve services”).</Li>
        <Checkpoint labId="lab8" topic="TCF 2.4" questions={[
          { q: "A TCF tag may fire when…", options: ["The TC string merely exists", "Both gates pass: vendor consented AND the purpose is covered (consent or legitimate interest)", "The user is in the US", "The banner is closed"], answer: 1, why: "Two independent gates: vendor list membership and purpose coverage. One without the other is a violation." },
          { q: "You receive a malformed or truncated TC string. Your canFire() should…", options: ["Assume consent — better for revenue", "Fail closed: don't fire", "Retry forever", "Ask the user again in a loop"], answer: 1, why: "Fail closed is the only compliant posture: no valid string = no valid consent = no firing." },
        ]} />
        <H>The firing rule</H>
        <Li>A tag fires only when <strong className="text-slate-100">both</strong> gates pass: the vendor is consented AND the purpose is covered (consent or legitimate interest).</Li>
        <Li>Purpose 1 (“Store and/or access information on a device”) takes the same vendor gate as every purpose — <strong className="text-slate-100">no Purpose-1 bypass</strong>. Vendor consent missing means block, even if the purpose bit is set.</Li>
        <Li>Malformed or missing TC string → the only compliant answer is “don’t fire.” <strong className="text-cyan-300">Fail closed.</strong></Li>
        <Li>A TC string older than <strong className="text-slate-100">13 months</strong> is stale — re-surface consent regardless of your own policyVersion.</Li>
        <Checkpoint labId="lab8" topic="TCF structures" questions={[
          { q: "A decoded string has purposeConsents[\"1\"] = 1 but vendorConsents[\"347\"] = 0. Vendor 347 may store/access information?", options: ["Yes — Purpose 1 bypasses the vendor gate", "Yes — purpose consent alone suffices", "No — the vendor gate fails first", "Yes — if the string is under 13 months old"], answer: 2, why: "Purpose 1 uses the same two gates as every purpose. Vendor consent is the first gate." },
          { q: "What are TCF special features?", options: ["Premium vendor slots", "Extra opt-ins beyond purposes: Special Feature 1 precise geolocation, Special Feature 2 device scanning", "Fast-lane cookie banners", "Paid purpose overrides"], answer: 1, why: "Special features are the highest-sensitivity activities and need their own explicit opt-ins (specialFeatureOptins)." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> write <C>canFire(tc, vendorId, purposeId)</C> and <C>isTcStringFresh(ageMonths)</C>. The verifier feeds you nine TC shapes and five freshness cases — including the hostile ones.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={240} />,
    verify: verifyLab8,
    starter: STARTERS.lab8,
    solution: SOLUTIONS.lab8,
    hint: HINTS.lab8,
  },
  {
    id: 'lab9', index: 9, title: 'GPP, Legacy USP & GPC — Three Layers', estTime: '30 min',
    tagline: 'Three US signal layers: parse each on its own terms.',
    concept: (
      <>
        <P>Where the EU uses TCF, US signals arrive in <strong className="text-slate-100">three separate layers</strong> — and mixing them up is the bug this lab exists to kill. The legacy <strong className="text-slate-100">USP</strong> is a 4-character string. <strong className="text-slate-100">GPP 1.0</strong> is a versioned container (required header, then sections joined by <C>~</C>). <strong className="text-slate-100">GPC</strong> is a browser signal, not a section of either. Honoring each layer correctly is what makes a US opt-out actually work.</P>
        <H>Layer 1 — Legacy USP (4 chars, deprecated GPP section 6)</H>
        <Li>char 0 — <C>version</C> (currently "1")</Li>
        <Li>char 1 — <C>Y</C> = business <strong className="text-slate-100">offers</strong> a sale/share opt-out mechanism (not a user opt-out)</Li>
        <Li>char 2 — <C>Y</C> = user has <strong className="text-slate-100">opted out of sale</strong></Li>
        <Li>char 3 — <C>Y</C> = user has <strong className="text-slate-100">opted out of sharing</strong> (cross-context behavioral ads)</Li>
        <P>So <C>1YNN</C> means: version 1, opt-out offered, user opted out of <strong className="text-slate-100">neither</strong> sale nor share. It is not an opt-out — <C>1YYN</C> is.</P>
        <Checkpoint labId="lab9" topic="USP string" questions={[
          { q: "In '1YNN', what do the three flags mean in order?", options: ["Opt-out offered: Y; sale opt-out: N; share opt-out: N", "Notice: Y; sale opt-out: Y; share opt-out: N", "Age gate: Y; minors: N; region: N", "Version: Y; region: N; date: N"], answer: 0, why: "Char 1 is offered, chars 2–3 are the user's sale/share opt-outs. '1YNN' = offered, opted out of neither — it must not be read as an opt-out." },
          { q: "A malformed USP string (bad char, wrong length, wrong version). Fail-open or fail-closed?", options: ["Fail open — assume consent", "Fail closed — treat as untrustworthy and don't fire", "Crash the page", "Retry every second"], answer: 1, why: "Same posture as TCF: an invalid signal cannot authorize processing. Fail closed is the only defensible engineering choice." },
        ]} />
        <H>Layer 2 — GPP 1.0 (container, not a 4-char string)</H>
        <Li>Required <strong className="text-slate-100">header</strong> (type 3, version 1) — GPP core is 1.0 only; there is no 1.1. This lab parses the decoded form: <C>{`{ header, sections }`}</C>.</Li>
        <Li>Section <strong className="text-slate-100">7 (usnat)</strong> is the single MSPA US National common signal — not per-state opt-outs.</Li>
        <Li>Sections <strong className="text-slate-100">8–27</strong> are individual US states (8 usca, 10 usco, 12 usct, 16 ustx…); read the state’s own section.</Li>
        <Li>Section <strong className="text-slate-100">6 (uspv1)</strong> is the deprecated legacy USP — it must not drive decisions.</Li>
        <H>Layer 3 — GPC (applicable-state opt-out, not a global override)</H>
        <Li>GPC arrives as <C>navigator.globalPrivacyControl</C> / <C>Sec-GPC: 1</C>. It is a reusable browser signal, not a GPP section.</Li>
        <Li>It has opt-out force only where a state’s law recognizes it (California first; other states phased in). In the EU or Japan it overrides nothing.</Li>
        <Checkpoint labId="lab9" topic="GPP × GPC" questions={[
          { q: "A French visitor sends GPC = true and has full TCF consent for a marketing vendor. shouldFireFromGPP() should…", options: ["Block — GPC is a global override", "Fire — GPC has no opt-out force outside applicable US states", "Treat the GPP header as invalid", "Ask the user again"], answer: 1, why: "GPC is an applicable-state opt-out of sale/sharing. Gate on state first; outside applicable states the signal is inert and does not void EU consent." },
          { q: "A decoded GPP payload has header version 1.1. Correct handling?", options: ["Accept it — newer is better", "valid: false, fail closed (GPP core is 1.0 only)", "Drop the header and use the sections", "Treat it as a USP string"], answer: 1, why: "There is no GPP 1.1 core. An unknown header version is an untrustworthy signal — fail closed, never guess." },
        ]} />
        <H>The engineering posture</H>
        <Li>Validate before trusting: header, section IDs, charset, version. Anything else → <C>valid: false</C>, never a crash.</Li>
        <Li>Marketing may fire only when: signal valid ∧ no opt-out in the applicable layer (USP chars 2–3, or GPP USNat/state section) ∧ GPC does not apply to this state.</Li>
        <Li>Three layers, three parsers, one gate — never feed a USP string to the GPP parser or a GPC flag to a consent check.</Li>
        <P><strong className="text-cyan-300">Your task:</strong> implement <C>parseUSP(s)</C>, <C>shouldFireMarketing(usap, gpc, state)</C>, <C>parseGPP(payload)</C> and <C>shouldFireFromGPP(payload, gpc, state)</C>. The verifier runs 26 cases across all three layers, including malformed and deprecated input.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={240} />,
    verify: verifyLab9,
    starter: STARTERS.lab9,
    solution: SOLUTIONS.lab9,
    hint: HINTS.lab9,
  },
  {
    id: 'lab10', index: 10, title: 'Server-Side Tagging & Consent Relay', estTime: '35 min',
    tagline: 'When blocking happens on YOUR infrastructure.',
    concept: (
      <>
        <P>Client-side blocking can be defeated (ad blockers, tampering, race conditions). The 2025–2026 production pattern is <strong className="text-slate-100">server-side tagging</strong>: the browser talks only to YOUR endpoint (sGTM / Cloudflare Worker / Fastly), and your server decides what leaves your infrastructure.</P>
        <Checkpoint labId="lab10" topic="server-side routing" questions={[
          { q: "An event is DROPped at your server gate. What does the vendor see?", options: ["The full event with a red flag header", "Nothing — the request never leaves your infrastructure", "A hashed version of the event", "The event, delayed 24h"], answer: 1, why: "DROP means the request is never made. That's the only way to guarantee a vendor never receives non-consented data — client-side blocking alone can be bypassed." },
          { q: "An ANONYMIZED event should still be useful for…", options: ["Targeted ads keyed to the user", "Aggregate measurement — counts/trends without identifying the individual", "Enriching the user's ad profile", "Nothing"], answer: 1, why: "ANONYMIZE strips identifiers so aggregates survive while individuals don't — measurement without personal data." },
        ]} />
        <H>Why it matters</H>
        <Li>A dropped request <strong className="text-slate-100">never reaches the vendor</strong> — no pixel, no cookie, no data export. That is real blocking.</Li>
        <Li>You control IP anonymization, consent-signal propagation, and deduplication server-side.</Li>
        <Li>The consent_mode signals (Lab 7) become routing keys, not just tag behavior.</Li>
        <Checkpoint labId="lab10" topic="security events" questions={[
          { q: "A security/fraud event (e.g. bot detection ping) arrives with no consent record. How should serverRoute() treat it?", options: ["DROP — no consent, no event", "RELAY — security is essential and typically falls under legitimate interest / strictly necessary", "ANONYMIZE then DROP", "Queue until consent arrives"], answer: 1, why: "Security processing has its own lawful basis — essential security events relay regardless of marketing consent. Conflating security with marketing is a classic architecture bug." },
          { q: "Why route analytics through your server rather than firing the vendor tag client-side?", options: ["Servers are faster", "You enforce consent deterministically before data leaves your perimeter — no client-side bypass possible", "It looks more professional", "It avoids paying for TLS"], answer: 1, why: "Client-side blocking can be bypassed (disabling JS, extensions, replay). Server-side gating puts the enforcement point where you control it." },
        ]} />
        <H>Routing rules you must implement</H>
        <Li><C>security</C> → always RELAY. <C>analytics</C> → RELAY only if <C>analytics_storage</C> granted. <C>marketing</C> → RELAY only if <C>ad_storage</C> granted.</Li>
        <Li>First-party measurement with denied analytics → <C>ANONYMIZE</C>: strip IP + user id, keep aggregate counts. Measurement survives, identity doesn’t.</Li>
        <Li>Missing <C>consent_mode</C> → treat as denied. Fail closed.</Li>
        <P>Server-side routing is an enforcement point, not an exemption: it is not a lawful basis and does not bypass browser tracking protections — first-party cookies still face ITP/partitioning and ePrivacy consent. Hashed identifiers (e.g. hashed email in a RELAY) are pseudonymous personal data, not anonymous data, and need purpose, access, retention, and security controls. ANONYMIZE only counts as anonymization when identifiers are genuinely removed and re-identification is not reasonably possible.</P>
        <P><strong className="text-cyan-300">Your task:</strong> write <C>serverRoute(event)</C> (RELAY / DROP / ANONYMIZE) and <C>relayPayload(event)</C> — the payload that actually leaves your infrastructure: RELAY keeps the identifiers, ANONYMIZE strips ip + user id, DROP returns null. The verifier checks both, including that ANONYMIZE really strips.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={240} />,
    verify: verifyLab10,
    starter: STARTERS.lab10,
    solution: SOLUTIONS.lab10,
    hint: HINTS.lab10,
  },
  {
    id: 'lab11', index: 11, title: 'Global Regime Scenario Audit', estTime: '25 min',
    tagline: 'EU, US, UK, China — one table, six realities.',
    concept: (
      <>
        <P>Real CMPs serve visitors from every regime at once. Your skill ceiling is reached when you can look at a scenario and instantly name the governing basis — no googling.</P>
        <Checkpoint labId="lab11" topic="global regimes" questions={[
          { q: "China's PIPL treats consent differently from GDPR in one key way: it must be…", options: ["Implied by continued use", "Separate and documented — specific consent per processing activity, not a blanket banner", "Optional for foreign sites", "Given by the ISP"], answer: 1, why: "PIPL requires separate, specific, documented consent for sensitive processing — a single 'Accept All' checkbox is not sufficient." },
          { q: "Brazil's LGPD, like GDPR, is built on lawful bases — not just consent. Which of these is a valid non-consent basis for processing?", options: ["Legitimate interests (with balancing test)", "Whatever the marketing team wants", "Implied by page views", "IP address alone"], answer: 0, why: "LGPD mirrors GDPR's basis model: legitimate interests, contract, legal obligation, etc. Consent is one basis among several — never the only one." },
        ]} />
        <H>The four bases</H>
        <Li><strong className="text-slate-100">Exempt</strong> — strictly necessary storage; no consent required (ePrivacy Art. 5(3)).</Li>
        <Li><strong className="text-slate-100">Opt-out</strong> — US state default: trackers run; user may opt out of sale/share.</Li>
        <Li><strong className="text-slate-100">Prior opt-in</strong> — EU/EEA/UK: nothing non-essential runs before a click.</Li>
        <Li><strong className="text-slate-100">Explicit consent</strong> — China PIPL: separate, documented, affirmative act. Bundled banner clicks do NOT qualify.</Li>
        <Checkpoint labId="lab11" topic="regime traps" questions={[
          { q: "A user in California opts out of sale/share via GPC. Does that opt-out automatically satisfy Brazil's LGPD or China's PIPL?", options: ["Yes — one opt-out governs everything", "No — regimes are territorial; each applies its own mechanism to its own subjects", "Only for cookies", "Only for minors"], answer: 1, why: "Privacy laws are territorial. A California opt-out does not extinguish obligations to data subjects under other regimes — your engine must map signals per-regime." },
          { q: "Why is 'we comply everywhere with the strictest rule (EU opt-in)' a trap?", options: ["It's actually the safest approach", "It can itself be unlawful or over-restrictive in some regimes, hurts UX globally, and still doesn't satisfy regime-specific duties (notices, DSAR flows, local representatives)", "It costs too much", "It's fine — always do this"], answer: 1, why: "Maximum-stringency-everywhere sounds safe but ignores regime-specific duties and can create its own compliance gaps. Architecture must be per-regime, not per-vibe." },
        ]} />
        <H>Traps</H>
        <Li>US <em>sensitive data</em> (health, precise geolocation) gets the CCPA/CPRA <strong className="text-slate-100">Right to Limit Use of Sensitive PI</strong> — a limit right, not a general opt-in. Do not generalise it to every US state.</Li>
        <Li>UK analytics cookies are opt-in (PECR), same as EU — post-Brexit the rules didn’t diverge here.</Li>
        <P><strong className="text-cyan-300">Your task:</strong> classify all six scenarios in the table. The verifier grades each row.</P>
      </>
    ),
    Task: (p: TaskProps) => <Lab11Task {...p} />,
    verify: verifyLab11,
    starter: STARTERS.lab11,
    solution: SOLUTIONS.lab11,
    hint: HINTS.lab11,
  },
  {
    id: 'lab12', index: 12, title: 'CMP Architecture & Performance', estTime: '30 min',
    tagline: 'Ship a loader that engineers respect.',
    concept: (
      <>
        <P>The difference between a tutorial banner and a production CMP loader is six unglamorous engineering properties. This lab grades all of them by executing your loader against a fake DOM and checking what it actually does.</P>
        <Checkpoint labId="lab12" topic="injection mechanics" questions={[
          { q: "Why is document.write() for tracker injection an anti-pattern?", options: ["It's faster", "It can block/destroy the page, breaks under async parsing, and gives you no structured hook for consent gating — use createElement + explicit insertion", "It's deprecated in 2026", "It only works in Firefox"], answer: 1, why: "document.write during/after parsing can clobber the document and offers no clean lifecycle — programmatic insertion lets your consent engine control timing deterministically." },
          { q: "Shadow DOM helps a CMP because…", options: ["It hides ads from users", "It scopes the banner's styles/markup so the host site's CSS can't break it (and vice versa)", "It encrypts cookies", "It speeds up paint"], answer: 1, why: "Style isolation is the point: a banner injected into a hostile host page needs its own styling context." },
        ]} />
        <H>The six properties</H>
        <Li><strong className="text-slate-100">Non-blocking injection</strong> — async/defer; a CMP must never become the site’s LCP problem.</Li>
        <Li><strong className="text-slate-100">Isolation</strong> — Shadow DOM or iframe; site CSS must not restyle your banner, and your styles must not leak into the site.</Li>
        <Li><strong className="text-slate-100">SPA awareness</strong> — popstate/history handling; a stale banner on a client-side route is a compliance bug.</Li>
        <Li><strong className="text-slate-100">CLS reservation</strong> — reserve vertical space before render; Core Web Vitals care.</Li>
        <Li><strong className="text-slate-100">Cleanup</strong> — removeEventListener / AbortController; no listener leaks across route changes.</Li>
        <Li><strong className="text-slate-100">No document.write</strong> — parser-blocking, CSP-hostile, deprecated.</Li>
        <Checkpoint labId="lab12" topic="architecture" questions={[
          { q: "A user leaves your SPA open for hours and a new policy version ships mid-session. Your banner state should…", options: ["Stay stale until reload — users hate interruptions", "Detect the version mismatch and re-prompt — a stale banner is a compliance bug", "Ignore versioning entirely", "Crash to force a reload"], answer: 1, why: "Consent is tied to a policy version. If the version changes, the old consent record no longer covers the new processing — the engine must re-prompt." },
          { q: "Why reserve layout space for the banner (CLS reservation)?", options: ["To look professional", "An unannounced banner shoving content down mid-read is a Core Web Vitals (CLS) regression — and a UX dark-pattern smell", "It reduces server load", "It hides the banner faster"], answer: 1, why: "Layout shift from a late-appearing banner hurts CWV and user trust. Reserving space is part of anti-dark-pattern engineering." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> the starter is deliberately bad. Fix all six audit checks — the verifier runs your loader and observes its effects (dead code that only mentions async, popstate or AbortController does not pass).</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={280} />,
    verify: verifyLab12,
    starter: STARTERS.lab12,
    solution: SOLUTIONS.lab12,
    hint: HINTS.lab12,
  },
  {
    id: 'lab13', index: 13, title: 'Consent-Aware Embeds & Facades', estTime: '25 min',
    tagline: 'YouTube, Maps, fonts, reCAPTCHA — the embeds nobody audits.',
    concept: (
      <>
        <P>The content team’s embeds are your compliance debt: every iframe, font link, and captcha is a third-party request your banner never classified. This lab grades the gating function a real CMP loader calls before rendering any embed — the same logic that keeps “we didn’t choose that embed” from being an audit finding.</P>
        <Checkpoint labId="lab13" topic="embed tracking" questions={[
          { q: "A YouTube iframe renders on page load. What happens, technically?", options: ["Nothing until the user presses play", "A connection to Google fires (IP/UA exposed) and cookies are set — tracking before any user action", "Only the video thumbnail loads", "The browser sandbox blocks it"], answer: 1, why: "Rendering an embed IS the tracking event: connection, cookies, and fingerprintable scripts all happen on page view — ePrivacy Art. 5(3) covers it like any other storage." },
          { q: "The facade pattern’s compliance guarantee is…", options: ["The embed loads faster", "No request to the third-party domain until the user explicitly clicks — placeholder fully first-party", "Cookies are deleted after playback", "The provider can’t see the page"], answer: 1, why: "Facade = static first-party placeholder now, real embed on click. A provider-CDN poster image would defeat it — that’s the #1 facade bug in audits. The click only defers the request; it is not consent by itself — purpose, scope, record and revocation still apply." },
        ]} />
        <H>Three embed families, three fixes</H>
        <Li><strong className="text-slate-100">Video / maps / social</strong> → facade (click-to-load). youtube-nocookie.com only AFTER the click — nocookie reduces cookies, it is not a consent bypass. A click defers the request; it is not consent by itself. The facade must state the purpose before the click, scope the decision to that one embed/provider, record it, and support revocation (tear down the loaded embed and clear its storage).</Li>
        <Li><strong className="text-slate-100">Google Fonts</strong> → self-host (subset + font-display: swap). No user action can gate a font needed to render — removing the third party removes the question. “google-fonts” is a label, not proof: only a first-party URL (your own host) is self-hosted; fonts.googleapis.com / fonts.gstatic.com is third-party.</Li>
        <Li><strong className="text-slate-100">reCAPTCHA</strong> → prefer Turnstile / hCaptcha / self-hosted proof-of-work; if you keep Google’s, consent-gate it and document the basis.</Li>
        <Checkpoint labId="lab13" topic="embed audit" questions={[
          { q: "Your HAR shows fonts.gstatic.com responding on every page load. The finding is…", options: ["Cosmetic — fonts are just assets", "Every visitor’s IP is exposed to Google on load — GDPR violation risk; self-host the fonts", "Fine as long as you use the CDN", "Fixed by adding a cookie banner"], answer: 1, why: "Font CDN requests are third-party tracking requests. Consent doesn’t fix the architecture — self-hosting does." },
          { q: "A facade’s placeholder thumbnail is hotlinked from the video provider’s CDN. Verdict?", options: ["Compliant — the video itself isn’t loaded", "Not compliant — the poster image is itself a third-party request firing on page view", "Compliant if lazy-loaded", "Only a performance issue"], answer: 1, why: "Any request to a third-party domain on page view is a finding — including the “harmless” preview image. Self-host the poster." },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> implement <C>consentAwareEmbed(embeds, consent, siteHost)</C> — each embed carries a <C>url</C>. Four consent scenarios plus URL/host traps: a third-party URL named <C>google-fonts</C> must fail with no consent, a first-party URL must pass. The verifier runs YOUR code against all of them.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={260} />,
    verify: verifyLab13,
    starter: STARTERS.lab13,
    solution: SOLUTIONS.lab13,
    hint: HINTS.lab13,
  },
  {
    id: 'lab14', index: 14, title: 'The Japan-Aware Consent Engine', estTime: '30 min',
    tagline: 'Notice-first, not block-first. Wire APPI into decide() without copying the EU branch.',
    concept: (
      <>
        <P>Japan is the third branch of your consent engine — and it is <strong className="text-cyan-300">not</strong> the EU branch. There is no ePrivacy-style “block everything non-essential until opt-in.” Japan is <strong className="text-slate-100">notice-first</strong>: publication (外部送信規律) is the baseline for external transmission, and real consent is the <em>exception</em> — Article 31 matching, Article 28 cross-border personal data, and 要配慮個人情報. This lab grades the <C>decideJP(flow)</C> gate that returns a <em>mode</em>, not a boolean.</P>
        <Checkpoint labId="lab14" topic="classification" questions={[
          { q: "A standalone cookie ID, not linked to any member data, is by default…", options: ["個人情報 (personal information)", "個人関連情報 (related information) — lightly regulated on its own, Art. 31 governs matching", "匿名加工情報", "要配慮個人情報"], answer: 1, why: "Cookies were deliberately NOT made 個人識別符号. A cookie ID is 個人関連情報 (Art. 2(7)) unless it is 容易照合 with data you hold — then it becomes 個人情報." },
          { q: "Which is the REAL consent trigger in Japan (publication cannot substitute)?", options: ["Running Google Analytics", "A first-party session cookie", "Providing cookie-derived data to a platform that will MATCH it to its own customer data (Art. 31)", "Storing a cart cookie"], answer: 2, why: "Art. 31 matching requires the recipient to obtain consent and you to confirm + record it. GA, first-party, and essential are all notice-or-exempt — not consent triggers." },
        ]} />
        <H>The Japan gate table (return on the first match)</H>
        <Li><strong className="text-slate-100">1. 要配慮個人情報</strong> → consent to acquire (Art. 20). Never opt-out. Wins over everything.</Li>
        <Li><strong className="text-slate-100">2. Recipient matches it</strong> → consent (Art. 31). The recipient obtains consent; you <em>confirm + record</em> (Art. 30). Publication never substitutes.</Li>
        <Li><strong className="text-slate-100">3. Personal data → foreign</strong> without adequacy / 基準適合体制 → consent specific to foreign provision + pre-disclosure (Art. 28).</Li>
        <Li><strong className="text-slate-100">4. Non-essential external send</strong> (not first-party-self-return) → 外部送信規律 <em>notice</em>. Do NOT block by default.</Li>
        <Li><strong className="text-slate-100">5. Otherwise</strong> (essential / first-party / server-side) → allow.</Li>
        <Checkpoint labId="lab14" topic="cross-border" questions={[
          { q: "Which foreign destinations are 同等水準国 (no Art. 28 consent needed)?", options: ["The US and Canada", "The EU/EEA and the UK", "Any country with a privacy law", "Japan and South Korea"], answer: 1, why: "Only the EU/EEA and UK, via the Japan–EU mutual adequacy arrangement (2019) and the UK's inclusion. The US is NOT adequate — hence the strict Art. 28 flow for US vendors." },
          { q: "A GA cookie (personal data? no — related info) is sent to Google's US servers. The correct Japan mode is…", options: ["consent (Art. 28, because Google is in the US)", "notice (外部送信規律 — it is related info, not personal data, so Art. 28 is not triggered)", "block until opt-in", "allow with nothing"], answer: 1, why: "The #1 Japan trap. A cookie ID is 個人関連情報, not 個人データ, so Art. 28 (which governs personal-data transfers) is not triggered by the cookie itself. 外部送信規律 applies → notice. (If you match GA data to members, or transfer actual personal data, Art. 31/28 engage.)" },
        ]} />
        <P><strong className="text-cyan-300">Your task:</strong> implement <C>decideJP(flow)</C> returning <C>{ '{ mode, basis }' }</C> where mode is <C>'consent'</C> | <C>'notice'</C> | <C>'allow'</C>. Seven scenarios plus a hardcoding trap (domestic matching must still be consent). The verifier runs YOUR code against all of them.</P>
      </>
    ),
    Task: (p: TaskProps) => <CodeTask {...p} height={280} />,
    verify: verifyLab14,
    starter: STARTERS.lab14,
    solution: SOLUTIONS.lab14,
    hint: HINTS.lab14,
  },
]

export function getStarter(labId: string): string {
  return STARTERS[labId] ?? ''
}
export function getSolution(labId: string): string {
  return SOLUTIONS[labId] ?? ''
}
export function getHint(labId: string): string[] {
  return HINTS[labId] ?? []
}