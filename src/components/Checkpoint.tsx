import React, { useState } from 'react'
import { CheckCircle2, XCircle, Brain } from 'lucide-react'
import { useProgress } from '../store'

/* ------------------------------------------------------------------ */
/* Inline checkpoint — it-quest style retrieval practice interleaved     */
/* inside a lesson. One question at a time, instant feedback, and every */
/* answer feeds the store's lifetime quiz stats (weak-topic tracking).  */
/* ------------------------------------------------------------------ */

export interface CheckpointQ {
  q: string
  options: string[]
  answer: number
  why: string
}

export default function Checkpoint({ labId, topic, questions }: { labId: string; topic: string; questions: CheckpointQ[] }) {
  const s = useProgress()
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  const q = questions[idx]

  const pick = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    const correct = i === q.answer
    if (correct) setScore((n) => n + 1)
    // Feed lifetime weak-topic stats.
    s.recordQuizAnswer(`${labId}-cp-${idx}`, correct)
  }

  const next = () => {
    if (idx + 1 >= questions.length) { setDone(true); return }
    setIdx((n) => n + 1)
    setPicked(null)
  }

  const restart = () => { setIdx(0); setPicked(null); setScore(0); setDone(false) }

  return (
    <div className="my-4 rounded-xl border border-violet-500/30 bg-violet-500/5 p-3.5">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-violet-300">
        <Brain className="h-3.5 w-3.5" /> Checkpoint · {topic}
        <span className="ml-auto font-mono text-[11px] normal-case tracking-normal text-slate-400">
          {done ? `${score}/${questions.length}` : `Q ${idx + 1}/${questions.length}`}
        </span>
      </div>

      {done ? (
        <div className="mt-2 flex items-center gap-3">
          <span className={`text-[13px] font-semibold ${score === questions.length ? 'text-emerald-300' : 'text-amber-300'}`}>
            {score === questions.length ? '✓ Checkpoint cleared — concept locked in.' : `${score}/${questions.length} — review the explanations above, then retry.`}
          </span>
          {score < questions.length && (
            <button onClick={restart} className="rounded-md border border-violet-500/40 px-2.5 py-1 text-[11.5px] font-semibold text-violet-300 transition hover:bg-violet-500/10">
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-2 text-[13.5px] font-medium text-slate-200">{q.q}</div>
          <div className="mt-2 grid gap-1.5">
            {q.options.map((opt, i) => {
              let cls = 'border-slate-700 bg-slate-900/60 hover:border-violet-500/50'
              if (picked !== null) {
                if (i === q.answer) cls = 'border-emerald-500/60 bg-emerald-500/10'
                else if (i === picked) cls = 'border-rose-500/60 bg-rose-500/10'
                else cls = 'border-slate-800 bg-slate-900/40 opacity-60'
              }
              return (
                <button
                  key={i}
                  onClick={() => pick(i)}
                  disabled={picked !== null}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-[12.5px] text-slate-300 transition-colors ${cls}`}
                >
                  {picked !== null && i === q.answer && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />}
                  {picked !== null && i === picked && i !== q.answer && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />}
                  <span>{opt}</span>
                </button>
              )
            })}
          </div>
          {picked !== null && (
            <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-[12.5px] leading-relaxed text-slate-400">
              <span className={picked === q.answer ? 'font-semibold text-emerald-300' : 'font-semibold text-rose-300'}>
                {picked === q.answer ? 'Correct. ' : 'Not quite. '}
              </span>
              {q.why}
              <button onClick={next} className="ml-2 rounded-md bg-violet-600 px-3 py-2 min-h-11 text-[11.5px] font-bold text-white transition hover:bg-violet-700">
                {idx + 1 >= questions.length ? 'Finish' : 'Next →'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}