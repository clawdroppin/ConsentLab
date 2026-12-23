import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2, XCircle, Eye, EyeOff, Play, RotateCcw, Lightbulb,
  ChevronLeft, ChevronRight, BookOpen, Zap, Layers, Sparkles,
} from 'lucide-react'
import type { Lesson, Block } from '../content/lessonFormat'
import { TRACK_META, quizKey, drillKey, exKey, flashKey } from '../content/lessonIndex'
import { prevKey, nextKey, itemByKey } from '../content/curriculum'
import { readDrafts, useAudit, useNav, useProgress, useSetDraft } from '../store'
import CodeEditor from './CodeEditor'

/* ---------- tiny markdown renderer for @@text blocks ---------- */

function inlineMd(text: string, keyBase: string): React.ReactNode[] {
  // **bold**, `code`, [text](url)
  const out: React.ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const k = `${keyBase}-${i++}`
    if (tok.startsWith('**')) out.push(<strong key={k} className="font-semibold text-slate-100">{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('`')) out.push(<code key={k} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[12px] text-cyan-300">{tok.slice(1, -1)}</code>)
    else {
      const mm = /\[([^\]]+)\]\(([^)]+)\)/.exec(tok)
      if (mm) out.push(<a key={k} href={mm[2]} target="_blank" rel="noreferrer" className="text-cyan-400 underline decoration-cyan-700 hover:text-cyan-300">{mm[1]}</a>)
      else out.push(tok)
    }
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const RUNNABLE_LANGS = new Set(['js', 'jsx', 'ts', 'tsx', 'javascript', 'typescript'])

function safeStr(a: unknown): string {
  if (typeof a === 'string') return a
  if (a === undefined) return 'undefined'
  if (a === null) return 'null'
  try { return JSON.stringify(a) ?? String(a) } catch { return String(a) }
}

/** IT-Quest style "Try it": lesson-text code blocks that actually run, with captured console output. */
const RunnableCodeBlock = memo(function RunnableCodeBlock({ code, lang }: { code: string; lang: string }) {
  const codeId = useId()
  const [draft, setDraft] = useState(code)
  const [output, setOutput] = useState<{ text: string; isError: boolean }[] | null>(null)
  const run = useCallback(() => {
    const lines: { text: string; isError: boolean }[] = []
    const fmt = (args: unknown[]) => args.map(safeStr).join(' ')
    const shim = {
      log: (...a: unknown[]) => lines.push({ text: fmt(a), isError: false }),
      info: (...a: unknown[]) => lines.push({ text: fmt(a), isError: false }),
      warn: (...a: unknown[]) => lines.push({ text: fmt(a), isError: true }),
      error: (...a: unknown[]) => lines.push({ text: fmt(a), isError: true }),
      table: (v: unknown) => lines.push({ text: safeStr([v]), isError: false }),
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
  }, [draft])
  return (
    <div className="my-3 overflow-hidden rounded-lg border border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-3 py-1">
        <span className="font-mono text-[11px] uppercase tracking-widest text-slate-400">{lang || 'code'} — try editing it, then run</span>
        <button
          onClick={run}
          className="flex items-center gap-1 rounded-md bg-emerald-700 min-h-11 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
        >
          <Play className="h-3 w-3" /> Run
        </button>
      </div>
      <label htmlFor={codeId} className="sr-only">Editable runnable code example</label>
      <textarea
        id={codeId}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        rows={Math.max(draft.split('\n').length, 1)}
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
})

/** Pure parse of a @@text block into nodes. Kept separate from the component
 *  so it can be memoized on `md`: LessonRunner re-renders on progress changes
 *  (quiz/drill/exercise answers), but the markdown text never changes, so
 *  this parse must not re-run on every render. */
function parseMiniMarkdown(md: string): React.ReactNode[] {
  const lines = md.split('\n')
  const out: React.ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim().toLowerCase()
      const buf: string[] = []
      i++
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) { buf.push(lines[i]); i++ }
      i++ // closing fence
      const code = buf.join('\n')
      out.push(
        RUNNABLE_LANGS.has(lang)
          ? <RunnableCodeBlock key={`cb${key++}`} code={code} lang={lang} />
          : (
            <pre key={`cb${key++}`} className="my-3 overflow-x-auto rounded-lg border border-slate-800 bg-[#0d1220] p-3 font-mono text-[12.5px] leading-relaxed text-slate-300">
              {code}
            </pre>
          )
      )
      continue
    }
    if (/^#{1,4}\s/.test(line)) {
      const level = (line.match(/^#+/) || ['#'])[0].length
      // Real headings, never h1: the lesson title already owns the h1, so
      // markdown levels clamp to h2–h5 (## → h2, ### → h3, …).
      const rendered = Math.min(5, Math.max(2, level))
      const Tag = `h${rendered}` as 'h2' | 'h3' | 'h4' | 'h5'
      const sizes = ['text-[17px]', 'text-[15.5px]', 'text-[14px]', 'text-[13px]']
      const headingKey = `h${key++}`
      out.push(
        <Tag key={headingKey} className={`mt-4 mb-1.5 font-bold tracking-tight text-slate-100 ${sizes[rendered - 2]}`}>
          {inlineMd(line.replace(/^#+\s*/, ''), headingKey)}
        </Tag>
      )
      i++
      continue
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++ }
      out.push(
        <ul key={`ul${key++}`} className="my-2 list-disc space-y-1 pl-5 text-[13.5px] leading-relaxed text-slate-300">
          {items.map((it, j) => <li key={j}>{inlineMd(it, `li${key}-${j}`)}</li>)}
        </ul>
      )
      continue
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++ }
      out.push(
        <ol key={`ol${key++}`} className="my-2 list-decimal space-y-1 pl-5 text-[13.5px] leading-relaxed text-slate-300">
          {items.map((it, j) => <li key={j}>{inlineMd(it, `oi${key}-${j}`)}</li>)}
        </ol>
      )
      continue
    }
    if (line.trim() === '') { i++; continue }
    // paragraph: gather until blank line or block start
    const para: string[] = [line]
    i++
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,4}\s|\s*[-*]\s|\s*\d+\.\s|```)/.test(lines[i])) { para.push(lines[i]); i++ }
    out.push(
      <p key={`p${key++}`} className="my-2 text-[13.5px] leading-relaxed text-slate-300">
        {inlineMd(para.join(' '), `p${key}`)}
      </p>
    )
  }
  return out
}

const MiniMarkdown = memo(function MiniMarkdown({ md }: { md: string }) {
  const nodes = useMemo(() => parseMiniMarkdown(md), [md])
  return <div>{nodes}</div>
})

/* ---------- helpers ---------- */

function normalizeAnswer(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim().replace(/;+$/, '')
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== typeof b) return false
  if (a === null || b === null) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]))
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as object).sort()
    const kb = Object.keys(b as object).sort()
    if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return false
    return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  }
  return false
}

interface TestResult { label: string; ok: boolean; detail?: string }

/** Run learner code + test lines in a sandboxed Function with a check() collector. */
function runTests(learnerCode: string, testLines: string): TestResult[] {
  const results: TestResult[] = []
  const check = (actual: unknown, expected: unknown, label: string) => {
    const ok = deepEqual(actual, expected)
    results.push({ label: label || `check ${results.length + 1}`, ok, detail: ok ? undefined : `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}` })
  }
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('check', `"use strict";\n${learnerCode}\n${testLines}`)
    fn(check)
  } catch (e) {
    results.push({ label: 'Your code threw a runtime error', ok: false, detail: e instanceof Error ? `${e.name}: ${e.message}` : String(e) })
  }
  return results
}

function shuffleSeeded<T>(arr: T[], seed: string): T[] {
  // deterministic per-question shuffle so option order is stable across renders
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) }
  const out = arr.slice()
  let s = h >>> 0
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    const j = s % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ---------- block renderers ---------- */

const QuizBlockView = memo(function QuizBlockView({ lessonId, blockIdx, block, recordQuizAnswer }: {
  lessonId: string; blockIdx: number; block: Extract<Block, { kind: 'quiz' }>; recordQuizAnswer: (qid: string, correct: boolean) => void
}) {
  const options = useMemo(() => shuffleSeeded(block.options, `${lessonId}:${blockIdx}:${block.question}`), [lessonId, blockIdx, block])
  const [picked, setPicked] = useState<number | null>(null)
  const answeredRef = useRef(false)

  const pick = (i: number) => {
    if (picked !== null) return // one answer per question — no trial-and-error clicking
    setPicked(i)
    if (!answeredRef.current) { answeredRef.current = true; recordQuizAnswer(quizKey(lessonId, blockIdx), options[i].correct) }
  }

  return (
    <section className="my-4 rounded-xl border border-slate-700/70 bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-amber-400/90">
        <Zap className="h-3.5 w-3.5" /> Quick check
      </div>
      <p className="mb-3 text-[14px] font-medium text-slate-100">{block.question}</p>
      <div role="radiogroup" aria-label={block.question} className="space-y-1.5">
        {options.map((opt, i) => {
          const isPicked = picked === i
          const showCorrect = picked !== null && opt.correct
          const showWrong = isPicked && !opt.correct
          return (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors focus-within:ring-2 focus-within:ring-cyan-300 ${
                showCorrect ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
                : showWrong ? 'border-red-500/60 bg-red-500/10 text-red-300'
                : picked !== null ? 'border-slate-800 bg-slate-950/40 text-slate-400'
                : 'border-slate-700/70 bg-slate-950/40 text-slate-300 hover:border-slate-500'
              }`}
            >
              <input
                type="radio"
                name={`lesson-quiz-${lessonId}-${blockIdx}`}
                value={i}
                checked={isPicked}
                disabled={picked !== null}
                onChange={() => pick(i)}
                className="sr-only"
              />
              {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
              {showWrong && <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
              <span>{opt.text}</span>
            </label>
          )
        })}
      </div>
      {picked !== null && block.explanation && (
        <p role="status" aria-live="polite" className="mt-3 rounded-lg border border-slate-700/60 bg-slate-950/60 px-3 py-2 text-[12.5px] leading-relaxed text-slate-400">
          {picked === options.findIndex((o) => o.correct) ? 'Correct. ' : 'Not quite. '}
          {block.explanation}
        </p>
      )}
    </section>
  )
})

const DrillBlockView = memo(function DrillBlockView({ lessonId, blockIdx, block, passed, markDrillPass }: {
  lessonId: string; blockIdx: number; block: Extract<Block, { kind: 'drill' }>; passed: boolean; markDrillPass: (key: string) => void
}) {
  const inputId = useId()
  const [value, setValue] = useState('')
  const [result, setResult] = useState<'ok' | 'bad' | null>(passed ? 'ok' : null)

  const check = () => {
    const v = normalizeAnswer(value)
    const ok = block.answers.some((a) => normalizeAnswer(a) === v)
    setResult(ok ? 'ok' : 'bad')
    if (ok) markDrillPass(drillKey(lessonId, blockIdx))
  }

  return (
    <section className="my-4 rounded-xl border border-slate-700/70 bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-purple-400/90">
        <Layers className="h-3.5 w-3.5" /> Recall drill {passed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
      </div>
      <p className="mb-2 whitespace-pre-wrap text-[13.5px] text-slate-200">{block.prompt}</p>
      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">Type your answer from memory</label>
        <input
          id={inputId}
          value={value}
          onChange={(e) => { setValue(e.target.value); setResult(null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') check() }}
          spellCheck={false}
          placeholder="Type your answer from memory…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-base text-slate-200 focus:border-cyan-600"
        />
        <button onClick={check} className="rounded-lg bg-purple-700 px-4 py-2 min-h-11 text-[12.5px] font-semibold text-white hover:bg-purple-700">
          Check
        </button>
      </div>
      {result === 'ok' && (
        <p role="status" aria-live="polite" className="mt-2 text-[12.5px] text-emerald-300">
          ✓ Correct. {block.explanation || ''}
        </p>
      )}
      {result === 'bad' && (
        <p role="status" aria-live="polite" className="mt-2 text-[12.5px] text-red-300">
          ✗ Not quite — try again. {block.explanation ? <span className="text-slate-400">(hint: {block.explanation})</span> : null}
        </p>
      )}
    </section>
  )
})

const FlashBlockView = memo(function FlashBlockView({ lessonId, blockIdx, block, gradeFlash }: { lessonId: string; blockIdx: number; block: Extract<Block, { kind: 'flashcards' }>; gradeFlash: (cardId: string, known: boolean) => void }) {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({})
  const [graded, setGraded] = useState<Record<number, boolean>>({})

  return (
    <section className="my-4 rounded-xl border border-slate-700/70 bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-400/90">
        <Sparkles className="h-3.5 w-3.5" /> Flashcards — click to flip, then grade
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {block.cards.map((card, i) => {
          const isFlipped = flipped[i]
          const wasGraded = graded[i]
          return (
            <div key={i} className={`rounded-lg border p-3 transition-colors ${wasGraded !== undefined ? 'border-slate-800 bg-slate-950/40' : 'border-slate-700/70 bg-slate-950/60'}`}>
              <button className="block w-full text-left" aria-expanded={!!flipped[i]} aria-label={`Flashcard: ${card.term}${flipped[i] ? ', answer shown' : ', answer hidden'}`} onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}>
                <span className="font-mono text-[12.5px] font-semibold text-cyan-300">{card.term}</span>
                {isFlipped && <span className="mt-1 block text-[12.5px] leading-relaxed text-slate-300">{card.def}</span>}
              </button>
              {isFlipped && (
                <div className="mt-2 flex gap-1.5">
                  <button
                    disabled={wasGraded !== undefined}
                    onClick={() => {
                      if (wasGraded !== undefined) return // grade once — repeat clicks would inflate the Leitner box
                      setGraded((g) => ({ ...g, [i]: true })); gradeFlash(flashKey(lessonId, blockIdx * 100 + i), true)
                    }}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${graded[i] === true ? 'bg-emerald-600/30 text-emerald-300' : wasGraded !== undefined ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-800 text-slate-300 hover:bg-emerald-600/40'}`}
                  >
                    Knew it
                  </button>
                  <button
                    disabled={wasGraded !== undefined}
                    onClick={() => {
                      if (wasGraded !== undefined) return
                      setGraded((g) => ({ ...g, [i]: false })); gradeFlash(flashKey(lessonId, blockIdx * 100 + i), false)
                    }}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${graded[i] === false ? 'bg-red-600/30 text-red-300' : wasGraded !== undefined ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-800 text-slate-300 hover:bg-red-600/40'}`}
                  >
                    Missed
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
})

const ExerciseBlockView = memo(function ExerciseBlockView({ lessonId, blockIdx, block, passed, markExercisePass }: {
  lessonId: string; blockIdx: number; block: Extract<Block, { kind: 'exercise' }>; passed: boolean; markExercisePass: (key: string) => void
}) {
  const { addAudit } = useAudit()
  const setDraft = useSetDraft()
  const draftKey = `ex:${exKey(lessonId, blockIdx)}`
  const sourceId = `ex:${lessonId}:${blockIdx}`
  // Initial code read non-reactively: typing owns local state and persists
  // via setDraft; subscribing here would re-render on every keystroke.
  const [code, setCode] = useState(() => readDrafts()[draftKey] ?? block.starter)
  const [results, setResults] = useState<TestResult[] | null>(null)
  const [hintTier, setHintTier] = useState(0)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [solutionLoaded, setSolutionLoaded] = useState(false)
  const hintId = useId()
  const codeRef = useRef(code)
  codeRef.current = code
  // Hints ship as "Tier 1 — … / Tier 2 — … / Tier 3 — …" lines; reveal one
  // tier at a time (mirrors LessonPane's lab/project hint tiers).
  const hintTiers = useMemo(
    () => (block.hint || '')
      .split(/\n(?=Tier \d+\s*—)/)
      .map((t) => t.replace(/^Tier \d+\s*—\s*/, '').trim())
      .filter(Boolean),
    [block.hint],
  )

  useEffect(() => {
    setHintTier(0)
    setFailedAttempts(0)
    setSolutionLoaded(false)
    setResults(null)
  }, [lessonId, blockIdx])

  const run = useCallback(() => {
    const rs = runTests(codeRef.current, block.tests)
    setResults(rs)
    const allOk = rs.length > 0 && rs.every((r) => r.ok)
    if (allOk) {
      markExercisePass(exKey(lessonId, blockIdx))
      addAudit(solutionLoaded ? 'WARN' : 'PASS', solutionLoaded
        ? `Exercise passed (solution-assisted): "${block.title}" — all ${rs.length} automated check(s) green after loading the reference solution.`
        : `Exercise passed: "${block.title}" — all ${rs.length} automated check(s) green. ✓`)
    } else {
      setFailedAttempts((n) => n + 1)
      const fails = rs.filter((r) => !r.ok).length
      addAudit(fails === rs.length && rs.length > 0 ? 'FAIL' : 'WARN', `Exercise "${block.title}": ${fails}/${rs.length} check(s) failing.`)
    }
  }, [block, lessonId, blockIdx, markExercisePass, addAudit, solutionLoaded])

  // Ctrl+Enter / F5 inside THIS editor triggers verification — but only this
  // exercise: a lesson page hosts several editors, and an unscoped listener
  // would run (and audit-log) all of them on every keystroke-combo.
  useEffect(() => {
    const handler = (e: Event) => {
      const src = (e as CustomEvent).detail?.source
      if (src === sourceId || src === undefined) run()
    }
    window.addEventListener('consentlab-verify', handler)
    return () => window.removeEventListener('consentlab-verify', handler)
  }, [run, sourceId])

  const allOk = results !== null && results.length > 0 && results.every((r) => r.ok)

  return (
    <section className={`my-4 rounded-xl border p-4 ${passed ? 'border-emerald-600/50 bg-emerald-500/5' : 'border-slate-700/70 bg-slate-900/60'}`}>
      <div className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-emerald-400/90">
        <Play className="h-3.5 w-3.5" /> Build it {passed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
      </div>
      <h3 className="text-[15px] font-bold text-slate-100">{block.title}</h3>
      {block.description && (
        <div className="mt-1 text-[13px] leading-relaxed text-slate-300">
          <MiniMarkdown md={block.description} />
        </div>
      )}
      <div className="mt-3">
        <CodeEditor value={code} onChange={(v) => { setCode(v); setDraft(draftKey, v) }} height={220} sourceId={sourceId} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button onClick={run} className="rounded-lg bg-emerald-700 min-h-11 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-emerald-800">
          ▶ Run tests
        </button>
        {hintTiers.length > 0 && (
          <button onClick={() => setHintTier((t) => (t === 0 ? 1 : 0))} aria-pressed={hintTier > 0} aria-controls={hintId} className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-[12px] font-semibold text-slate-300 hover:text-amber-300">
            {hintTier > 0 ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {hintTier > 0 ? 'Hide hint' : 'Show hint'}
          </button>
        )}
        <button
          disabled={failedAttempts < 1}
          title={failedAttempts < 1 ? 'Run the tests once and try a fix first' : 'Load the reference solution (pass will be flagged as solution-assisted)'}
          onClick={() => { setCode(block.solution); setDraft(draftKey, block.solution); setResults(null); setSolutionLoaded(true) }}
          className="rounded-lg border border-slate-700 px-3 py-2 text-[12px] font-semibold text-slate-400 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Load solution
        </button>
        <button
          onClick={() => { setCode(block.starter); setDraft(draftKey, block.starter); setResults(null); setSolutionLoaded(false); setHintTier(0) }}
          className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-[12px] font-semibold text-slate-400 hover:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <span className="ml-auto text-[11px] text-slate-400">Ctrl+Enter to run</span>
      </div>
      {hintTier > 0 && (
        <div id={hintId} className="mt-2 space-y-2 rounded-lg border border-amber-600/40 bg-amber-500/10 px-3 py-2 text-[12.5px] leading-relaxed text-amber-200">
          {hintTiers.slice(0, hintTier).map((h, i) => (
            <p key={i} className="flex items-start gap-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
              <span><span className="mr-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">{i === 0 ? 'nudge' : i === 1 ? 'direction' : 'near solution'}</span>{h}</span>
            </p>
          ))}
          {hintTier < hintTiers.length && (
            <button onClick={() => setHintTier((t) => t + 1)} className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[12px] font-semibold text-amber-300 hover:bg-amber-500/20">
              {hintTier === 1 && hintTiers.length > 2 ? 'Still stuck? Show a stronger hint' : 'Show the closest hint'}
            </button>
          )}
        </div>
      )}
      {results && (
        <div role="status" aria-live="polite" className="mt-3 space-y-1">
          {results.map((r, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-lg px-3 py-1.5 text-[12.5px] ${r.ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`}>
              {r.ok ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              <span>
                {r.label}
                {r.detail && <span className="ml-1 font-mono text-[11.5px] opacity-80">— {r.detail}</span>}
              </span>
            </div>
          ))}
          {allOk && (
            <p className="rounded-lg bg-emerald-500/15 px-3 py-2 text-[13px] font-semibold text-emerald-300">
              🎉 All {results.length} checks passed — exercise complete.
            </p>
          )}
        </div>
      )}
    </section>
  )
})

/* ---------- main runner ---------- */

export default function LessonRunner({ lesson }: { lesson: Lesson }) {
  const nav = useNav()
  const p = useProgress()
  const track = TRACK_META.find((t) => t.id === lesson.track)

  // lesson progress: quizzes answered correctly + drills passed + exercises passed
  const { pct, passedByKey } = useMemo(() => {
    let passed = 0
    let total = 0
    const byKey = new Map<string, boolean>()
    lesson.blocks.forEach((b, i) => {
      if (b.kind === 'quiz') {
        const ok = (p.quizStats[quizKey(lesson.id, i)]?.correct ?? 0) > 0
        byKey.set(`quiz:${i}`, ok); total++; if (ok) passed++
      } else if (b.kind === 'drill') {
        const ok = !!p.drillPass[drillKey(lesson.id, i)]
        byKey.set(`drill:${i}`, ok); total++; if (ok) passed++
      } else if (b.kind === 'exercise') {
        const ok = !!p.exercisePass[exKey(lesson.id, i)]
        byKey.set(`exercise:${i}`, ok); total++; if (ok) passed++
      }
    })
    return { pct: total === 0 ? 0 : Math.round((passed / total) * 100), passedByKey: byKey }
  }, [lesson, p.quizStats, p.drillPass, p.exercisePass])

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-950/80 px-5 py-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
          <BookOpen className="h-3.5 w-3.5" /> {track?.title ?? lesson.track} · lesson
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-3">
          <h1 className="text-[17px] font-bold tracking-tight text-slate-100">{lesson.title}</h1>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-[11px] text-cyan-300">{pct}%</span>
          </div>
        </div>
        {lesson.objectives.length > 0 && (
          <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2">
            <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">Learning objectives</div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12.5px] leading-relaxed text-slate-300">
              {lesson.objectives.map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </div>
        )}
        {lesson.concepts.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {lesson.concepts.map((c) => (
              <span key={c} className="rounded-full border border-slate-700/70 px-2 py-0.5 text-[11px] text-slate-400">{c}</span>
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {lesson.blocks.map((block, i) => {
          if (block.kind === 'text') return <MiniMarkdown key={i} md={block.md} />
          if (block.kind === 'quiz') {
            return (
              <QuizBlockView
                key={i}
                lessonId={lesson.id}
                blockIdx={i}
                block={block}
                recordQuizAnswer={p.recordQuizAnswer}
              />
            )
          }
          if (block.kind === 'drill') {
            return (
              <DrillBlockView
                key={i}
                lessonId={lesson.id}
                blockIdx={i}
                block={block}
                passed={!!passedByKey.get(`drill:${i}`)}
                markDrillPass={p.markDrillPass}
              />
            )
          }
          if (block.kind === 'flashcards') {
            return <FlashBlockView key={i} lessonId={lesson.id} blockIdx={i} block={block} gradeFlash={p.gradeFlash} />
          }
          if (block.kind === 'exercise') {
            return (
              <ExerciseBlockView
                key={i}
                lessonId={lesson.id}
                blockIdx={i}
                block={block}
                passed={!!passedByKey.get(`exercise:${i}`)}
                markExercisePass={p.markExercisePass}
              />
            )
          }
          return null
        })}

        {pct === 100 && (
          <div className="my-4 rounded-xl border border-emerald-600/50 bg-emerald-500/10 p-4 text-center">
            <p className="text-[14px] font-bold text-emerald-300">✅ Lesson complete — every quiz, drill and exercise passed.</p>
            <p className="mt-1 text-[12px] text-slate-400">Your recall items feed the Leitner scheduler and weak-topic report automatically.</p>
            {(() => {
              const next = itemByKey(nextKey(`lesson:${lesson.id}`))
              if (!next) return null
              return (
                <button
                  onClick={() => nav.openItem(next.key)}
                  className="mt-3 inline-flex items-center gap-1 rounded-md bg-emerald-700 min-h-11 px-4 py-1.5 text-[13px] font-bold text-white hover:bg-emerald-800"
                >
                  {next.kind === 'lesson' ? 'Continue to next lesson' : `Next: ${next.kindLabel} — ${next.title}`}
                  <ChevronRight className="h-4 w-4" />
                </button>
              )
            })()}
          </div>
        )}
      </div>

      <LessonNav lesson={lesson} />
    </div>
  )
}

/**
 * Navigation flows through the WHOLE curriculum — a lesson's "Next" can be a
 * lab, a lab's "Next" can be the next lesson. That's the learn→apply→build
 * spine made literal in the UI.
 */
const LessonNav = memo(function LessonNav({ lesson }: { lesson: Lesson }) {
  const nav = useNav()
  const track = TRACK_META.find((t) => t.id === lesson.track)
  const key = `lesson:${lesson.id}`
  const prev = itemByKey(prevKey(key))
  const next = itemByKey(nextKey(key))
  return (
    <div className="flex items-center justify-between gap-2 border-t border-slate-800 px-5 py-2 text-[11px] text-slate-400">
      <span className="min-w-0 truncate">
        Track: <span className="text-slate-400">{track?.title ?? lesson.track}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {prev && (
          <button
            onClick={() => nav.openItem(prev.key)}
            className="flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-cyan-300"
            title={prev.title}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> {prev.kind === 'lesson' ? 'Prev lesson' : `Prev ${prev.kindLabel}`}
          </button>
        )}
        {next && (
          <button
            onClick={() => nav.openItem(next.key)}
            className="flex max-w-[240px] items-center gap-1 rounded-md border border-cyan-700/60 bg-cyan-500/10 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
            title={next.title}
          >
            <span className="truncate">Next: {next.kindLabel === 'Lesson' ? next.title : `${next.kindLabel} — ${next.title}`}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        )}
      </span>
    </div>
  )
})