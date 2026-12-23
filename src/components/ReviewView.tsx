import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Check, X, Brain, ListChecks, Flame, CalendarClock, PenLine, Timer } from 'lucide-react'
import { useProgress } from '../store'
import { FLASHCARDS, QUIZ } from '../content/review'
import { conceptStatsFromLessons, lessonFlashcardItems, lessonQuizItems } from '../content/lessonIndex'

type Mode = 'cards' | 'quiz' | 'drill' | 'exam'

const DAY = 86400000

/** A flashcard from either source: the curated bank or a visited lesson. */
interface DeckCard { id: string; front: string; back: string; topic: string; source?: string }

/**
 * The full Leitner deck: curated bank + every flashcard authored inside the
 * lessons the learner has opened. Grading inside a lesson and grading here
 * drive the SAME card state (keys match), so retention is one loop, not two.
 */
function useDeckCards(visitedLessons: string[]): DeckCard[] {
  return [
    ...FLASHCARDS.map((c) => ({ id: c.id, front: c.front, back: c.back, topic: c.topic })),
    ...lessonFlashcardItems(visitedLessons).map((c) => ({
      id: c.id, front: c.front, back: c.back, topic: c.topic, source: c.lessonTitle,
    })),
  ]
}

function dueLabel(due: number): string {
  if (due <= Date.now()) return 'due now'
  const days = Math.ceil((due - Date.now()) / DAY)
  if (days <= 1) return 'due tomorrow'
  if (days < 7) return `due in ${days} days`
  if (days < 30) return `due in ~${Math.round(days / 7)} wk`
  return `due in ~${Math.round(days / 30)} mo`
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function ReviewView() {
  const s = useProgress()
  const [mode, setMode] = useState<Mode>('cards')
  const [topic, setTopic] = useState<string>('All')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const drillTopic = (t: string) => { setTopic(t); setMode('drill') }

  const modes: { id: Mode; label: string; icon: React.ReactNode }[] = [
    { id: 'cards', label: 'Flashcards', icon: <Brain className="mr-1 inline h-3.5 w-3.5" /> },
    { id: 'quiz', label: 'Quiz', icon: <ListChecks className="mr-1 inline h-3.5 w-3.5" /> },
    { id: 'drill', label: 'Drill', icon: <PenLine className="mr-1 inline h-3.5 w-3.5" /> },
    { id: 'exam', label: 'Exam', icon: <Timer className="mr-1 inline h-3.5 w-3.5" /> },
  ]
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const current = modes.findIndex((m) => m.id === mode)
    if (current < 0) return
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (current + 1) % modes.length
    else if (e.key === 'ArrowLeft') next = (current - 1 + modes.length) % modes.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = modes.length - 1
    if (next === null) return
    e.preventDefault()
    setMode(modes[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="mx-auto h-full max-w-3xl overflow-y-auto px-4 py-5 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">Retention</span>
        {s.streak.count > 0 && (
          <span className="flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-300">
            <Flame className="h-3.5 w-3.5" /> {s.streak.count}-day streak
          </span>
        )}
        <div role="tablist" aria-label="Review modes" onKeyDown={onTabKeyDown} className="ml-auto flex flex-wrap rounded-md border border-slate-700 text-[12px] font-semibold">
          {modes.map((m, mi) => (
            <button
              key={m.id}
              ref={(el) => { tabRefs.current[mi] = el }}
              role="tab"
              id={`review-tab-${m.id}`}
              aria-selected={mode === m.id}
              aria-controls={`review-panel-${m.id}`}
              tabIndex={mode === m.id ? 0 : -1}
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 ${mode === m.id ? 'bg-cyan-700 min-h-11 text-white' : 'bg-slate-900 text-slate-400'}`}
            >
              {m.icon} {m.label}
            </button>
          ))}
        </div>
      </div>
      {mode === 'cards' && (
        <div role="tabpanel" id="review-panel-cards" aria-labelledby="review-tab-cards" tabIndex={0}>
          <Flashcards topic={topic} setTopic={setTopic} />
        </div>
      )}
      {mode === 'quiz' && (
        <div role="tabpanel" id="review-panel-quiz" aria-labelledby="review-tab-quiz" tabIndex={0}>
          <QuizRunner onDrillTopic={drillTopic} />
        </div>
      )}
      {mode === 'drill' && (
        <div role="tabpanel" id="review-panel-drill" aria-labelledby="review-tab-drill" tabIndex={0}>
          <DrillRunner topic={topic} setTopic={setTopic} />
        </div>
      )}
      {mode === 'exam' && (
        <div role="tabpanel" id="review-panel-exam" aria-labelledby="review-tab-exam" tabIndex={0}>
          <ExamRunner onDrillTopic={drillTopic} />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Leitner flashcards — real due-date scheduling                        */
/* ------------------------------------------------------------------ */

function Flashcards({ topic, setTopic }: { topic: string; setTopic: (t: string) => void }) {
  const s = useProgress()
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [session, setSession] = useState<string[] | null>(null) // active due-session card ids
  const [sessionDone, setSessionDone] = useState(0)
  // Missed cards re-enter this visit: appended once to the active deck
  // (due session or topic deck) instead of only resurfacing days later.
  const [extraIds, setExtraIds] = useState<string[]>([])
  const requeuedRef = useRef<Set<string>>(new Set())

  const allCards = useDeckCards(s.visitedLessons)
  const topics = useMemo(() => ['All', ...Array.from(new Set(allCards.map((c) => c.topic)))], [allCards])
  const now = Date.now()

  const dueCount = useMemo(
    () => allCards.filter((c) => (s.flashLeitner[c.id]?.due ?? 0) <= now).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.flashLeitner, allCards],
  )

  const deck = useMemo(() => {
    if (session) return session.map((id) => allCards.find((c) => c.id === id)!).filter(Boolean)
    const base = topic === 'All' ? allCards : allCards.filter((c) => c.topic === topic)
    const extras = extraIds.map((id) => allCards.find((c) => c.id === id)).filter((c): c is DeckCard => !!c)
    return [...base, ...extras]
  }, [session, topic, allCards, extraIds])

  const card = deck.length ? deck[idx % deck.length] : null
  const state = card ? s.flashLeitner[card.id] : undefined

  const startSession = () => {
    const due = shuffle(allCards.filter((c) => (s.flashLeitner[c.id]?.due ?? 0) <= now)).slice(0, 20)
    requeuedRef.current = new Set()
    setExtraIds([])
    setSession(due.map((c) => c.id))
    setIdx(0)
    setFlipped(false)
    setSessionDone(0)
  }

  const endSession = () => { requeuedRef.current = new Set(); setExtraIds([]); setSession(null); setIdx(0); setFlipped(false) }

  const grade = (known: boolean) => {
    if (!card) return
    s.gradeFlash(card.id, known)
    if (!known && !requeuedRef.current.has(card.id)) {
      requeuedRef.current.add(card.id)
      if (session) setSession((prev) => (prev ? [...prev, card.id] : prev))
      else setExtraIds((prev) => [...prev, card.id])
    }
    setFlipped(false)
    if (session) setSessionDone((v) => v + 1)
    setIdx((i) => (i + 1) % deck.length)
  }

  const boxDist = [0, 1, 2, 3, 4, 5].map((b) =>
    allCards.filter((c) => (s.flashLeitner[c.id]?.box ?? -1) === b).length,
  )
  const unseen = allCards.filter((c) => !s.flashLeitner[c.id]).length

  return (
    <div>
      {/* Session control strip */}
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        {session ? (
          <>
            <CalendarClock className="h-4 w-4 text-cyan-400" />
            <span className="text-[12.5px] font-semibold text-slate-200">
              Due session — {sessionDone}/{session.length} graded
            </span>
            <div className="ml-2 h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${session.length ? (sessionDone / session.length) * 100 : 0}%` }} />
            </div>
            <button onClick={endSession} className="ml-auto flex items-center gap-1 text-[12px] text-slate-400 hover:text-slate-200">
              <RotateCcw className="h-3.5 w-3.5" /> end session
            </button>
          </>
        ) : (
          <>
            <CalendarClock className="h-4 w-4 text-cyan-400" />
            <span className="text-[12.5px] text-slate-400">
              <b className="text-slate-200">{dueCount}</b> card{dueCount === 1 ? '' : 's'} due now · {unseen} never seen
            </span>
            <button
              onClick={startSession}
              disabled={dueCount === 0}
              className="ml-auto rounded-md bg-cyan-700 min-h-11 px-3 py-1.5 text-[12.5px] font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
            >
              Review {Math.min(dueCount, 20)} due card{dueCount === 1 ? '' : 's'}
            </button>
          </>
        )}
      </div>

      {/* Topic filter + Leitner distribution */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {topics.map((t) => (
          <button
            key={t}
            aria-pressed={topic === t}
            onClick={() => { setTopic(t); setIdx(0); setFlipped(false); setExtraIds([]); requeuedRef.current = new Set() }}
            className={`rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
              topic === t ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300' : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-slate-400" title="Cards at each Leitner box (0 = missed, 5 = 35-day interval)">
          Boxes 0–5: {boxDist.join(' / ')}
        </span>
      </div>

      {/* Card */}
      {card ? (
        <button
          aria-expanded={flipped}
          aria-label={flipped ? 'Flashcard, answer shown' : 'Flashcard, reveal answer'}
          onClick={() => setFlipped((f) => !f)}
          className="block w-full rounded-2xl border border-slate-700 bg-slate-900/60 p-6 text-left transition-colors hover:border-slate-600"
          style={{ minHeight: 180 }}
        >
          <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-400">
            <span className="rounded-full bg-slate-800 px-2 py-0.5 font-semibold text-slate-400">{card.topic}</span>
            {card.source && (
              <span className="rounded-full border border-slate-800 px-2 py-0.5 text-slate-400" title={`From lesson: ${card.source}`}>📖 lesson</span>
            )}
            <span>{state ? `Box ${state.box}/5 · ${dueLabel(state.due)}` : 'New card'}</span>
            <span className="ml-auto font-mono">{(idx % deck.length) + 1}/{deck.length}</span>
          </div>
          <div className="text-[15px] font-semibold text-slate-100">{card.front}</div>
          {flipped && (
            <div className="mt-3 border-t border-slate-800 pt-3 text-[13.5px] leading-relaxed text-emerald-200/90">
              {card.back}
            </div>
          )}
          <div className="mt-3 text-[11px] text-slate-400">{flipped ? 'Click to hide answer' : 'Click card to reveal answer'}</div>
        </button>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-[13px] text-slate-400">
          No cards in this topic.
        </div>
      )}

      {/* Grading */}
      {card && (
        <div className="mt-3 flex items-center gap-2">
          <button onClick={() => grade(false)} className="flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-[13px] font-semibold text-red-300 hover:bg-red-500/20">
            <X className="h-4 w-4" /> Missed (box → 0, due again now)
          </button>
          <button onClick={() => grade(true)} className="flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-[13px] font-semibold text-emerald-300 hover:bg-emerald-500/20">
            <Check className="h-4 w-4" /> Knew it (next interval: {['1 day', '3 days', '1 week', '16 days', '35 days', 'mastered'][Math.min(5, (state?.box ?? -1) + 1)]})
          </button>
          <button onClick={() => { setIdx(0); setFlipped(false) }} className="ml-auto flex items-center gap-1 text-[12px] text-slate-400 hover:text-slate-300">
            <RotateCcw className="h-3.5 w-3.5" /> restart deck
          </button>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
        Cards you know come back after 1, 3, 7, 16, then 35 days. Cards you miss come back immediately. A few minutes a day beats hours the night before.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shared helpers for drill + exam                                      */
/* ------------------------------------------------------------------ */

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim()
}

/** Fuzzy match: exact, containment for short answers, or ≥60% token overlap for long ones. */
function drillMatch(input: string, expected: string): boolean {
  const a = normalize(input)
  const b = normalize(expected)
  if (!a) return false
  if (a === b) return true
  if (b.length <= 64 && b.includes(a)) return true
  const ta = new Set(a.split(' ').filter((t) => t.length > 2))
  if (ta.size === 0) return false
  const tb = new Set(b.split(' '))
  let hit = 0
  ta.forEach((t) => { if (tb.has(t)) hit++ })
  return hit / ta.size >= 0.6
}

/* ------------------------------------------------------------------ */
/* Drill — type-the-answer recall (production recall friction)           */
/* ------------------------------------------------------------------ */

type DrillItem = { id: string; topic: string; prompt: string; answer: string; why?: string; kind: 'quiz' | 'card' }

function DrillRunner({ topic, setTopic }: { topic: string; setTopic: (t: string) => void }) {
  const s = useProgress()
  const inputId = useId()
  const [deck, setDeck] = useState<DrillItem[]>(() => buildDrillDeck('All', s.visitedLessons))
  const [idx, setIdx] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [deckKey, setDeckKey] = useState(0)
  const [totalUnique, setTotalUnique] = useState(deck.length)
  // First-try scoring + one in-deck requeue per miss, so a typed miss
  // comes back in this session instead of only via the next Leitner pass.
  const seenRef = useRef<Set<string>>(new Set())
  const requeuedRef = useRef<Set<string>>(new Set())

  const topics = useMemo(
    () => ['All', ...Array.from(new Set([
      ...FLASHCARDS.map((c) => c.topic),
      ...QUIZ.map((q) => q.topic),
      ...lessonFlashcardItems(s.visitedLessons).map((c) => c.topic),
      ...lessonQuizItems(s.visitedLessons).map((q) => q.topic),
    ]))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.visitedLessons],
  )
  const item = deck.length ? deck[idx % deck.length] : null

  const rebuild = (t: string) => { const d = buildDrillDeck(t, s.visitedLessons); seenRef.current = new Set(); requeuedRef.current = new Set(); setTopic(t); setDeck(d); setTotalUnique(d.length); setIdx(0); setInput(''); setResult(null); setScore(0); setFinished(false); setDeckKey((k) => k + 1) }

  if (deck.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-[13px] text-slate-400">
        No drill items for “{topic}” yet — this topic comes from lesson quizzes. Answer a few more lessons and it will populate here.
        <div><button onClick={() => rebuild('All')} className="mt-3 rounded-md bg-cyan-700 min-h-11 px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-cyan-800">Drill all topics</button></div>
      </div>
    )
  }

  const submit = () => {
    if (!item || result !== null) return
    const ok = drillMatch(input, item.answer)
    setResult(ok)
    if (ok) {
      if (!seenRef.current.has(item.id)) { seenRef.current.add(item.id); setScore((v) => v + 1) }
    } else if (!requeuedRef.current.has(item.id)) {
      requeuedRef.current.add(item.id)
      setDeck((prev) => [...prev, item])
    }
    if (item.kind === 'quiz') s.recordQuizAnswer(item.id, ok)
    else s.gradeFlash(item.id, ok)
  }

  const next = () => {
    if (idx + 1 >= deck.length) { setFinished(true); return }
    setIdx((i) => i + 1)
    setInput('')
    setResult(null)
  }

  if (finished) {
    const pct = totalUnique ? Math.round((score / totalUnique) * 100) : 0
    return (
      <div role="status" aria-live="polite" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <div className="text-3xl">{pct >= 80 ? '🏆' : pct >= 50 ? '📈' : '📚'}</div>
        <div className="mt-2 text-xl font-extrabold text-slate-100">{score}/{totalUnique} recalled first-try from memory ({pct}%)</div>
        <p className="mt-1 text-[13px] text-slate-400">Typed recall beats recognition — misses were requeued in this session and are back in your Leitner queue.</p>
        <button onClick={() => rebuild(topic)} className="mt-4 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">Drill again</button>
      </div>
    )
  }

  return (
    <div key={deckKey}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {topics.map((t) => (
          <button key={t} aria-pressed={topic === t} onClick={() => rebuild(t)} className={`rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${topic === t ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300' : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'}`}>
            {t}
          </button>
        ))}
        <span className="ml-auto font-mono text-[11px] text-slate-400">{(idx % deck.length) + 1}/{deck.length} · score {score}</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${(deck.length ? ((idx % deck.length) / deck.length) * 100 : 0) }%` }} />
      </div>
      {item && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-400">
            <span className="rounded-full bg-slate-800 px-2 py-0.5 font-semibold text-slate-400">{item.topic}</span>
            <span>{item.kind === 'quiz' ? 'multiple-choice, recalled from memory' : 'flashcard — type the answer'}</span>
          </div>
          <div className="text-[15px] font-semibold text-slate-100">{item.prompt}</div>
          <label htmlFor={inputId} className="sr-only">Type your answer</label>
          <input
            id={inputId}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { result === null ? submit() : next() } }}
            placeholder="Type your answer…"
            disabled={result !== null}
            autoFocus
            className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-base text-slate-100 focus:border-cyan-500 disabled:opacity-60"
          />
          {result !== null && (
            <div role="status" aria-live="polite" className={`mt-3 rounded-lg border p-3 text-[12.5px] leading-relaxed ${result ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200' : 'border-red-500/50 bg-red-500/10 text-red-200'}`}>
              <span className="font-bold">{result ? 'Correct. ' : 'Missed. '}</span>
              {!result && <span className="text-slate-200">Expected: <b className="text-emerald-300">{item.answer}</b></span>}
              {item.why && <div className="mt-1 text-slate-300">{item.why}</div>}
            </div>
          )}
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        {result === null ? (
          <button onClick={submit} disabled={!input.trim()} className="rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400">Check (Enter)</button>
        ) : (
          <button onClick={next} className="flex items-center gap-1 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">{idx + 1 >= deck.length ? 'See results' : 'Next'} <ChevronRight className="h-4 w-4" /></button>
        )}
        <button onClick={() => rebuild(topic)} className="ml-auto flex items-center gap-1 text-[12px] text-slate-400 hover:text-slate-300"><RotateCcw className="h-3.5 w-3.5" /> reshuffle</button>
      </div>
    </div>
  )
}

/**
 * Drill deck: curated bank + every quiz question and flashcard from the
 * lessons the learner has opened. Typed recall is the strongest encoding —
 * misses flow straight back into the Leitner queue via gradeFlash/recordQuizAnswer.
 */
function buildDrillDeck(topic: string, visitedLessons: string[]): DrillItem[] {
  const match = <T extends { topic: string }>(arr: T[]) => arr.filter((x) => topic === 'All' || x.topic === topic)
  const qs: DrillItem[] = match(QUIZ).map((q) => ({ id: q.id, topic: q.topic, prompt: q.q, answer: q.options[q.answer], why: q.why, kind: 'quiz' as const }))
  const fs: DrillItem[] = match(FLASHCARDS).map((c) => ({ id: c.id, topic: c.topic, prompt: c.front, answer: c.back, kind: 'card' as const }))
  const lq: DrillItem[] = match(lessonQuizItems(visitedLessons)).map((q) => ({ id: q.id, topic: q.topic, prompt: q.q, answer: q.options[q.answer], why: q.why, kind: 'quiz' as const }))
  const lf: DrillItem[] = match(lessonFlashcardItems(visitedLessons)).map((c) => ({ id: c.id, topic: c.topic, prompt: c.front, answer: c.back, kind: 'card' as const }))
  return shuffle([...qs, ...fs, ...lq, ...lf])
}

/* ------------------------------------------------------------------ */
/* Timed practice exam — 20 random questions, no feedback until the end  */
/* ------------------------------------------------------------------ */

const EXAM_LEN = 20
const EXAM_SECONDS = 12 * 60

/** Exam question shape — the quiz bank shape plus an optional source label. */
interface ExamQ { id: string; topic: string; q: string; options: string[]; answer: number; why: string; source?: string }

function buildExamPool(): ExamQ[] {
  return [
    ...QUIZ.map((q) => ({ id: q.id, topic: q.topic, q: q.q, options: q.options, answer: q.answer, why: q.why })),
    ...lessonQuizItems().map((q) => ({
      id: q.id, topic: q.topic, q: q.q, options: q.options, answer: q.answer,
      why: q.why ?? `Review the "${q.lessonTitle}" lesson for the full explanation.`,
      source: q.lessonTitle,
    })),
  ]
}

function ExamRunner({ onDrillTopic }: { onDrillTopic: (t: string) => void }) {
  const s = useProgress()
  const [phase, setPhase] = useState<'setup' | 'running' | 'done'>('setup')
  const [qs, setQs] = useState<ExamQ[]>([])
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [idx, setIdx] = useState(0)
  const [deadline, setDeadline] = useState(0)
  const [now, setNow] = useState(Date.now())
  // Announce only at coarse thresholds (5 min / 1 min / 30 s / 10 s left)
  // and on start — the visible clock ticks every 500 ms, which would
  // otherwise flood a polite live region.
  const [timerAnnouncement, setTimerAnnouncement] = useState('')
  const [poolEmpty, setPoolEmpty] = useState(false)
  const announcedThresholds = useRef<Set<number>>(new Set())

  useEffect(() => {
    if (phase !== 'running') return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [phase])

  useEffect(() => {
    if (phase === 'running' && now >= deadline) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, phase])

  const start = (only?: ExamQ[]) => {
    const pool = only ?? buildExamPool()
    if (pool.length === 0) {
      // Stay on setup: entering 'running' with qs=[] would crash on qs[idx].
      setPoolEmpty(true)
      return
    }
    setPoolEmpty(false)
    // Weak-topic weighting: lead with topics the learner has missed at
    // least as often as they have hit them, then fill from the rest.
    const isWeak = (q: ExamQ) => {
      const st = s.quizStats[q.id]
      return !!st && st.wrong > 0 && st.wrong >= st.correct
    }
    const weak = shuffle(pool.filter(isWeak))
    const rest = shuffle(pool.filter((q) => !isWeak(q)))
    const picked = [...weak.slice(0, Math.ceil(EXAM_LEN / 2)), ...rest].slice(0, Math.min(EXAM_LEN, pool.length))
    setQs(picked)
    setAnswers(new Array(picked.length).fill(null))
    setIdx(0)
    setDeadline(Date.now() + EXAM_SECONDS * 1000)
    setNow(Date.now())
    announcedThresholds.current = new Set()
    setTimerAnnouncement(`Exam started — ${EXAM_SECONDS / 60} minutes`)
    setPhase('running')
  }

  const pick = (i: number) => {
    if (phase !== 'running') return
    setAnswers((a) => { const n = a.slice(); n[idx] = i; return n })
  }

  const finish = () => {
    if (phase === 'done') return
    qs.forEach((q, i) => { if (answers[i] !== null) s.recordQuizAnswer(q.id, answers[i] === q.answer) })
    setPhase('done')
  }

  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000))
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')

  useEffect(() => {
    if (phase !== 'running') return
    for (const threshold of [300, 60, 30, 10]) {
      if (remaining <= threshold && !announcedThresholds.current.has(threshold)) {
        announcedThresholds.current.add(threshold)
        setTimerAnnouncement(
          threshold >= 60
            ? `${threshold / 60} minute${threshold === 60 ? '' : 's'} remaining`
            : `${threshold} seconds remaining`,
        )
        break
      }
    }
  }, [phase, remaining])

  if (phase === 'setup') {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <Timer className="mx-auto h-8 w-8 text-cyan-400" />
        <div className="mt-2 text-xl font-extrabold text-slate-100">Practice exam</div>
        <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-slate-400">
          {EXAM_LEN} random questions from the curated bank <b>and every lesson quiz</b> · {EXAM_SECONDS / 60} minutes · no feedback until you submit.
          Simulates audit pressure: recall under time, then review every miss.
        </p>
        <button onClick={() => start()} disabled={poolEmpty} className="mt-4 rounded-md bg-cyan-700 min-h-11 px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400">Start exam</button>
        {poolEmpty && (
          <p role="status" aria-live="polite" className="mt-3 text-[13px] font-semibold text-amber-300">
            No exam questions are available yet — finish a lesson or two so its quiz joins the pool, then come back.
          </p>
        )}
        <p className="mt-3 text-[11px] text-slate-400">Scores feed your weak-topic tracking, same as the quiz.</p>
      </div>
    )
  }

  if (phase === 'done') {
    const correct = qs.filter((q, i) => answers[i] === q.answer).length
    const pct = qs.length ? Math.round((correct / qs.length) * 100) : 0
    const missed = qs.filter((q) => {
      const i = qs.indexOf(q)
      return answers[i] !== q.answer
    })
    const weakTopics = Array.from(new Set(missed.map((q) => q.topic))).slice(0, 3)
    return (
      <div>
        <div role="status" aria-live="polite" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
          <div className="text-3xl">{pct >= 80 ? '🏆' : pct >= 50 ? '📈' : '📚'}</div>
          <div className="mt-2 text-xl font-extrabold text-slate-100">{correct}/{qs.length} ({pct}%)</div>
          <p className="mt-1 text-[13px] text-slate-400">{pct >= 80 ? 'Exam-ready. This is roughly the level a DPA audit expects you to operate at.' : pct >= 50 ? 'Passing — review the misses below, then drill the weak topics.' : 'Work the flashcards and drills, then retake.'}</p>
          {weakTopics.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {weakTopics.map((t) => (
                <button key={t} onClick={() => onDrillTopic(t)} className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[12px] font-semibold text-amber-300 hover:bg-amber-500/20">{t} →</button>
              ))}
            </div>
          )}
          {missed.length > 0 && (
            <button onClick={() => start(missed)} className="mt-4 mr-2 rounded-md bg-amber-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-amber-800">Retry {missed.length} missed</button>
          )}
          <button onClick={() => setPhase('setup')} className="mt-4 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">New exam</button>
        </div>
        <div className="mt-4 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Full review</div>
          {qs.map((q, i) => {
            const ok = answers[i] === q.answer
            return (
              <div key={q.id} className={`rounded-xl border p-3 text-[12.5px] ${ok ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <div className="font-semibold text-slate-200">{i + 1}. {q.q} <span className="ml-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">{q.topic}</span></div>
                <div className="mt-1 text-slate-400">Your answer: <span className={ok ? 'text-emerald-300' : 'text-red-300'}>{answers[i] !== null ? q.options[answers[i]!] : '— skipped —'}</span>{!ok && <> · Correct: <span className="text-emerald-300">{q.options[q.answer]}</span></>}</div>
                {!ok && <div className="mt-1 text-slate-400">{q.why}</div>}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const q = qs[idx]
  if (!q) {
    // Defensive: start() refuses an empty pool, but never dereference qs[idx]
    // if state somehow lands here with no question.
    return (
      <div role="status" aria-live="polite" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-[13px] text-slate-400">
        No exam questions are available yet. <button onClick={() => setPhase('setup')} className="mt-3 block mx-auto rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">Back to exam setup</button>
      </div>
    )
  }
  return (
    <div>
      <div aria-live="polite" role="status" className="sr-only">{timerAnnouncement}</div>
      <div className="mb-2 flex items-center justify-between text-[11.5px] text-slate-400">
        <span>Question {idx + 1} / {qs.length} · {q.topic}</span>
        <span aria-hidden="true" className={`font-mono ${remaining < 60 ? 'font-bold text-red-400' : 'text-cyan-300'}`}>{mm}:{ss}</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${(idx / qs.length) * 100}%` }} />
      </div>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="text-[15px] font-semibold text-slate-100">{q.q}</div>
        <div role="radiogroup" aria-label={q.q} className="mt-3 space-y-2">
          {q.options.map((opt, i) => (
            <label key={i} className={`flex cursor-pointer items-center rounded-lg border px-3 py-2 text-left text-[13px] transition-colors focus-within:ring-2 focus-within:ring-cyan-300 ${answers[idx] === i ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-100' : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'}`}>
              <input type="radio" name="exam-answer" value={i} checked={answers[idx] === i} onChange={() => pick(i)} className="sr-only" />
              <span className="mr-2 font-mono text-slate-400">{String.fromCharCode(65 + i)}.</span>{opt}
            </label>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button onClick={() => setIdx((v) => Math.max(0, v - 1))} disabled={idx === 0} className="flex items-center gap-1 rounded-md border border-slate-700 px-3 py-2 text-[13px] font-semibold text-slate-300 hover:text-white disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Prev</button>
        {idx + 1 < qs.length ? (
          <button onClick={() => setIdx((v) => v + 1)} className="flex items-center gap-1 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">Next <ChevronRight className="h-4 w-4" /></button>
        ) : (
          <button onClick={finish} className="rounded-md bg-emerald-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-emerald-800">Submit exam</button>
        )}
        <button onClick={finish} className="ml-auto text-[12px] text-slate-400 hover:text-slate-300">end early & submit</button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Quiz runner — per-question stats feed weak-topic drills               */
/* ------------------------------------------------------------------ */

function buildQuizQueue(quizStats: Record<string, { correct: number; wrong: number; firstTry?: number }>): typeof QUIZ {
  const isWeak = (q: (typeof QUIZ)[number]) => {
    const st = quizStats[q.id]
    return !!st && st.wrong > 0 && st.wrong >= st.correct
  }
  // Weak items first (shuffled within each group), then the rest shuffled:
  // misses surface early instead of cycling the bank in file order.
  return [...shuffle(QUIZ.filter(isWeak)), ...shuffle(QUIZ.filter((q) => !isWeak(q)))]
}

function QuizRunner({ onDrillTopic }: { onDrillTopic: (t: string) => void }) {
  const s = useProgress()
  const [queue, setQueue] = useState<typeof QUIZ>(() => buildQuizQueue({}))
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [totalUnique] = useState(QUIZ.length)
  const seenRef = useRef<Set<string>>(new Set())
  const requeuedRef = useRef<Set<string>>(new Set())

  const q = queue.length ? queue[idx % queue.length] : undefined

  const pick = (i: number) => {
    if (picked !== null || !q) return
    setPicked(i)
    const correct = i === q.answer
    const firstTry = !seenRef.current.has(q.id)
    seenRef.current.add(q.id)
    if (correct && firstTry) setScore((v) => v + 1)
    if (!correct && !requeuedRef.current.has(q.id)) {
      // Miss re-enters this session (once, at the end) for a second try;
      // the requeued correct answer does not inflate the first-try score.
      requeuedRef.current.add(q.id)
      setQueue((prev) => [...prev, q])
    }
    s.recordQuizAnswer(q.id, correct)
  }

  const next = () => {
    if (idx + 1 >= queue.length) { setFinished(true); return }
    setIdx((v) => v + 1)
    setPicked(null)
  }

  const restart = () => {
    seenRef.current = new Set()
    requeuedRef.current = new Set()
    setQueue(buildQuizQueue(s.quizStats))
    setIdx(0); setPicked(null); setScore(0); setFinished(false)
  }

  // Weak topics from lifetime quiz stats: topics where wrong answers dominate.
  // Includes lesson-quiz misses aggregated by their @@concepts tags.
  const weakTopics = useMemo(() => {
    const agg: Record<string, { correct: number; wrong: number }> = {}
    const merge = (src: Record<string, { correct: number; wrong: number }>) => {
      for (const [t, v] of Object.entries(src)) {
        const a = (agg[t] ??= { correct: 0, wrong: 0 })
        a.correct += v.correct
        a.wrong += v.wrong
      }
    }
    const bankAgg: Record<string, { correct: number; wrong: number }> = {}
    for (const qq of QUIZ) {
      const st = s.quizStats[qq.id]
      if (!st) continue
      const a = (bankAgg[qq.topic] ??= { correct: 0, wrong: 0 })
      a.correct += st.correct
      a.wrong += st.wrong
    }
    merge(bankAgg)
    merge(conceptStatsFromLessons(s.quizStats))
    return Object.entries(agg)
      .filter(([, v]) => v.wrong > 0 && v.wrong >= v.correct)
      .sort((a, b) => b[1].wrong - a[1].wrong)
      .slice(0, 3)
      .map(([t]) => t)
  }, [s.quizStats])

  if (!q) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-[13px] text-slate-400">
        No quiz questions are available yet.
      </div>
    )
  }

  if (finished) {
    const pct = totalUnique ? Math.round((score / totalUnique) * 100) : 0
    return (
      <div role="status" aria-live="polite" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <div className="text-3xl">{pct >= 80 ? '🏆' : pct >= 50 ? '📈' : '📚'}</div>
        <div className="mt-2 text-xl font-extrabold text-slate-100">{score}/{totalUnique} correct first-try ({pct}%)</div>
        <p className="mt-1 text-[13px] text-slate-400">
          {pct >= 80
            ? 'Audit-ready. Go build the capstone projects.'
            : pct >= 50
              ? 'Solid foundation — drill the weak topics below, then retake.'
              : 'Work the flashcards first; the quiz will click after a Leitner cycle or two.'}
        </p>
        {weakTopics.length > 0 && (
          <div className="mt-4">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Your weakest topics — drill them</div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {weakTopics.map((t) => (
                <button key={t} onClick={() => onDrillTopic(t)} className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[12px] font-semibold text-amber-300 hover:bg-amber-500/20">
                  {t} →
                </button>
              ))}
            </div>
          </div>
        )}
        <button onClick={restart} className="mt-4 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">
          Retake quiz
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[11.5px] text-slate-400">
        <span>Question {(idx % queue.length) + 1} / {queue.length} · {q.topic}</span>
        <span className="font-mono text-cyan-300">first-try score {score}</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${((idx % queue.length) / queue.length) * 100}%` }} />
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="text-[15px] font-semibold text-slate-100">{q.q}</div>
        <div role="radiogroup" aria-label={q.q} className="mt-3 space-y-2">
          {q.options.map((opt, i) => {
            let cls = 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
            if (picked !== null) {
              if (i === q.answer) cls = 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
              else if (i === picked) cls = 'border-red-500/60 bg-red-500/10 text-red-200'
              else cls = 'border-slate-800 bg-slate-900/50 text-slate-400'
            }
            return (
              <label key={i} className={`flex cursor-pointer items-center rounded-lg border px-3 py-2 text-left text-[13px] transition-colors focus-within:ring-2 focus-within:ring-cyan-300 ${cls}`}>
                <input type="radio" name="review-quiz-answer" value={i} checked={picked === i} disabled={picked !== null} onChange={() => pick(i)} className="sr-only" />
                <span className="mr-2 font-mono text-slate-400">{String.fromCharCode(65 + i)}.</span>{opt}
              </label>
            )
          })}
        </div>
        {picked !== null && (
          <div role="status" aria-live="polite" className="mt-3 rounded-lg border border-slate-700 bg-slate-950 p-3 text-[12.5px] leading-relaxed text-slate-300">
            <span className={picked === q.answer ? 'font-bold text-emerald-400' : 'font-bold text-red-400'}>
              {picked === q.answer ? 'Correct. ' : 'Not quite. '}
            </span>
            {q.why}
          </div>
        )}
      </div>

      {picked !== null && (
        <button onClick={next} className="mt-3 flex items-center gap-1 rounded-md bg-cyan-700 min-h-11 px-4 py-2 text-[13px] font-bold text-white hover:bg-cyan-800">
          {idx + 1 >= queue.length ? 'See results' : 'Next question'} <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}