import React, { useMemo, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'
import { Globe, ShieldOff, Cookie, ShoppingCart, Star, RotateCcw, FileText } from 'lucide-react'
import { useDraft, useSandbox } from '../store'
import { LABS } from '../content/labs'

const PRODUCTS = [
  { name: 'Ergo Keyboard Pro', price: '$129', tag: 'Best seller', emoji: '⌨️' },
  { name: 'Noise-Cancel Headset', price: '$249', tag: 'New', emoji: '🎧' },
  { name: '4K Webcam', price: '$89', tag: '', emoji: '📷' },
]

export default function Sandbox() {
  const s = useSandbox()
  const lab2Draft = useDraft('lab2')
  const [prefsOpen, setPrefsOpen] = useState(false)
  const prefsRef = useOverlay<HTMLDivElement>(prefsOpen, () => setPrefsOpen(false))

  // Guarded: an out-of-range Lab 2 (empty/short LABS) must not crash the
  // pane. Falls back to the first lab's starter, then to empty markup —
  // never changes which starter renders when Lab 2 exists.
  const lab2 = LABS.find((l) => l.index === 2) ?? LABS[0]
  const bannerHtml = useMemo(() => {
    if (lab2Draft && lab2Draft.trim()) return lab2Draft
    return lab2?.starter ?? ''
  }, [lab2Draft, lab2?.starter])

  const gpcHonored = s.gpc

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Live sandbox</span>

        {/* Region switcher */}
        <div className="flex overflow-hidden rounded-md border border-slate-700 text-[11.5px] font-semibold">
          <button
            aria-pressed={s.region === 'EU'}
            onClick={() => s.setRegion('EU')}
            className={`px-2.5 py-1 transition-colors ${s.region === 'EU' ? 'bg-cyan-700 min-h-11 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}
            title="EU/EEA — strict prior opt-in (ePrivacy + GDPR)"
          >
            🇪🇺 EU/EEA · Opt-in
          </button>
          <button
            aria-pressed={s.region === 'US'}
            onClick={() => s.setRegion('US')}
            className={`px-2.5 py-1 transition-colors ${s.region === 'US' ? 'bg-cyan-700 min-h-11 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}
            title="California/US — opt-out (CCPA/CPRA)"
          >
            🇺🇸 US · Opt-out
          </button>
          <button
            aria-pressed={s.region === 'JP'}
            onClick={() => s.setRegion('JP')}
            className={`px-2.5 py-1 transition-colors ${s.region === 'JP' ? 'bg-cyan-700 min-h-11 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}
            title="Japan — notice-first (APPI + 外部送信規律 27-12)"
          >
            🇯🇵 JP · Notice
          </button>
        </div>

        {/* GPC toggle */}
        <button
          aria-pressed={s.gpc}
          onClick={() => s.setGPC(!s.gpc)}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
            s.gpc ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-300' : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
          title="Simulate navigator.globalPrivacyControl = true"
        >
          <ShieldOff className="h-3.5 w-3.5" />
          GPC {s.gpc ? '= true' : '= false'}
        </button>

        {/* Policy version */}
        <button
          onClick={s.bumpPolicyVersion}
          className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11.5px] font-semibold text-slate-400 hover:text-slate-200"
          title="Increment the cookie policy version — stored receipts become stale"
        >
          <FileText className="h-3.5 w-3.5" /> Policy v{s.policyVersion} (bump)
        </button>

        <button
          onClick={() => s.decide('reset')}
          className="ml-auto flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11.5px] font-semibold text-slate-400 hover:text-slate-200"
          title="Forget all consent decisions"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset consent
        </button>
      </div>

      {/* Japan-only levers — the two facts that make JP behave differently */}
      {s.region === 'JP' && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900/60 px-3 py-1.5">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Japan levers</span>
          <button
            aria-pressed={s.noticePublished}
            onClick={() => s.setNoticePublished(!s.noticePublished)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              s.noticePublished
                ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-300'
                : 'border-red-500/70 bg-red-500/10 text-red-300'
            }`}
            title="外部送信規律 (電事法 27-12): publish a plain-Japanese notice describing the data sent, the recipient and the purpose. This — not a consent wall — is Japan's baseline."
          >
            外部送信規律 notice: {s.noticePublished ? '✓ published' : '✗ missing'}
          </button>
          <button
            aria-pressed={s.adMatching}
            onClick={() => s.setAdMatching(!s.adMatching)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              s.adMatching
                ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
            title="Article 31: an ad platform MATCHES your cookie-derived data against its own users. This REQUIRES consent — the recipient obtains it, you confirm + record (Art. 30). Japan's real consent trigger."
          >
            Art. 31 matching: {s.adMatching ? 'ON' : 'off'}
          </button>
        </div>
      )}

      {/* ShopDemo surface — intentionally LIGHT mode */}
      <div className="shopdemo relative min-h-0 flex-1 overflow-y-auto">
        {/* Fake store header */}
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-indigo-600 text-[11px] text-white">SD</span>
            ShopDemo
          </div>
          <div className="ml-2 hidden gap-3 text-[12px] text-slate-500 sm:flex">
            <span>Electronics</span><span>Deals</span><span>Support</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-700">
            <ShoppingCart className="h-3.5 w-3.5" /> Cart (2)
          </div>
        </div>

        {/* GPC badge — mandatory visible confirmation in CA. GPC is a US
            signal: in Japan it has NO legal effect, so it suppresses nothing. */}
        {gpcHonored && s.region !== 'JP' && (
          <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[12px] font-semibold text-emerald-800">
            <ShieldOff className="h-4 w-4" />
            GPC Signal Honored — you are treated as opted out of sale/sharing &amp; targeted ads. Marketing tags suppressed.
          </div>
        )}
        {gpcHonored && s.region === 'JP' && (
          <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-[12px] font-semibold text-slate-600">
            <ShieldOff className="h-4 w-4" />
            GPC signaled — but it is a US/California signal: no legal effect under APPI, marketing is NOT suppressed in Japan.
          </div>
        )}

        {/* 外部送信規律 — Japan's baseline compliance route (電事法 27-12) */}
        {s.region === 'JP' && !s.noticePublished && (
          <div className="mx-4 mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-800">
            <div className="flex items-center gap-2">⚠ 外部送信規律 violation — 外部送信</div>
            <p className="mt-1 font-normal text-red-700">
              User data is sent to third parties (GA, Hotjar, Meta) with <strong>no published notice</strong>.
              Japan is notice-first, so the trackers still <em>run</em> — but running is <strong>not lawful</strong> until you
              publish a plain-Japanese notice (data sent · recipient · purpose). Flip the lever above; the Audit Log agrees.
            </p>
          </div>
        )}
        {s.region === 'JP' && s.noticePublished && (
          <div className="mx-4 mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[12px] font-semibold text-emerald-800">
            ✓ 外部送信規律 satisfied — notice published (data sent, recipient, purpose in plain Japanese). External sends are lawful; no consent wall required.
          </div>
        )}
        {s.region === 'JP' && s.adMatching && (
          <div className="mx-4 mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800">
            <div className="flex items-center gap-2">第三者提供の突合 — Article 31 consent required</div>
            <p className="mt-1 font-normal text-amber-700">
              An ad platform is <strong>matching</strong> your cookie-derived data against its own users. Publication never substitutes:
              the <strong>recipient must obtain consent</strong>, and you must <strong>confirm it and keep a record</strong> (Art. 30).
              Marketing tags are blocked until the visitor opts in.
            </p>
          </div>
        )}

        {/* Stale consent — any region: a receipt for an old policy version is not valid consent */}
        {s.consent && s.consent.version < s.policyVersion && (
          <div className="mx-4 mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800">
            <div className="flex items-center gap-2">⚠ Stored consent is stale — v{s.consent.version}, current policy v{s.policyVersion}</div>
            <p className="mt-1 font-normal text-amber-700">
              A stale receipt is <strong>not valid consent</strong>: the banner must re-prompt, and non-essential trackers are
              treated as unconsented until the visitor decides again. Click the cookie button (or the banner) to re-prompt.
            </p>
          </div>
        )}

        {/* Hero */}
        <div className="px-4 py-5">
          {/* h2, not h1: the centre pane (lesson/lab/home) owns the one h1. */}
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Gear up. Ship faster.</h2>
          <p className="mt-1 text-[13px] text-slate-500">
            Free shipping over $50 · 30-day returns · {s.region === 'EU'
              ? 'EU/EEA shopper — strict opt-in regime active'
              : s.region === 'JP'
                ? 'Japan shopper — notice-first regime active (APPI · 外部送信規律)'
                : 'California shopper — opt-out regime active'}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PRODUCTS.map((p) => (
              <div key={p.name} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="mb-2 flex h-20 items-center justify-center rounded-lg bg-slate-100 text-3xl">{p.emoji}</div>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-slate-800">{p.name}</span>
                  <span className="text-[13px] font-bold text-indigo-700">{p.price}</span>
                </div>
                {p.tag && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{p.tag}</span>}
              </div>
            ))}
          </div>
        </div>

        {/* US footer opt-out link (Module 5) */}
        {s.region === 'US' && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 text-[12px] text-slate-500">
            <button
              onClick={() => setPrefsOpen(true)}
              className="font-semibold text-indigo-700 underline hover:text-indigo-900"
            >
              Do Not Sell or Share My Personal Information
            </button>
            <span className="mx-2">·</span>
            <button onClick={() => setPrefsOpen(true)} className="text-slate-500 underline hover:text-slate-700">Your Privacy Choices</button>
          </div>
        )}

        {/* Spacer so the pane-relative banner doesn't cover the footer */}
        <div className="h-28" />

        {/* Persistent revocation control (Module 7) */}
        {s.consent && (
          <button
            onClick={() => setPrefsOpen(true)}
            aria-label="Cookie preferences — revoke or change consent anytime"
            title="Cookie preferences — revoke or change consent anytime (GDPR Art. 7(3))"
            className="absolute bottom-3 left-3 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg ring-2 ring-cyan-400/60 transition-transform hover:scale-105"
          >
            <Cookie className="h-5 w-5 text-amber-300" />
          </button>
        )}

        {/* Learner-built banner — rendered from the Lab 2 draft. Clicks on
            data-action buttons are delegated here so the SOLUTION banner
            (which marks controls with data-action only) actually works;
            elements carrying their own inline onclick win, so nothing
            double-fires. */}
        {/* Pane-relative (absolute to the .shopdemo container above), not
            viewport-fixed: below lg it cannot cover the whole phone screen. */}
        <div
          className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] backdrop-blur"
          onClick={(e) => {
            const el = (e.target as HTMLElement).closest?.('[data-action]') as HTMLElement | null
            if (!el || el.hasAttribute('onclick')) return
            const action = el.getAttribute('data-action')
            if (action === 'accept') s.decide('accept')
            else if (action === 'reject') s.decide('reject')
            else if (action === 'close') s.decide('dismiss')
          }}
          dangerouslySetInnerHTML={{ __html: bannerHtml }}
        />

        {/* Preferences / revocation modal */}
        {prefsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPrefsOpen(false)}>
            <div
              ref={prefsRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="prefs-title"
              tabIndex={-1}
              className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="prefs-title" className="text-[15px] font-bold text-slate-900">Your cookie preferences</h3>
              <p className="mt-1 text-[12.5px] text-slate-500">
                Changing your mind is as easy as giving consent — GDPR Art. 7(3). Current record:{' '}
                {s.consent
                  ? <code className="font-mono text-[11px]">{s.consent.consentId.slice(0, 16)}…{s.consent.version < s.policyVersion ? ` (stale — v${s.consent.version})` : ''}</code>
                  : 'none'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button data-autofocus onClick={() => { s.decide('accept'); setPrefsOpen(false) }}
                  className="rounded-full bg-green-700 px-4 py-2 min-h-11 text-[13px] font-semibold text-white hover:bg-green-700">
                  Accept All
                </button>
                <button onClick={() => { s.decide('reject'); setPrefsOpen(false) }}
                  className="rounded-full border border-slate-400 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
                  Reject All
                </button>
                <button onClick={() => setPrefsOpen(false)} className="ml-auto text-[12px] text-slate-600 hover:text-slate-600">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Star rating strip to fill the light surface */}
      <div className="flex items-center gap-1 border-t border-slate-800 bg-slate-950 px-3 py-1 text-[11px] text-slate-400">
        <Star className="h-3 w-3 text-amber-400" /> ShopDemo is a simulation — every tracker request is faked by the ConsentLab engine.
      </div>
    </div>
  )
}