import React, { useMemo } from 'react'
import {
  Brain, ShieldCheck, CheckCircle2, Circle, ChevronRight, Award, Flame,
  CalendarClock, BookOpen, FlaskConical, Hammer, Map, PlayCircle,
} from 'lucide-react'
import { useNav, useProgress } from '../store'
import { STAGES, stageItems, itemByKey, TOTAL_ITEMS, CURRICULUM } from '../content/curriculum'
import {
  FLASHCARDS, QUIZ,
} from '../content/review'
import { lessonFlashcardItems, conceptStatsFromLessons, lessonCompletion, LESSON_BY_ID } from '../content/lessonIndex'
import Certificate from './Certificate'

function ItemIcon({ kind }: { kind: 'lesson' | 'lab' | 'project' }) {
  if (kind === 'lesson') return <BookOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" />
  if (kind === 'lab') return <FlaskConical className="h-3.5 w-3.5 shrink-0 text-cyan-500/80" />
  return <Hammer className="h-3.5 w-3.5 shrink-0 text-purple-400/80" />
}

/** Completion state for any curriculum item, from store stats. */
function itemDone(
  s: { quizStats: Record<string, { correct: number; wrong: number }>; drillPass: Record<string, boolean>; exercisePass: Record<string, boolean>; labsDone: boolean[]; projectsDone: boolean[] },
  key: string,
): boolean {
  const [kind, ref] = key.split(':')
  if (kind === 'lesson') {
    const lesson = LESSON_BY_ID.get(ref)
    return lesson ? lessonCompletion(lesson, s.quizStats, s.drillPass, s.exercisePass).done : false
  }
  if (kind === 'lab') return !!s.labsDone[Number(ref) - 1]
  return !!s.projectsDone[Number(ref) - 1]
}

export default function Home() {
  const s = useNav()
  const p = useProgress()

  // Combined retention deck: curated bank + flashcards from visited lessons.
  const allCards = useMemo(
    () => [...FLASHCARDS, ...lessonFlashcardItems(p.visitedLessons)],
    [p.visitedLessons],
  )
  const flashMastered = useMemo(
    () => allCards.filter((c) => (p.flashLeitner[c.id]?.box ?? -1) >= 4).length,
    [allCards, p.flashLeitner],
  )
  const dueCount = useMemo(
    () => allCards.filter((c) => (p.flashLeitner[c.id]?.due ?? 0) <= Date.now()).length,
    [allCards, p.flashLeitner],
  )

  // Daily loop: weakest quiz topics (lifetime stats, bank + lessons).
  const weakTopics = useMemo(() => {
    const agg: Record<string, { correct: number; wrong: number }> = {}
    const bankAgg: Record<string, { correct: number; wrong: number }> = {}
    for (const q of QUIZ) {
      const st = p.quizStats[q.id]
      if (!st) continue
      const a = (bankAgg[q.topic] ??= { correct: 0, wrong: 0 })
      a.correct += st.correct; a.wrong += st.wrong
    }
    for (const [t, v] of Object.entries(bankAgg)) {
      const a = (agg[t] ??= { correct: 0, wrong: 0 })
      a.correct += v.correct; a.wrong += v.wrong
    }
    for (const [t, v] of Object.entries(conceptStatsFromLessons(p.quizStats))) {
      const a = (agg[t] ??= { correct: 0, wrong: 0 })
      a.correct += v.correct; a.wrong += v.wrong
    }
    return Object.entries(agg)
      .filter(([, v]) => v.wrong > 0 && v.wrong >= v.correct)
      .sort((a, b) => b[1].wrong - a[1].wrong)
      .slice(0, 2)
      .map(([t]) => t)
  }, [p.quizStats])

  const continueItem = itemByKey(s.lastItem)

  // Counts derived from the curriculum spine — never hardcode these.
  const counts = useMemo(() => {
    let lessons = 0, labs = 0, projects = 0
    for (const it of CURRICULUM) {
      if (it.kind === 'lesson') lessons++
      else if (it.kind === 'lab') labs++
      else projects++
    }
    return { lessons, labs, projects }
  }, [])

  return (
    <div className="mx-auto h-full max-w-4xl overflow-y-auto px-4 py-6 lg:px-8">
      {/* Hero */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 p-6">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-cyan-400">
          <ShieldCheck className="h-4 w-4" /> The path to CMP mastery · 2026-compliant
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-100">
          Learn a concept. Apply it in a lab. Build a CMP. Pass the audit.
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-slate-400">
          One ordered path through consent engineering: {counts.lessons} bite-sized lessons teach each concept,
          {counts.labs} hands-on labs make you use it immediately, and {counts.projects} capstone projects prove you can ship
          a production-shaped Consent Management Platform. Every step is verified by real code execution —
          you can't click your way through.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-[12.5px] text-slate-400">
          <span>📚 {counts.lessons} lessons</span>
          <span>🧪 {counts.labs} labs</span>
          <span>🔨 {counts.projects} capstones</span>
          <span>🧠 {flashMastered}/{allCards.length} cards mastered</span>
          <span className="font-mono text-cyan-300">Mastery {p.mastery}%</span>
        </div>
        <div className="mt-2 h-2 max-w-md overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500" style={{ width: `${p.mastery}%` }} />
        </div>
      </div>

      {/* Today's study loop */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-[12.5px]">
        <span className="flex items-center gap-1.5 font-semibold text-orange-300">
          <Flame className="h-4 w-4" /> {p.streak.count > 0 ? `${p.streak.count}-day streak` : 'No streak yet'}
        </span>
        <span className="text-slate-400">·</span>
        <span className="flex items-center gap-1.5 text-slate-300">
          <CalendarClock className="h-4 w-4 text-cyan-400" /> <b>{dueCount}</b>&nbsp;card{dueCount === 1 ? '' : 's'} due
        </span>
        {weakTopics.map((t) => (
          <span key={t} className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">weak: {t}</span>
        ))}
        <button onClick={() => s.setView('review')} className="ml-auto rounded-md bg-cyan-700 px-3 py-1.5 text-[12px] min-h-11 font-bold text-white transition hover:bg-cyan-800">
          Today's review →
        </button>
      </div>

      {/* Continue */}
      {continueItem && (
        <button
          onClick={() => s.openItem(continueItem.key)}
          className="group mt-3 flex w-full items-center gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 text-left transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/10"
        >
          <PlayCircle className="h-6 w-6 shrink-0 text-cyan-400" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-widest text-cyan-500">Continue where you left off</span>
            <span className="block truncate text-[14.5px] font-bold text-slate-100">
              {continueItem.kindLabel}: {continueItem.title}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-cyan-500 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}

      {/* The roadmap */}
      <h2 className="mt-7 flex items-center gap-2 text-[13px] font-bold uppercase tracking-widest text-slate-400">
        <Map className="h-4 w-4 text-cyan-400" /> Your roadmap — {TOTAL_ITEMS} steps, one path
      </h2>
      <p className="mt-1 text-[12.5px] text-slate-400">
        Each stage teaches a concept, then immediately puts it to work in a lab. Nothing is locked — follow the order and it all clicks.
      </p>

      <div className="mt-3 space-y-3">
        {STAGES.map((stage) => {
          const items = stageItems(stage)
          const done = items.filter((it) => itemDone(p, it.key)).length
          const pct = items.length ? Math.round((done / items.length) * 100) : 0
          const stageComplete = done === items.length
          return (
            <div key={stage.id} className={`rounded-xl border p-4 ${stageComplete ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800 bg-slate-900/40'}`}>
              <div className="flex items-start gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${
                  stageComplete ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-cyan-300'
                }`}>
                  {stageComplete ? '✓' : stage.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-bold text-slate-100">{stage.title}</h3>
                    <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-400">{done}/{items.length}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] leading-snug text-slate-400">{stage.blurb}</p>
                  <p className="mt-1 text-[12px] italic leading-snug text-slate-400">
                    <span className="font-semibold not-italic text-emerald-400/90">When you're done: </span>{stage.outcome}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div className={`h-full rounded-full transition-all duration-500 ${stageComplete ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-500 to-emerald-400'}`} style={{ width: `${pct}%` }} />
                  </div>

                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {items.map((it) => {
                      const itemIsDone = itemDone(p, it.key)
                      return (
                        <button
                          key={it.key}
                          onClick={() => s.openItem(it.key)}
                          className={`group flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            itemIsDone ? 'border-emerald-500/25 bg-emerald-500/5 hover:border-emerald-500/50' : 'border-slate-800 bg-slate-950/40 hover:border-cyan-500/40'
                          }`}
                        >
                          {itemIsDone
                            ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            : <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                          <ItemIcon kind={it.kind} />
                          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-300 group-hover:text-slate-100">{it.title}</span>
                          {it.kind !== 'lesson' && (
                            <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                              it.kind === 'lab' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-purple-500/10 text-purple-300'
                            }`}>{it.kindLabel}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Review */}
      <h2 className="mt-7 flex items-center gap-2 text-[13px] font-bold uppercase tracking-widest text-slate-400">
        <Brain className="h-4 w-4 text-cyan-400" /> Retention — spaced repetition across everything you've learned
      </h2>
      <button
        onClick={() => s.setView('review')}
        className="mt-2 flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-left transition-colors hover:border-cyan-500/40"
      >
        <Brain className="h-5 w-5 shrink-0 text-cyan-400" />
        <span className="flex-1">
          <span className="text-[14px] font-bold text-slate-100">Flashcards (Leitner) · Quiz · Drill · Timed exam</span>
          <span className="mt-0.5 block text-[12.5px] text-slate-400">
            Every lesson's flashcards and quizzes feed the same scheduler — {allCards.length} cards and counting as you learn. Misses come back until they stick.
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {/* Certificate */}
      <h2 className="mt-7 flex items-center gap-2 text-[13px] font-bold uppercase tracking-widest text-slate-400">
        <Award className="h-4 w-4 text-cyan-400" /> Completion
      </h2>
      <div className="mt-2">
        <Certificate />
      </div>

      {/* Field Guide */}
      <h2 className="mt-7 flex items-center gap-2 text-[13px] font-bold uppercase tracking-widest text-slate-400">
        <ShieldCheck className="h-4 w-4 text-cyan-400" /> Field Guide — real-world sources
      </h2>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {[
          { label: 'EDPB Guidelines 05/2020 on consent', href: 'https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines_05_2020_consent_en', note: 'The canonical definition of valid consent — dark patterns, symmetry, granularity.' },
          { label: 'CPPA regulations & enforcement (CPRA)', href: 'https://cppa.ca.gov/regulations/', note: 'US state-law ground truth: GPC honoring, opt-out links, sensitive data rules.' },
          { label: 'IAB Global Privacy Platform (GPP)', href: 'https://abtsgroup.com/gpp/', note: 'The multi-regime consent string format — USP, EU TCF section, and beyond.' },
          { label: 'Klaro! — open-source consent manager', href: 'https://github.com/KICL/klaro', note: 'Read production CMP source: blocking, categories, persistence, TCF.' },
        ].map((r) => (
          <a
            key={r.href}
            href={r.href}
            target="_blank"
            rel="noreferrer"
            className="group rounded-lg border border-slate-800 bg-slate-900/60 p-3 transition hover:border-cyan-700/60 hover:bg-slate-900"
          >
            <span className="block text-[13px] font-semibold text-slate-200 group-hover:text-cyan-300">{r.label}</span>
            <span className="mt-0.5 block text-[11.5px] leading-snug text-slate-400">{r.note}</span>
          </a>
        ))}
      </div>

      <p className="mt-6 text-center text-[11px] text-slate-400">
        Progress is stored locally in your browser. No accounts, no tracking — fittingly enough.
      </p>
    </div>
  )
}
