import type { Category, CheckResult, ConsentCategories, ConsentRecord, NetworkEntry, Region } from './types'

export const POLICY_VERSION_START = 3

/* ------------------------------------------------------------------ */
/* Tracker registry — the fake ShopDemo's real backend trackers        */
/* ------------------------------------------------------------------ */

export interface TrackerDef {
  id: string
  name: string
  url: string
  host: string
  category: Category
  cookie: string
  purpose: string
}

export const TRACKERS: TrackerDef[] = [
  {
    id: 'sid', name: 'sid', url: 'https://shopdemo.io/cart/session', host: 'shopdemo.io',
    category: 'essential', cookie: 'sid=8f3a…c21', purpose: 'First-party session / cart continuity. Strictly necessary — no consent required (ePrivacy Art. 5(3), GDPR Recital 32).',
  },
  {
    id: 'stripe', name: '__stripe_mid', url: 'https://js.stripe.com/v3/', host: 'stripe.com',
    category: 'essential', cookie: '__stripe_mid=9b1e…44d0', purpose: 'Payment fraud prevention set by the PSP. Necessary for the contract — no consent required.',
  },
  {
    id: 'ga', name: '_ga', url: 'https://www.google-analytics.com/g/collect?v=2&tid=G-DEMO', host: 'google-analytics.com',
    category: 'analytics', cookie: '_ga=GA1.2.1051…87', purpose: 'Google Analytics 4 visitor statistics. In the EU this is NOT exempt — prior opt-in required (CJEU Planet49, C-673/17 line of case law).',
  },
  {
    id: 'hj', name: 'hj-session', url: 'https://cdn.hjassets.com/146132/hj.js', host: 'hjassets.com',
    category: 'functional', cookie: 'hjSessionUser_146132=eyJ…', purpose: 'Session recording / UX analytics. Treated as non-essential in the EU → prior opt-in.',
  },
  {
    id: 'fb', name: '_fbp', url: 'https://connect.facebook.net/en_US/fbevents.js', host: 'connect.facebook.net',
    category: 'marketing', cookie: '_fbp=fb.1.1700…9221', purpose: 'Meta ad pixel. Marketing category → prior opt-in in EU; in the US it is a "sale/share" issue governed by opt-out + GPC.',
  },
]

export const COOKIELESS_PING = {
  id: 'ping', name: 'First-party telemetry ping', url: 'https://shopdemo.io/telemetry/ping', host: 'shopdemo.io',
}

/* Module 1 answer key ------------------------------------------------- */

export interface L1Answer { category: Category; eu: boolean; us: boolean }
export type L1Answers = Record<string, L1Answer>

export const L1_KEY: L1Answers = {
  sid: { category: 'essential', eu: false, us: false },
  stripe: { category: 'essential', eu: false, us: false },
  ga: { category: 'analytics', eu: true, us: false },
  hj: { category: 'functional', eu: true, us: false },
  fb: { category: 'marketing', eu: true, us: false },
}

export function emptyL1Answers(): L1Answers {
  const out: L1Answers = {}
  for (const t of TRACKERS) out[t.id] = { category: 'essential', eu: false, us: false }
  return out
}

/* ------------------------------------------------------------------ */
/* Consent engine — decides what fires, given region / GPC / consent    */
/* ------------------------------------------------------------------ */

/**
 * A consent receipt written for an OLDER policy version is not valid
 * consent: the banner must re-prompt, and gating falls back to the
 * regime default until the visitor decides again.
 */
export function activeConsent(consent: ConsentRecord | null, policyVersion: number): ConsentRecord | null {
  if (!consent) return null
  return consent.version >= policyVersion ? consent : null
}

export function trackerStatus(
  t: TrackerDef,
  region: Region,
  gpc: boolean,
  consent: ConsentRecord | null,
  adMatching = false,
  policyVersion: number = POLICY_VERSION_START,
): 'FIRED' | 'BLOCKED' {
  if (t.category === 'essential') return 'FIRED' // exempt everywhere
  // Staleness is enforced HERE, at the boundary: a receipt below the
  // current policy version is treated as no consent, so a direct caller
  // cannot gate a tracker off a stale receipt by forgetting to filter
  // first. Omitting `policyVersion` enforces the starting policy
  // (POLICY_VERSION_START) as a floor — it never disables the check.
  // Callers that have advanced the policy MUST pass their current version.
  const active = activeConsent(consent, policyVersion)
  if (region === 'JP') {
    // Japan is NOTICE-FIRST: 外部送信規律 (電気通信事業法 27-12) makes
    // publication the legal baseline — external sends RUN, they are not
    // blocked by default. GPC is a US/California signal with no legal
    // effect under APPI. The real consent trigger is Article 31: when a
    // recipient MATCHES the data, consent is required (the recipient
    // obtains it; the source confirms + records per Art. 30).
    if (adMatching && t.category === 'marketing') {
      return active?.categories.marketing ? 'FIRED' : 'BLOCKED'
    }
    return 'FIRED'
  }
  if (gpc && t.category === 'marketing') return 'BLOCKED' // GPC = opt-out of sale/sharing, honored by law in CA
  if (active) return active.categories[t.category as keyof ConsentCategories] ? 'FIRED' : 'BLOCKED'
  // No explicit (valid) choice yet:
  //  EU  → prior opt-in: everything non-essential is blocked
  //  US  → opt-out default: trackers fire until the visitor opts out
  return region === 'US' ? 'FIRED' : 'BLOCKED'
}

/** Optional simulation parameters shared by the network/jar/scan views. */
export interface SimOpts {
  /**
   * Current cookie-policy version; receipts below it are stale → invalid.
   * When omitted, POLICY_VERSION_START is the floor — omitting it never
   * disables the staleness check. Callers tracking an advanced policy
   * must pass their current version explicitly.
   */
  policyVersion?: number
  /** JP only: has the 外部送信規律 notice been published? */
  noticePublished?: boolean
  /** JP only: is an ad platform matching the data (Art. 31)? */
  adMatching?: boolean
}

export function snapshotNetwork(region: Region, gpc: boolean, consent: ConsentRecord | null, opts: SimOpts = {}): NetworkEntry[] {
  const now = new Date()
  const time = now.toTimeString().slice(0, 8)
  const policyVersion = opts.policyVersion ?? POLICY_VERSION_START
  const active = activeConsent(consent, policyVersion)
  const stale = consent !== null && active === null
  const adMatching = !!opts.adMatching
  const entries: NetworkEntry[] = []
  for (const t of TRACKERS) {
    // Pass the raw receipt + current version: trackerStatus enforces
    // staleness itself. `active` above is only for the stale-note text.
    const status = trackerStatus(t, region, gpc, consent, adMatching, policyVersion)
    let note: string
    if (status === 'BLOCKED') {
      note = adMatching && region === 'JP' && t.category === 'marketing'
        ? 'Blocked: Art. 31 — recipient matching requires consent'
        : stale
          ? 'Blocked: stored consent is stale (policy changed) — re-prompt required'
          : gpc && t.category === 'marketing'
            ? 'Blocked: GPC signal honored'
            : 'Blocked: no consent for this category'
    } else if (region === 'JP' && t.category !== 'essential' && opts.noticePublished !== true) {
      note = `${t.cookie} — ⚠ FIRES, but 外部送信規律 violation until a plain-Japanese notice is published`
    } else {
      note = t.cookie
    }
    entries.push({
      id: `${t.id}-${time}`,
      time,
      method: t.category === 'marketing' || t.category === 'analytics' ? 'POST' : 'GET',
      url: t.url,
      host: t.host,
      category: t.category,
      status,
      note,
    })
  }
  // First-party, cookieless telemetry — fires regardless, sets no cookie
  entries.push({
    id: `ping-${time}`,
    time,
    method: 'POST',
    url: COOKIELESS_PING.url,
    host: COOKIELESS_PING.host,
    category: 'first-party',
    status: 'COOKIELESS',
    note: 'Cookieless ping — no storage access, generally outside ePrivacy cookie rules',
  })
  return entries
}

export function cookieJar(region: Region, gpc: boolean, consent: ConsentRecord | null, opts: SimOpts = {}): string {
  const policyVersion = opts.policyVersion ?? POLICY_VERSION_START
  return TRACKERS
    .filter((t) => trackerStatus(t, region, gpc, consent, !!opts.adMatching, policyVersion) === 'FIRED')
    .map((t) => t.cookie)
    .join('; ')
}

/* ------------------------------------------------------------------ */
/* Compliance scan — the Audit Log's automated rule engine              */
/* ------------------------------------------------------------------ */

export interface ScanContext {
  region: Region
  gpc: boolean
  consent: ConsentRecord | null
  policyVersion: number
  lab2Draft: string
  lab7Done: boolean
  /** JP only: 外部送信規律 notice published? */
  noticePublished?: boolean
  /** JP only: ad platform matching (Art. 31)? */
  adMatching?: boolean
}

export function complianceScan(ctx: ScanContext): CheckResult[] {
  const out: CheckResult[] = []
  const { region, gpc, consent, policyVersion } = ctx
  const adMatching = !!ctx.adMatching
  // A stale receipt (older policy version) is NOT valid consent — gate on
  // the activated record so the scan and the Network tab agree.
  const active = activeConsent(consent, policyVersion)
  // Every region/GPC verdict below reads this snapshot — the same output the
  // Network tab shows — never a fresh trackerStatus call or a bare ctx flag.
  // (The JP notice flag is passed in only so snapshotNetwork can mark the
  // affected entries; the check itself reads that marking from the snapshot.)
  const snap = snapshotNetwork(region, gpc, consent, { policyVersion, noticePublished: ctx.noticePublished, adMatching })

  const isTrackable = (n: NetworkEntry) => n.category !== 'essential' && n.category !== 'first-party'
  const isConsented = (n: NetworkEntry) => !!active && active.categories[n.category as keyof ConsentCategories] === true

  // 1. Regime enforcement — verified against the ACTUAL network snapshot,
  //    not re-derived from the same rules (a real assertion, not a rubber stamp).
  if (region === 'EU') {
    const unconsentedFires = snap.filter((n) => isTrackable(n) && n.status === 'FIRED' && !isConsented(n))
    // Inverse check: a consented non-essential tracker must fire. A BLOCKED
    // entry here is a fail-closed regression, not compliance — except
    // marketing under GPC, where the GPC gate (checked in §2) legitimately
    // outranks consent.
    const consentedBlocked = snap.filter(
      (n) => isTrackable(n) && n.status === 'BLOCKED' && isConsented(n) && !(gpc && n.category === 'marketing'),
    )
    out.push({
      ok: unconsentedFires.length === 0 && consentedBlocked.length === 0,
      label: unconsentedFires.length > 0
        ? `FAIL: prior opt-in violated — ${unconsentedFires[0].host} (${unconsentedFires[0].category}) fired without valid consent`
        : consentedBlocked.length > 0
          ? `FAIL: consented tracker suppressed — ${consentedBlocked[0].host} (${consentedBlocked[0].category}) is BLOCKED despite active consent`
          : active === null
            ? 'PASS: EU prior opt-in enforced — no non-essential tracker fires before consent'
            : 'PASS: EU consent recorded — trackers fire only for categories the visitor approved',
    })
  } else if (region === 'US') {
    // Opt-out default: firing without consent is lawful until a signal or a
    // recorded choice says otherwise. So the snapshot must show no marketing
    // firing under GPC, and — once a consent record exists — no unconsented
    // category firing. Either violation fails the check.
    const gpcMarketingFires = gpc ? snap.filter((n) => n.category === 'marketing' && n.status === 'FIRED') : []
    const unconsentedFires = active
      ? snap.filter((n) => isTrackable(n) && n.status === 'FIRED' && !isConsented(n))
      : []
    out.push({
      ok: gpcMarketingFires.length === 0 && unconsentedFires.length === 0,
      label: gpcMarketingFires.length > 0
        ? `FAIL: GPC signaled but ${gpcMarketingFires[0].host} (marketing) still fires in the US`
        : unconsentedFires.length > 0
          ? `FAIL: consent recorded but ${unconsentedFires[0].host} (${unconsentedFires[0].category}) fired without consent for that category`
          : gpc
            ? 'PASS: US opt-out regime — GPC honored; no marketing tracker fires'
            : active
              ? 'PASS: US opt-out regime — recorded consent respected; trackers fire only for approved categories'
              : 'PASS: US opt-out regime — trackers may fire by default, but "Do Not Sell/Share" + GPC must be honored',
    })
  } else {
    out.push({
      ok: true,
      label: 'INFO: Japan notice-first regime — 外部送信規律 publication is the baseline; external sends may run (legality checked below)',
    })
    // 1b. JP — 外部送信規律: the notice is the baseline compliance route.
    // Read from the snapshot: snapshotNetwork marks every FIRED non-essential
    // entry with a "外部送信規律 violation" note when no notice is published.
    // A fire without that marking (notice published) passes; a marked fire
    // fails — the verdict follows the evidence, not the ctx flag alone.
    const unnoticedFires = snap.filter(
      (n) => isTrackable(n) && n.status === 'FIRED' && (n.note ?? '').includes('外部送信規律 violation'),
    )
    out.push({
      ok: unnoticedFires.length === 0,
      label: unnoticedFires.length === 0
        ? 'PASS: 外部送信規律 — no external send in the snapshot lacks a published notice (data sent, recipient, purpose)'
        : `FAIL: 外部送信規律 violation — ${unnoticedFires[0].host} sent data to a third party with NO published notice. Firing is NOT lawful until you publish.`,
    })
    // 1c. JP — Article 31 matching (only when the simulation is on).
    // The adMatching lever selects the scenario; the verdict reads the
    // snapshot entry for the marketing tag, in both directions.
    if (adMatching) {
      const fb = snap.find((n) => n.host === 'connect.facebook.net')
      const firedWithoutConsent = !!fb && fb.status === 'FIRED' && active?.categories.marketing !== true
      const blockedDespiteConsent = !!fb && fb.status === 'BLOCKED' && active?.categories.marketing === true
      out.push({
        ok: !firedWithoutConsent && !blockedDespiteConsent,
        label: firedWithoutConsent
          ? 'FAIL: Art. 31 — ad platform is matching cookie data but no consent is on file; marketing tags must not run'
          : blockedDespiteConsent
            ? 'FAIL: Art. 31 — marketing blocked despite matching consent on file; the recipient obtained it, source confirmed + recorded (Art. 30)'
            : active?.categories.marketing === true
              ? 'PASS: Art. 31 — matching consent on file; recipient obtained it, source confirmed + recorded (Art. 30)'
              : 'PASS: Art. 31 — marketing blocked until consent (recipient obtains it, source confirms + records)',
      })
    }
  }

  // 2. GPC honored — a US/California signal; meaningless under APPI.
  // Read FIRED/BLOCKED from the snapshot, not from a fresh trackerStatus call.
  if (gpc && region === 'JP') {
    out.push({
      ok: true,
      label: 'INFO: GPC is a US signal — no legal effect under APPI; marketing is NOT suppressed by it in Japan',
    })
  } else if (gpc) {
    const marketingFires = snap.filter((n) => n.category === 'marketing' && n.status === 'FIRED')
    out.push({
      ok: marketingFires.length === 0,
      label: marketingFires.length === 0
        ? 'PASS: GPC signal honored — marketing/sale tags suppressed'
        : `FAIL: GPC signaled but ${marketingFires[0].host} (marketing) still fires!`,
    })
  } else {
    out.push({ ok: true, label: 'INFO: GPC not signaled by this browser profile' })
  }

  // 3. Consent receipt freshness / versioning
  if (consent) {
    out.push({
      ok: consent.version >= policyVersion,
      label: consent.version >= policyVersion
        ? `PASS: consent receipt matches current policy v${consent.version}`
        : `FAIL: stored consent is for policy v${consent.version} but current is v${policyVersion} — banner must re-prompt`,
    })
    const ageDays = (Date.now() - consent.timestamp) / 86400000
    // Age alone never expires consent. The 12-month figure is a US opt-out
    // re-ask window only; elsewhere re-prompt on policy-version change (above).
    if (region === 'US') {
      out.push({
        ok: ageDays <= 365,
        label: ageDays <= 365
          ? `PASS: US opt-out record is ${Math.max(1, Math.round(ageDays))}d old — inside the 12-month re-ask window`
          : 'FAIL: US opt-out record older than 12 months — re-ask permitted (re-ask window elapsed)',
      })
    } else {
      out.push({
        ok: true,
        label: `PASS: consent is ${Math.max(1, Math.round(ageDays))}d old — age alone does not expire consent; re-prompt only on a policy-version change`,
      })
    }
    const consentIdOk = typeof consent.consentId === 'string' && consent.consentId.length >= 8
    out.push({
      ok: consentIdOk,
      label: consentIdOk
        ? 'PASS: tamper-evident consent receipt carries a unique consentId'
        : 'FAIL: consent receipt lacks a unique consentId (missing or shorter than 8 characters)',
    })
  } else {
    out.push({ ok: true, label: 'INFO: no consent decision recorded yet' })
  }

  // 4. Choice symmetry (Module 2 draft)
  const sym = darkPatternChecks(ctx.lab2Draft)
  const symFail = sym.filter((c) => !c.ok)
  out.push({
    ok: symFail.length === 0,
    label: symFail.length === 0
      ? 'PASS: banner choice symmetry — equal-weight reject, no pre-ticked boxes, X ≠ consent'
      : `FAIL: dark patterns present — ${symFail[0].label}`,
  })

  // 5. Revocation path
  out.push({
    ok: ctx.lab7Done,
    label: ctx.lab7Done
      ? 'PASS: persistent revocation control available (Consent Mode v2 wired)'
      : 'WARN: no persistent "cookie preferences" revocation control yet (Lab 7)',
  })

  return out
}

/* ------------------------------------------------------------------ */
/* Module 2 dark-pattern static analysis (shared by Lab 2 + scan)       */
/* ------------------------------------------------------------------ */

export function darkPatternChecks(html: string): CheckResult[] {
  const checks: CheckResult[] = []
  const src = html || ''

  // 1. Reject control must be a real <button> with data-action="reject"
  const rejectBtn = /<button[^>]*data-action=["']reject["'][^>]*>/i.exec(src)
  checks.push({
    ok: !!rejectBtn,
    label: '"Reject All" is a real <button data-action="reject"> (not a buried link)',
  })

  // 2. No pre-ticked checkboxes
  const preTicked = /<input[^>]*\bchecked\b/i.test(src)
  checks.push({ ok: !preTicked, label: 'No pre-ticked checkboxes (GDPR Art. 4(11) — consent must be a free, specific, informed action)' })

  // 3. Close / X button must NOT record consent
  const closeTags = src.match(/<[a-z]+[^>]*data-action=["']close["'][^>]*>/gi) || []
  const closeSaves = closeTags.some((tag) => /saveconsent|accept/i.test(tag))
  checks.push({
    ok: closeTags.length > 0 && !closeSaves,
    label: 'Closing via X / dismiss does NOT count as consent',
  })

  // 4. Visual symmetry: reject button is styled like a real control
  const styled = !!rejectBtn && /class=["'][^"']*\S+\s+\S+[^"']*["']/.test(rejectBtn![0])
  checks.push({ ok: styled, label: '"Reject All" has equal visual weight (a styled control, not grey micro-text)' })

  // 5. Accept control present and wired
  checks.push({
    ok: /data-action=["']accept["']/i.test(src),
    label: '"Accept All" control present and wired (data-action="accept")',
  })

  // 6. No forced-continuity / manipulative copy
  const manipulative = /\b(must accept|you have no choice|accept to continue browsing|by closing you accept)\b/i.test(src)
  checks.push({ ok: !manipulative, label: 'No manipulative / forced-continuity copy' })

  return checks
}

/* ------------------------------------------------------------------ */
/* Safe execution of learner code                                       */
/* ------------------------------------------------------------------ */

export function runLearner<T>(
  code: string,
  body: string,
): { ok: boolean; value?: T; error?: string } {
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict";\n${code}\n${body}`)
    const value = fn() as T
    return { ok: true, value }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export function genConsentId(): string {
  const rnd = Math.random().toString(36).slice(2, 10)
  return `cnsl_${Date.now().toString(36)}_${rnd}`
}

export function fmtTime(d = new Date()): string {
  return d.toTimeString().slice(0, 8)
}