import { useEffect, useRef, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'
import { Bot, Send, Settings2, X, Sparkles } from 'lucide-react'
import { readDrafts, useNav, useProgress } from '../store'
import { LABS } from '../content/labs'
import { PROJECTS } from '../content/projects'
import { getLesson, exKey, drillKey, quizKey } from '../content/lessonIndex'

interface Msg { role: 'user' | 'assistant'; content: string }

const ENDPOINT_KEY = 'consentlab.coach.endpoint'
const MODEL_KEY = 'consentlab.coach.model'
const FAB_POS_KEY = 'consentlab.coach.fabPos'
const DEFAULT_ENDPOINT = 'http://localhost:1234/v1' // LM Studio

const QUICK_PROMPTS: [string, string][] = [
  ['💡 Hint, not answer', "I'm stuck on this lab. Give me a hint toward the next step WITHOUT giving away the full solution."],
  ['🔍 Explain my failure', 'Explain what my verification checks are testing and how I should think about fixing my code. Do not just hand me the answer.'],
  ['📖 Explain the concept', 'Explain the core concept of the lab I have open, in simpler terms, with one small example.'],
  ['🧐 Review my code', 'Review my current code draft. What is good, what is risky, and what would a senior privacy engineer change? Be specific but do not rewrite it for me.'],
]

function currentContext(
  view: string,
  activeLab: number,
  activeProject: number,
  activeLesson: string | null,
  drafts: Record<string, string>,
  quizStats: Record<string, { correct: number; wrong: number }>,
  drillPass: Record<string, boolean>,
  exercisePass: Record<string, boolean>,
): string {
  let ctx = ''
  if (view === 'lab' && activeLab >= 1 && activeLab <= LABS.length) {
    const lab = LABS[activeLab - 1]
    ctx += `The learner is viewing Lab ${lab.index}: "${lab.title}".\n`
    const draft = drafts[lab.id]
    if (draft) ctx += `\nTheir current code draft:\n\`\`\`javascript\n${draft.slice(0, 4000)}\n\`\`\`\n`
  } else if (view === 'project' && activeProject >= 1 && activeProject <= PROJECTS.length) {
    const proj = PROJECTS[activeProject - 1]
    ctx += `The learner is working on Capstone Project ${proj.index}: "${proj.title}".\n`
    const draft = drafts[proj.id]
    if (draft) ctx += `\nTheir current code draft:\n\`\`\`javascript\n${draft.slice(0, 4000)}\n\`\`\`\n`
  } else if (view === 'lesson' && activeLesson) {
    const lesson = getLesson(activeLesson)
    if (lesson) {
      ctx += `The learner is reading the lesson "${lesson.title}" (track: ${lesson.track}; concepts: ${lesson.concepts.join(', ') || 'general'}).\n`
      // Which interactive pieces of this lesson are still unpassed?
      const pending: string[] = []
      let firstFailingDraft = ''
      lesson.blocks.forEach((b, i) => {
        if (b.kind === 'exercise') {
          const key = exKey(lesson.id, i)
          if (!exercisePass[key]) {
            pending.push(`exercise "${b.title}"`)
            if (!firstFailingDraft) firstFailingDraft = drafts[`ex:${key}`] ?? ''
          }
        } else if (b.kind === 'drill') {
          if (!drillPass[drillKey(lesson.id, i)]) pending.push(`a drill`)
        } else if (b.kind === 'quiz') {
          const st = quizStats[quizKey(lesson.id, i)]
          if ((st?.correct ?? 0) === 0) pending.push(`a quiz`)
        }
      })
      if (pending.length > 0) {
        const shown = pending.slice(0, 8)
        ctx += `Still unpassed in this lesson: ${shown.join(', ')}${pending.length > shown.length ? ` (+${pending.length - shown.length} more)` : ''}.\n`
      } else {
        ctx += `All interactive checks in this lesson are passed — they may be ready for the next lesson or a capstone project.\n`
      }
      if (firstFailingDraft) {
        ctx += `\nThe learner's draft for their first unfinished exercise:\n\`\`\`javascript\n${firstFailingDraft.slice(0, 2500)}\n\`\`\`\n`
      }
    }
  }
  return ctx
}

export default function Coach() {
  const nav = useNav()
  const p = useProgress()
  const [open, setOpen] = useState(false)
  const [endpoint, setEndpoint] = useState(() => localStorage.getItem(ENDPOINT_KEY) ?? DEFAULT_ENDPOINT)
  const [model, setModel] = useState(() => localStorage.getItem(MODEL_KEY) ?? '')
  const [models, setModels] = useState<string[]>([])
  const [modelError, setModelError] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [chat, setChat] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Draggable launcher: position persists in localStorage; double-click resets it.
  const [fabPos, setFabPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(FAB_POS_KEY) ?? 'null')
      if (p && typeof p.x === 'number' && typeof p.y === 'number') return p
    } catch { /* ignore */ }
    return null
  })
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  const justDragged = useRef(false)
  const panelRef = useOverlay<HTMLDivElement>(open, () => setOpen(false))

  useEffect(() => { localStorage.setItem(ENDPOINT_KEY, endpoint) }, [endpoint])
  useEffect(() => { localStorage.setItem(MODEL_KEY, model) }, [model])
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [chat, open])

  async function loadModels() {
    setModelError(null)
    try {
      const res = await fetch(`${endpoint.replace(/\/$/, '')}/models`, { signal: AbortSignal.timeout(4000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const ids: string[] = (data.data ?? []).map((m: { id: string }) => m.id).sort()
      setModels(ids)
      if (ids.length > 0 && !model) setModel(ids[0])
    } catch {
      setModels([])
      setModelError('No local model server found at this endpoint. Start LM Studio (Developer → Start Server) or Ollama (ollama serve), then retry.')
    }
  }

  async function send(text: string) {
    const userMsg: Msg = { role: 'user', content: text }
    setChat((c) => [...c, userMsg])
    setInput('')
    setBusy(true)
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const sys =
        'You are ConsentLab Coach, a senior privacy-engineering mentor. Teaching style: Socratic. ' +
        'Guide the learner with hints, questions and small examples — NEVER dump a full solution unless they explicitly ask for the solution and have already tried twice. ' +
        'Be concise. Use short code snippets when helpful.\n\nContext about what the learner is looking at:\n' +
        // Drafts are read non-reactively here: the Coach must not re-render
        // on every editor keystroke just to snapshot them at send time.
        currentContext(nav.view, nav.activeLab, nav.activeProject, nav.activeLesson, readDrafts(), p.quizStats, p.drillPass, p.exercisePass)
      const res = await fetch(`${endpoint.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: model || 'local-model',
          stream: true,
          messages: [{ role: 'system', content: sys }, ...chat.slice(-11), userMsg].map((m) => ({ role: m.role, content: m.content })),
        }),
      })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      setChat((c) => [...c, { role: 'assistant', content: '' }])
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''
        for (const line of lines) {
          const t = line.trim()
          if (!t.startsWith('data:')) continue
          const payload = t.slice(5).trim()
          if (payload === '[DONE]') continue
          try {
            const j = JSON.parse(payload)
            const delta = j.choices?.[0]?.delta?.content ?? ''
            if (delta) setChat((c) => { const n = [...c]; const last = n.length - 1; n[last] = { role: 'assistant', content: (n[last]?.content ?? '') + delta }; return n })
          } catch { /* keep-alive or partial */ }
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setChat((c) => [...c, { role: 'assistant', content: `⚠️ Could not reach the model at ${endpoint}. Start LM Studio (Developer tab → Start Server, default port 1234) or Ollama, then try again.` }])
      }
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  return (
    <>
      {/* Floating launcher — drag anywhere; position persists; double-click to reset */}
      <button
        aria-expanded={open}
        aria-controls="coach-panel"
        aria-label="AI Coach"
        onClick={() => { if (justDragged.current) return; setOpen((v) => !v) }}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          dragRef.current = { sx: e.clientX, sy: e.clientY, ox: rect.left, oy: rect.top, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = dragRef.current
          if (!d) return
          const dx = e.clientX - d.sx
          const dy = e.clientY - d.sy
          if (!d.moved && Math.abs(dx) + Math.abs(dy) < 6) return
          d.moved = true
          const x = Math.min(Math.max(4, d.ox + dx), window.innerWidth - 96)
          const y = Math.min(Math.max(4, d.oy + dy), window.innerHeight - 48)
          setFabPos({ x, y })
        }}
        onPointerUp={() => {
          const d = dragRef.current
          dragRef.current = null
          if (d?.moved) {
            justDragged.current = true
            setTimeout(() => { justDragged.current = false }, 100)
            setFabPos((p) => { if (p) { try { localStorage.setItem(FAB_POS_KEY, JSON.stringify(p)) } catch { /* quota */ } } return p })
          }
        }}
        onDoubleClick={() => { setFabPos(null); try { localStorage.removeItem(FAB_POS_KEY) } catch { /* ignore */ } }}
        style={fabPos ? { left: fabPos.x, top: fabPos.y, right: 'auto', bottom: 'auto', touchAction: 'none' } : { touchAction: 'none' }}
        className={`fixed z-40 flex select-none items-center gap-1.5 rounded-full border border-violet-500/40 bg-slate-900 px-4 py-2 text-[12px] font-semibold text-violet-300 shadow-lg hover:border-violet-400 hover:text-violet-200 ${fabPos ? 'cursor-grab active:cursor-grabbing' : 'bottom-4 right-4 cursor-pointer'}`}
        title="AI Coach — drag to move me anywhere; double-click to reset. Talks to a local model (LM Studio / Ollama)."
      >
        <Bot className="h-4 w-4" /> Coach
      </button>

      {open && (
        <div
          ref={panelRef}
          id="coach-panel"
          role="dialog"
          aria-modal="true"
          aria-label="AI Coach"
          tabIndex={-1}
          className="fixed inset-y-0 left-0 z-50 flex w-full max-w-[400px] flex-col border-r border-violet-500/30 bg-[#0d1017] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2.5">
            <Sparkles className="h-4 w-4 text-violet-400" />
            <span className="text-[13px] font-bold text-slate-200">AI Coach</span>
            <span className="ml-1 rounded-full border border-slate-700 px-2 py-0.5 text-[11px] text-slate-400">{model || 'no model'}</span>
            <button onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings} aria-label="Server settings" className="ml-auto text-slate-400 hover:text-slate-200" title="Server settings"><Settings2 className="h-4 w-4" /></button>
            <button onClick={() => setOpen(false)} aria-label="Close AI Coach" className="text-slate-400 hover:text-slate-200" title="Close"><X className="h-4 w-4" /></button>
          </div>

          {/* Settings */}
          {showSettings && (
            <div className="space-y-2 border-b border-slate-800 bg-slate-900/60 px-3 py-2.5">
              <label htmlFor="coach-endpoint" className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">OpenAI-compatible endpoint</label>
              <div className="flex gap-2">
                <input id="coach-endpoint" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-base text-slate-200 focus:border-violet-500" placeholder="http://localhost:1234/v1" />
                <button onClick={loadModels} className="rounded-md border border-violet-500/40 px-2.5 py-1 text-[11.5px] font-semibold text-violet-300 hover:bg-violet-500/10">Connect</button>
              </div>
              {models.length > 0 && (
                <>
                  <label htmlFor="coach-model" className="sr-only">Model</label>
                  <select id="coach-model" value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-base text-slate-200">
                  {models.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </>
              )}
              {modelError && <p className="text-[11px] text-amber-400">{modelError}</p>}
              {!modelError && models.length > 0 && <p className="text-[11px] text-emerald-400">✓ Connected — {models.length} model(s) available</p>}
            </div>
          )}

          {/* Chat */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {chat.length === 0 && (
              <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-[12px] leading-relaxed text-slate-400">
                Your personal privacy-engineering tutor. It sees which lab you're on and can read your code draft — but it's wired to <em>coach</em>, not to hand you answers.
                <div className="mt-2 text-[11px] text-slate-400">Works with any local OpenAI-compatible server: LM Studio (port 1234), Ollama (11434), llama.cpp (8080).</div>
              </div>
            )}
            {chat.map((m, i) => (
              <div key={i} className={`whitespace-pre-wrap rounded-lg px-3 py-2 text-[12.5px] leading-relaxed ${m.role === 'user' ? 'ml-8 bg-cyan-600/20 text-slate-100' : 'mr-4 bg-slate-900 text-slate-300'}`}>
                {m.role === 'assistant' && <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-violet-400">Coach</div>}
                {m.content || (busy && i === chat.length - 1 ? '…' : '')}
              </div>
            ))}
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-800 px-3 py-2">
            {QUICK_PROMPTS.map(([label, prompt]) => (
              <button key={label} onClick={() => send(prompt)} disabled={busy} className="rounded-full border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:border-violet-500/50 hover:text-violet-300 disabled:opacity-40">
                {label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            className="flex gap-2 border-t border-slate-800 bg-slate-950 px-3 py-2.5"
            onSubmit={(e) => { e.preventDefault(); if (input.trim() && !busy) send(input.trim()) }}
          >
            <label htmlFor="coach-input" className="sr-only">Ask the Coach</label>
            <input
              id="coach-input"
              data-autofocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={model ? 'Ask the Coach…' : 'Set your server in ⚙ settings first'}
              className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-base text-slate-200 focus:border-violet-500"
            />
            <button type="submit" disabled={busy || !input.trim()} className="rounded-md bg-violet-600 px-3 py-2 min-h-11 text-slate-100 hover:bg-violet-700 disabled:opacity-40">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}