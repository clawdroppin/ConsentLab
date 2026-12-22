import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Lightbulb, PlayCircle, RotateCcw, Sparkles, CheckCircle2, XCircle,
  ChevronRight, ChevronLeft, Trophy,
} from 'lucide-react'
import type { CheckResult, LabDef, ProjectDef, TaskProps } from '../types'
import CodeEditor from './CodeEditor'
import { useDraft, useNav, useProgress, useSetDraft } from '../store'
import { LABS } from '../content/labs'
import { PROJECTS, _ProjectTaskComponents } from '../content/projects'
import { prevKey, nextKey, itemByKey } from '../content/curriculum'

interface Props {
  kind: 'lab' | 'project'
  def: LabDef | ProjectDef
}

export default function LessonPane({ kind, def }: Props) {
  const nav = useNav()
  const p = useProgress()
  const setDraft = useSetDraft()
  const id = def.id
  const done = kind === 'lab' ? p.labsDone[def.index - 1] : p.projectsDone[def.index - 1]
  // Only this lab/project's draft re-renders this pane; typing in another
  // editor (or in a lesson exercise) leaves it alone.
  const draft = useDraft(id) ?? def.starter
  const myKey = `${kind}:${def.index}`
  const prevItem = itemByKey(prevKey(myKey))
  const nextItem = itemByKey(nextKey(myKey))

  const [hintTier, setHintTier] = useState(0)
  const [results, setResults] = useState<CheckResult[] | null>(null)
  const [justCompleted, setJustCompleted] = useState(false)

  // Progressive hints: a string[] of tiers (nudge → direction → near-solution).
  const hintTiers = useMemo(
    () => (Array.isArray(def.hint) ? def.hint : [def.hint]).filter((h) => !!h && !!h.trim()),
    [def],
  )

  // Reset verification panel when switching labs/projects
  const [lastId, setLastId] = useState(id)
  if (lastId !== id) {
    setLastId(id)
    setResults(null)
    setHintTier(0)
    setJustCompleted(false)
  }

  const liveChecks = useMemo(() => {
    try { return def.verify(draft) } catch { return [] as CheckResult[] }
  }, [def, draft])
  const livePassed = liveChecks.length > 0 && liveChecks.every((c) => c.ok)

  const runVerify = () => {
    let r: CheckResult[]
    try {
      r = def.verify(draft)
    } catch (e) {
      // A throwing verifier (broken learner code, bad lab data) must surface
      // as a failing check, not an uncaught exception / dead button.
      // Mirrors the liveChecks guard above; never marks the item complete.
      setResults([
        { ok: false, label: `Verification crashed: ${e instanceof Error ? e.message : String(e)}` },
      ])
      return
    }
    setResults(r)
    const allOk = r.length > 0 && r.every((c) => c.ok)
    if (allOk) {
      if (kind === 'lab') p.completeLab(def.index)
      else p.completeProject(def.index)
      setJustCompleted(true)
    }
  }

  // Ctrl+Enter anywhere in an editor triggers verification.
  const runVerifyRef = useRef(runVerify)
  runVerifyRef.current = runVerify
  useEffect(() => {
    const handler = () => runVerifyRef.current()
    window.addEventListener('consentlab-verify', handler)
    return () => window.removeEventListener('consentlab-verify', handler)
  }, [])

  const TaskComponent: React.ComponentType<TaskProps> | null =
    kind === 'lab'
      ? (def as LabDef).Task
      : (_ProjectTaskComponents[def.id] as React.ComponentType<TaskProps>) ?? null

  const total = kind === 'lab' ? LABS.length : PROJECTS.length

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-3xl flex-col overflow-y-auto px-4 py-5 lg:px-6">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
          {kind === 'lab' ? `Lab ${def.index} / ${total}` : `Project ${def.index} / ${total}`}
        </span>
        <span className="text-[11.5px] text-slate-400">⏱ {def.estTime}</span>
        {done && (
          <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          {prevItem && (
            <button
              onClick={() => nav.openItem(prevItem.key)}
              className="flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-400 hover:text-cyan-300"
              title={prevItem.title}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> {prevItem.kindLabel === 'Lesson' ? 'Prev lesson' : `Prev ${prevItem.kindLabel}`}
            </button>
          )}
          {nextItem && (
            <button
              onClick={() => nav.openItem(nextItem.key)}
              className="flex max-w-[45vw] items-center gap-1 rounded-md bg-slate-800 px-3 py-1.5 text-[12px] font-semibold text-slate-200 hover:bg-slate-700 sm:max-w-[320px]"
              title={nextItem.title}
            >
              <span className="min-w-0 truncate">
                Next: {nextItem.kindLabel === 'Lesson' ? nextItem.title : `${nextItem.kindLabel} — ${nextItem.title}`}
              </span> <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
        </span>
      </div>

      <h1 className="text-xl font-extrabold tracking-tight text-slate-100">{def.title}</h1>
      {'tagline' in def && <p className="mt-0.5 text-[13px] italic text-slate-400">{(def as LabDef).tagline}</p>}

      {/* Concept / brief */}
      <section className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        {'concept' in def ? (def as LabDef).concept : (def as ProjectDef).brief}
        {'milestones' in def && (
          <div className="mt-3">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">Pass criteria</div>
            <ul className="space-y-0.5">
              {(def as ProjectDef).milestones.map((m, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[12.5px] text-slate-400">
                  <span className="text-slate-400">▸</span> {m}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Interactive task */}
      <section className="mt-4">
        <div className="mb-2 flex items-center gap-2">
          <PlayCircle className="h-4 w-4 text-cyan-400" />
          <h2 className="text-[13px] font-bold uppercase tracking-wider text-slate-300">Interactive task</h2>
        </div>
        {TaskComponent ? <TaskComponent draft={draft} setDraft={(v) => setDraft(id, v)} /> : (
          <CodeEditor value={draft} onChange={(v) => setDraft(id, v)} height={300} />
        )}
      </section>

      {/* Actions */}
      <section className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={runVerify}
          className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-[13px] font-bold transition-colors ${
            livePassed ? 'bg-emerald-700 text-white hover:bg-emerald-800 min-h-11' : 'bg-cyan-700 text-white hover:bg-cyan-800 min-h-11'
          }`}
        >
          <PlayCircle className="h-4 w-4" /> Verify Solution
        </button>
        <button
          aria-pressed={hintTier > 0}
          onClick={() => setHintTier((t) => (t === 0 ? 1 : 0))}
          className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-[13px] font-semibold text-amber-300 hover:border-amber-500/50"
        >
          <Lightbulb className="h-4 w-4" /> {hintTier > 0 ? 'Hide Hint' : 'Show Hint'}
        </button>
        <button
          onClick={() => { setDraft(id, def.starter); setResults(null) }}
          className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-[13px] font-semibold text-slate-300 hover:border-slate-500"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        {done && (
          <button
            onClick={() => { setDraft(id, def.solution); setResults(null) }}
            className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-[13px] font-semibold text-slate-400 hover:border-cyan-500/50 hover:text-cyan-300"
          >
            <Sparkles className="h-4 w-4" /> Load reference solution
          </button>
        )}
        <span className="ml-auto text-[11.5px] text-slate-400">
          live checks: <span className={livePassed ? 'text-emerald-400' : 'text-slate-400'}>
            {liveChecks.filter((c) => c.ok).length}/{liveChecks.length} passing
          </span>
        </span>
      </section>

      {/* Progressive hints — reveal one tier at a time, never dump the answer first */}
      {hintTier > 0 && (
        <div className="mt-3 space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          {hintTiers.slice(0, hintTier).map((h, i) => (
            <div key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-amber-200/90">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <span className="mr-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  {i === 0 ? 'nudge' : i === 1 ? 'direction' : 'near solution'}
                </span>
                {h}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-1">
            {hintTier < hintTiers.length && (
              <button
                onClick={() => setHintTier((t) => t + 1)}
                className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[12px] font-semibold text-amber-300 hover:bg-amber-500/20"
              >
                {hintTier === 1 && hintTiers.length > 2 ? 'Still stuck? Show a stronger hint' : hintTier >= 1 ? 'Show the closest hint' : 'Show a hint'}
              </button>
            )}
            <button
              onClick={() => setHintTier(0)}
              className="rounded-md border border-slate-700 px-2.5 py-1 text-[12px] font-semibold text-slate-400 hover:border-slate-500"
            >
              Hide hints
            </button>
          </div>
        </div>
      )}

      {/* Verification results */}
      {results && (
        <div role="status" aria-live="polite" className={`mt-3 rounded-lg border p-3 ${results.every((c) => c.ok) ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
          <div className="mb-1.5 flex items-center gap-2 text-[13px] font-bold">
            {results.every((c) => c.ok)
              ? <><Trophy className="h-4 w-4 text-emerald-400" /><span className="text-emerald-300">All checks passed — nicely done.</span></>
              : <><XCircle className="h-4 w-4 text-red-400" /><span className="text-red-300">{results.filter((c) => !c.ok).length} check(s) failing — keep going.</span></>}
          </div>
          {results.map((c, i) => (
            <div key={i} className={`flex items-start gap-1.5 py-0.5 text-[12.5px] ${c.ok ? 'text-emerald-300/90' : 'text-red-300'}`}>
              <span className="shrink-0">{c.ok ? '✓' : '✗'}</span>
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Completion celebration */}
      {justCompleted && (
        <div role="status" aria-live="polite" className="mt-3 rounded-lg border border-emerald-500/50 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 p-4 text-center">
          <div className="text-[15px] font-bold text-emerald-300">✓ Verified — {def.title} complete</div>
          <div className="mt-1 text-[12.5px] text-slate-400">
            {nextItem
              ? 'Your logic passed every automated check. Continue when ready.'
              : kind === 'lab'
                ? 'That was the final lab — head to the Capstone Projects to prove it all sticks.'
                : 'Every capstone passed. You now ship consent the way regulators expect.'}
          </div>
          {nextItem && (
            <button
              onClick={() => nav.openItem(nextItem.key)}
              className="mt-3 inline-flex max-w-full items-center gap-1 rounded-md bg-emerald-700 min-h-11 px-4 py-1.5 text-[13px] font-bold text-white hover:bg-emerald-800"
            >
              <span className="min-w-0 truncate">{nextItem.kind === 'lesson' ? 'Continue to lesson' : `Continue to ${nextItem.kindLabel}`} — {nextItem.title}</span> <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      )}

      <div className="h-6" />
    </div>
  )
}