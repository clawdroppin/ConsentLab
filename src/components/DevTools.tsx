import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, Database, ScrollText, Trash2 } from 'lucide-react'
import { useAudit, useDraft, useProgress, useSandbox } from '../store'
import { snapshotNetwork, cookieJar, complianceScan } from '../engine'
import type { NetStatus } from '../types'

type Tab = 'network' | 'storage' | 'audit'

const STATUS_STYLE: Record<NetStatus, string> = {
  FIRED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  BLOCKED: 'bg-red-500/15 text-red-300 border-red-500/40',
  COOKIELESS: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
}

export default function DevTools() {
  const s = useSandbox()
  const { audit, clearAudit } = useAudit()
  const { labsDone } = useProgress()
  const lab2Draft = useDraft('lab2')
  const [tab, setTab] = useState<Tab>('network')

  const simOpts = useMemo(
    () => ({ policyVersion: s.policyVersion, noticePublished: s.noticePublished, adMatching: s.adMatching }),
    [s.policyVersion, s.noticePublished, s.adMatching],
  )

  const network = useMemo(
    () => snapshotNetwork(s.region, s.gpc, s.consent, simOpts),
    [s.region, s.gpc, s.consent, simOpts],
  )
  const cookies = useMemo(() => cookieJar(s.region, s.gpc, s.consent, simOpts), [s.region, s.gpc, s.consent, simOpts])
  const scan = useMemo(
    () => complianceScan({
      region: s.region, gpc: s.gpc, consent: s.consent,
      policyVersion: s.policyVersion, lab2Draft: lab2Draft ?? '', lab7Done: labsDone[6],
      noticePublished: s.noticePublished, adMatching: s.adMatching,
    }),
    [s.region, s.gpc, s.consent, s.policyVersion, lab2Draft, labsDone[6], s.noticePublished, s.adMatching],
  )

  const failCount = scan.filter((c) => !c.ok).length
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const ids: Tab[] = ['network', 'storage', 'audit']
    const current = ids.indexOf(tab)
    if (current < 0) return
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (current + 1) % ids.length
    else if (e.key === 'ArrowLeft') next = (current - 1 + ids.length) % ids.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = ids.length - 1
    if (next === null) return
    e.preventDefault()
    setTab(ids[next])
    tabRefs.current[next]?.focus()
  }

  // Announce only the newest audit entry (visually hidden live region,
  // rendered regardless of the active tab so entries added while the
  // Network/Storage tab is showing are still heard).
  const [announcement, setAnnouncement] = useState('')
  const lastAnnouncedId = useRef(0)
  useEffect(() => {
    const latest = audit[0]
    if (latest && latest.id !== lastAnnouncedId.current) {
      lastAnnouncedId.current = latest.id
      setAnnouncement(`${latest.time} ${latest.level}: ${latest.message}`)
    }
  }, [audit])

  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'network', label: 'Network', icon: <Globe className="h-3.5 w-3.5" />, badge: network.filter((n) => n.status === 'FIRED').length },
    { id: 'storage', label: 'Storage', icon: <Database className="h-3.5 w-3.5" /> },
    { id: 'audit', label: 'Audit Log', icon: <ScrollText className="h-3.5 w-3.5" />, badge: failCount || undefined },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col border-t border-slate-800 lg:border-t-0 lg:border-l">
      <div aria-live="polite" role="status" className="sr-only">{announcement}</div>
      {/* Tab bar */}
      <div role="tablist" aria-label="Developer tools" onKeyDown={onTabKeyDown} className="flex items-center gap-1 border-b border-slate-800 bg-slate-950 px-2 pt-1.5">
        {tabs.map((t, ti) => (
          <button
            key={t.id}
            ref={(el) => { tabRefs.current[ti] = el }}
            role="tab"
            id={`devtool-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`devtool-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 rounded-t-md border-x border-t px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              tab === t.id
                ? 'border-slate-700 bg-slate-900 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-300'
            }`}
          >
            {t.icon} {t.label}
            {t.badge !== undefined && (
              <span className={`ml-1 rounded-full px-1.5 py-px text-[11px] font-bold ${
                t.id === 'audit' ? 'bg-red-500/20 text-red-300' : 'bg-slate-700 text-slate-300'
              }`}>
                {t.badge}
              </span>
            )}
          </button>
        ))}
        {tab === 'audit' && (
          <button onClick={clearAudit} className="ml-auto mb-1 flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-400">
            <Trash2 className="h-3 w-3" /> clear
          </button>
        )}
      </div>

      {/* Panel body */}
      <div role="tabpanel" id={`devtool-panel-${tab}`} aria-labelledby={`devtool-tab-${tab}`} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto bg-slate-900">
        {tab === 'network' && (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12px]">
            <thead className="sticky top-0 bg-slate-900">
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-3 py-1.5">Status</th>
                <th className="px-2 py-1.5">Host</th>
                <th className="px-2 py-1.5">Category</th>
                <th className="px-2 py-1.5">Note</th>
              </tr>
            </thead>
            <tbody>
              {network.map((n) => (
                <tr key={n.id + n.host} className="border-b border-slate-800/60">
                  <td className="px-3 py-1.5">
                    <span className={`inline-block rounded-full border px-2 py-px text-[11px] font-bold ${STATUS_STYLE[n.status]}`}>
                      {n.status}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[11px] text-slate-300">{n.host}</td>
                  <td className="px-2 py-1.5 text-slate-400">{n.category}</td>
                  <td className="px-2 py-1.5 text-[11px] text-slate-400">{n.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {tab === 'storage' && (
          <div className="space-y-3 p-3">
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                document.cookie <span className="ml-1 font-normal normal-case text-slate-400">({cookies ? cookies.split('; ').length : 0} cookies)</span>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#0d1220] p-2 font-mono text-[11.5px] leading-relaxed">
                {cookies ? (
                  cookies.split('; ').map((c) => {
                    const name = c.split('=')[0]
                    return <div key={name} className="text-slate-300"><span className="text-amber-300">{name}</span>=<span className="text-emerald-300">{c.slice(name.length + 1)}</span></div>
                  })
                ) : (
                  <div className="text-slate-400">(no cookies — every tracker that fired is blocked, or none has run yet)</div>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">Consent receipt — simulated, stored as sandboxState.consent in localStorage["consentlab.progress.v1"]</div>
              <pre className="overflow-x-auto rounded-md border border-slate-800 bg-[#0d1220] p-2 font-mono text-[11.5px] leading-relaxed text-slate-300">
{JSON.stringify(s.consent ?? null, null, 2)}
              </pre>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="rounded-md border border-slate-800 bg-[#0d1220] p-2">
                <div className="text-slate-400">Policy version</div>
                <div className="font-mono text-cyan-300">v{s.policyVersion}</div>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#0d1220] p-2">
                <div className="text-slate-400">Consent timestamp</div>
                <div className="font-mono text-cyan-300">
                  {s.consent ? new Date(s.consent.timestamp).toLocaleString() : '—'}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-1 p-3">
            {/* Automated compliance scan */}
            <div className="mb-2 rounded-md border border-slate-800 bg-slate-950 p-2">
              <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">Automated compliance scan</div>
              {scan.map((c, i) => (
                <div key={i} className={`flex items-start gap-1.5 py-0.5 text-[12px] ${c.ok ? 'text-emerald-300/90' : 'text-red-300'}`}>
                  <span className="mt-px shrink-0">{c.ok ? '✓' : '✗'}</span>
                  {/* Status comes from ok (icon + colour above), not from a
                      PASS:/FAIL: prefix embedded in the label. */}
                  <span>{c.label.replace(/^(?:PASS|FAIL|WARN|INFO):\s*/, '')}</span>
                </div>
              ))}
            </div>
            {audit.length === 0 && (
              <div className="text-[12px] text-slate-400">No events yet — interact with the sandbox or your code.</div>
            )}
            {audit.map((a) => (
              <div key={a.id} className="audit-fail-new flex items-start gap-2 rounded px-1 py-0.5 text-[12px]">
                <span className="shrink-0 font-mono text-[11px] text-slate-400">{a.time}</span>
                <span className={`shrink-0 font-bold ${
                  a.level === 'PASS' ? 'text-emerald-400' : a.level === 'FAIL' ? 'text-red-400' : 'text-amber-400'
                }`}>
                  {a.level}
                </span>
                <span className="text-slate-300">{a.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}