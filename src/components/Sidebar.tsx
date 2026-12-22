import React, { useEffect, useMemo, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'
import {
  GraduationCap, FlaskConical, Hammer, Brain, CheckCircle2, Circle,
  ShieldCheck, RotateCcw, ChevronLeft, BookOpen, ChevronDown, Map,
} from 'lucide-react'
import { useNav, useProgress } from '../store'
import { STAGES, stageItems, itemByKey, TOTAL_ITEMS } from '../content/curriculum'
import { lessonCompletion, LESSON_BY_ID, TOTAL_LESSONS } from '../content/lessonIndex'

type ProgressSlice = Pick<ReturnType<typeof useProgress>, 'quizStats' | 'drillPass' | 'exercisePass' | 'labsDone' | 'projectsDone'>

/** Completion state for any curriculum item. */
function itemDone(s: ProgressSlice, key: string): boolean {
  const [kind, ref] = key.split(':')
  if (kind === 'lesson') {
    const lesson = LESSON_BY_ID.get(ref)
    if (!lesson) return false
    return lessonCompletion(lesson, s.quizStats, s.drillPass, s.exercisePass).done
  }
  if (kind === 'lab') return !!s.labsDone[Number(ref) - 1]
  return !!s.projectsDone[Number(ref) - 1]
}

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useNav()
  const p = useProgress()
  const [confirmReset, setConfirmReset] = useState(false)

  // Below lg the sidebar is a modal drawer over the page; at lg+ it is a
  // static in-flow region, so dialog behaviour must switch off there.
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const onChange = () => setIsNarrow(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const overlayActive = open && isNarrow
  const dialogRef = useOverlay<HTMLElement>(overlayActive, onClose)

  const [openStages, setOpenStages] = useState<Record<string, boolean>>(() => {
    // Open the stage the learner is currently in (or the first stage).
    const cur = s.lastItem ? itemByKey(s.lastItem)?.stageId : undefined
    const init: Record<string, boolean> = {}
    for (const st of STAGES) init[st.id] = st.id === (cur ?? STAGES[0].id)
    return init
  })

  const labsDoneCount = useMemo(() => p.labsDone.filter(Boolean).length, [p.labsDone])
  const projDoneCount = useMemo(() => p.projectsDone.filter(Boolean).length, [p.projectsDone])
  const doneCount = useMemo(
    () => STAGES.reduce((n, st) => n + stageItems(st).filter((it) => itemDone(p, it.key)).length, 0),
    [p],
  )

  return (
    <>
      {/* Mobile backdrop */}
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}

      <aside
        ref={dialogRef}
        role={overlayActive ? 'dialog' : undefined}
        aria-modal={overlayActive || undefined}
        aria-label={overlayActive ? 'Curriculum navigation' : undefined}
        tabIndex={overlayActive ? -1 : undefined}
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800 bg-slate-950 transition-transform lg:static lg:z-auto lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full invisible lg:visible'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-emerald-500">
            <ShieldCheck className="h-5 w-5 text-slate-950" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-bold tracking-tight text-slate-100">ConsentLab</div>
            <div className="text-[11px] text-slate-400">Cookie consent engineering, end to end</div>
          </div>
          <button className="ml-auto text-slate-400 hover:text-slate-300 lg:hidden" onClick={onClose} aria-label="Close menu">
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        {/* Progress */}
        <div className="border-b border-slate-800 px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
            <span className="font-semibold uppercase tracking-wider text-slate-400">Curriculum mastery</span>
            <span className="font-mono text-cyan-300">{p.mastery}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500"
              style={{ width: `${p.mastery}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {doneCount}/{TOTAL_ITEMS} items · {labsDoneCount} labs · {projDoneCount} projects · {TOTAL_LESSONS} lessons
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <button
            onClick={() => { s.setView('home'); onClose() }}
            className={`mb-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors ${
              s.view === 'home' ? 'bg-slate-800 text-cyan-300' : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <Map className="h-4 w-4 shrink-0" /> Roadmap
          </button>

          <div className="mt-3 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            The Path · learn → apply → build
          </div>

          {STAGES.map((stage) => {
            const items = stageItems(stage)
            const doneIn = items.filter((it) => itemDone(p, it.key)).length
            const isOpen = openStages[stage.id] ?? false
            const active = items.some((it) =>
              (it.kind === 'lesson' && s.view === 'lesson' && s.activeLesson === it.ref) ||
              (it.kind === 'lab' && s.view === 'lab' && s.activeLab === Number(it.ref)) ||
              (it.kind === 'project' && s.view === 'project' && s.activeProject === Number(it.ref)),
            )
            return (
              <div key={stage.id}>
                <button
                  aria-expanded={isOpen}
                  aria-controls={`stage-${stage.id}-panel`}
                  onClick={() => setOpenStages((o) => ({ ...o, [stage.id]: !isOpen }))}
                  className={`mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left transition-colors hover:bg-slate-900 ${active ? 'bg-slate-900/70' : ''}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    doneIn === items.length ? 'bg-emerald-500/20 text-emerald-300' : active ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {stage.num}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[12px] font-semibold ${active ? 'text-cyan-300' : 'text-slate-300'}`}>
                      {stage.title.replace(/ — .*$/, '')}
                    </span>
                    <span className="block text-[11px] text-slate-400">{doneIn}/{items.length} done</span>
                  </span>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <div id={`stage-${stage.id}-panel`} className="mb-1 ml-4 border-l border-slate-800/80 pl-2">
                    {items.map((it) => {
                      const done = itemDone(p, it.key)
                      const isActive =
                        (it.kind === 'lesson' && s.view === 'lesson' && s.activeLesson === it.ref) ||
                        (it.kind === 'lab' && s.view === 'lab' && s.activeLab === Number(it.ref)) ||
                        (it.kind === 'project' && s.view === 'project' && s.activeProject === Number(it.ref))
                      const Icon = it.kind === 'lesson' ? BookOpen : it.kind === 'lab' ? FlaskConical : Hammer
                      return (
                        <button
                          key={it.key}
                          onClick={() => { s.openItem(it.key); onClose() }}
                          className={`flex w-full items-center gap-2 rounded-md py-1.5 pl-2 pr-2 text-left transition-colors ${
                            isActive ? 'bg-slate-800' : 'hover:bg-slate-900'
                          }`}
                        >
                          {done
                            ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            : <Circle className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />}
                          <Icon className={`h-3 w-3 shrink-0 ${it.kind === 'lab' ? 'text-cyan-500/70' : it.kind === 'project' ? 'text-purple-400/70' : 'text-slate-400'}`} />
                          <span className={`min-w-0 flex-1 truncate text-[12px] ${isActive ? 'font-semibold text-cyan-300' : 'text-slate-400'}`}>
                            {it.title}
                          </span>
                          {it.kind !== 'lesson' && (
                            <span className="shrink-0 text-[11px] uppercase tracking-wide text-slate-400">{it.kindLabel}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

          <div className="mt-4 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">Retention</div>
          <button
            onClick={() => { s.setView('review'); onClose() }}
            className={`mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-colors ${
              s.view === 'review' ? 'bg-slate-800 text-cyan-300' : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <Brain className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-[13px]">Flashcards &amp; Quizzes</span>
            <span className="text-[11px] text-slate-400">Leitner</span>
          </button>
          <button
            onClick={() => { s.setView('home'); onClose() }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] text-slate-400 transition-colors hover:bg-slate-900 hover:text-slate-300"
          >
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span className="flex-1">Certificate &amp; Field Guide</span>
          </button>
        </nav>

        {/* Reset */}
        <div className="border-t border-slate-800 px-4 py-3">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => { p.resetProgress(); setConfirmReset(false) }}
                className="flex-1 rounded-md bg-red-600/90 px-2 py-1.5 text-[12px] font-semibold text-white hover:bg-red-600"
              >
                Yes, wipe everything
              </button>
              <button onClick={() => setConfirmReset(false)} className="rounded-md px-2 py-1.5 text-[12px] text-slate-400 hover:text-slate-200">
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 text-[11.5px] text-slate-400 hover:text-red-400"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset progress
            </button>
          )}
        </div>
      </aside>
    </>
  )
}
