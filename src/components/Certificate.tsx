import React, { useEffect, useState } from 'react'
import { Award, Download, Lock } from 'lucide-react'
import { useProgress } from '../store'
import { LABS } from '../content/labs'
import { PROJECTS } from '../content/projects'

const NAME_KEY = 'consentlab.learner.name'

function drawCertificate(name: string, dateStr: string): string {
  const W = 1600, H = 1131 // A4 landscape ratio
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!

  // Background
  const bg = x.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0b0e14'); bg.addColorStop(1, '#0e1a24')
  x.fillStyle = bg; x.fillRect(0, 0, W, H)

  // Double border
  x.strokeStyle = '#22d3ee'; x.lineWidth = 6
  x.strokeRect(48, 48, W - 96, H - 96)
  x.strokeStyle = 'rgba(34,211,238,0.35)'; x.lineWidth = 2
  x.strokeRect(72, 72, W - 144, H - 144)

  const center = (text: string, y: number, font: string, color: string) => {
    x.font = font; x.fillStyle = color; x.textAlign = 'center'
    x.fillText(text, W / 2, y)
  }

  center('CONSENTLAB', 220, '700 34px ui-monospace, monospace', '#22d3ee')
  center('Certificate of Completion', 330, '800 84px system-ui, sans-serif', '#f1f5f9')
  center('Privacy & Consent Engineering — 2026 Curriculum', 400, '400 30px system-ui, sans-serif', '#94a3b8')

  center('This certifies that', 520, '400 28px system-ui, sans-serif', '#64748b')
  center(name || 'A Dedicated Learner', 640, '800 72px system-ui, sans-serif', '#f8fafc')

  x.strokeStyle = 'rgba(148,163,184,0.4)'; x.lineWidth = 2
  x.beginPath(); x.moveTo(W / 2 - 320, 690); x.lineTo(W / 2 + 320, 690); x.stroke()

  center(
    `has completed ${LABS.length} verified hands-on labs and ${PROJECTS.length} capstone projects`,
    770, '400 30px system-ui, sans-serif', '#94a3b8',
  )
  center(
    'covering GDPR/ePrivacy, CCPA/CPRA, GPC, IAB TCF, GPP/USP, Japan APPI / 外部送信規律, server-side consent relay, and CMP architecture',
    820, '400 26px system-ui, sans-serif', '#64748b',
  )

  center(`Issued ${dateStr}`, 950, '400 26px ui-monospace, monospace', '#64748b')
  center('Labs and projects verified by automated checks — not attendance.', 1000, 'italic 400 22px system-ui, sans-serif', '#475569')

  // Seal
  x.beginPath(); x.arc(W - 200, H - 200, 80, 0, Math.PI * 2)
  x.fillStyle = 'rgba(34,211,238,0.12)'; x.fill()
  x.strokeStyle = '#22d3ee'; x.lineWidth = 3; x.stroke()
  x.font = '800 26px system-ui, sans-serif'; x.fillStyle = '#22d3ee'; x.textAlign = 'center'
  x.fillText('CMP', W - 200, H - 208)
  x.font = '600 18px system-ui, sans-serif'
  x.fillText('ENGINEER', W - 200, H - 180)

  return c.toDataURL('image/png')
}

export default function Certificate() {
  const s = useProgress()
  const allDone = s.labsDone.filter(Boolean).length === LABS.length && s.projectsDone.filter(Boolean).length === PROJECTS.length
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [downloaded, setDownloaded] = useState(false)

  useEffect(() => { localStorage.setItem(NAME_KEY, name) }, [name])

  const download = () => {
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const url = drawCertificate(name.trim(), dateStr)
    const a = document.createElement('a')
    a.href = url
    a.download = `consentlab-certificate-${(name.trim() || 'learner').toLowerCase().replace(/\s+/g, '-')}.png`
    a.click()
    setDownloaded(true)
  }

  return (
    <div className={`rounded-xl border p-4 ${allDone ? 'border-cyan-500/50 bg-gradient-to-br from-slate-900 to-cyan-950/30' : 'border-slate-800 bg-slate-900/40'}`}>
      <div className="flex items-center gap-3">
        <Award className={`h-6 w-6 shrink-0 ${allDone ? 'text-cyan-300' : 'text-slate-400'}`} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-slate-100">Completion Certificate</p>
          <p className="mt-0.5 text-[12.5px] text-slate-400">
            {allDone
              ? `All ${LABS.length} labs and ${PROJECTS.length} capstones verified. Claim your certificate — it renders as a real PNG you can keep, post, or put on a résumé.`
              : `Locked — complete all ${LABS.length} labs and ${PROJECTS.length} capstones to unlock (${s.labsDone.filter(Boolean).length + s.projectsDone.filter(Boolean).length}/${LABS.length + PROJECTS.length} done · curriculum mastery ${s.mastery}%).`}
          </p>
        </div>
        {allDone ? <Download className="h-5 w-5 text-slate-400" /> : <Lock className="h-5 w-5 text-slate-400" />}
      </div>
      {allDone && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => { setName(e.target.value); setDownloaded(false) }}
            placeholder="Your name (as it should appear)"
            className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-base text-slate-100 focus:border-cyan-500"
          />
          <button
            onClick={download}
            className="flex items-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-[13px] font-bold text-slate-950 min-h-11 transition-colors hover:bg-cyan-400"
          >
            <Download className="h-4 w-4" /> {downloaded ? 'Downloaded — again?' : 'Download certificate'}
          </button>
        </div>
      )}
    </div>
  )
}