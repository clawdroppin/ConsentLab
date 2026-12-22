import { parseLesson, type Lesson, type Track } from './lessonFormat'

/**
 * Lesson index — every .md under src/content/lessons/<track>/ is imported
 * raw at build time and parsed into structured blocks. Adding a lesson is
 * literally dropping a new MD file in the right folder.
 *
 * EAGER on purpose (P5-02 decision, measured 2026-12-22): the 31 lessons
 * (507,361 bytes raw) are parsed synchronously at load because many
 * consumers need the whole corpus at render time, not just the lesson on
 * screen — Sidebar/Home progress and completion, curriculum validation,
 * store totals (TOTAL_EXERCISES/QUIZZES/DRILLS), and the review bridges
 * (lessonQuizItems / lessonFlashcardItems) all aggregate over every
 * lesson. Navigation is state-based (no router), so per-lesson lazy
 * loading would buy a smaller first paint only by adding loading states
 * and async guards to all of those, while progress denominators still
 * need the full set. The lever that actually cut initial load is
 * deferring CodeMirror (see vite.config.ts); lesson content stays eager
 * so the app works offline from file:// with zero fetch failures.
 */
const rawFiles = import.meta.glob('./lessons/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

interface TrackMeta { id: string; title: string; blurb: string }

export const TRACK_META: TrackMeta[] = [
  { id: 'web', title: 'Web Fundamentals', blurb: 'How browsers actually store state and how tracking really works, under the hood.' },
  { id: 'law', title: 'Privacy Law & Regulation', blurb: 'ePrivacy, GDPR, US state laws, GPC and the global map — the rules a CMP must encode.' },
  { id: 'eng', title: 'Consent Engineering', blurb: 'Design and build the engine: blocking, state, Consent Mode v2, SPAs, performance, a11y.' },
  { id: 'adtech', title: 'AdTech & Signals', blurb: 'TCF, GPP, real-time bidding, cookie sync, server-side tagging and identity.' },
  { id: 'audit', title: 'Auditing & Career', blurb: 'Run real audits, produce evidence, handle DPAs and incidents — and get hired for it.' },
  { id: 'japan', title: 'Japan — APPI & Consent', blurb: 'How 個人情報保護法 (APPI), 外部送信規律 and the cross-border rules actually apply to your cookies and consent — notice-first, not EU-style blocking.' },
]

const lessons: Lesson[] = []
for (const [path, raw] of Object.entries(rawFiles)) {
  const parts = path.split('/')
  const track = parts[parts.length - 2] // folder name
  const lesson = parseLesson(raw, track)
  lessons.push(lesson)
}

// Sort: track order first, then by filename inside the track.
const trackOrder = new Map(TRACK_META.map((t, i) => [t.id, i]))
lessons.sort((a, b) => {
  const ta = trackOrder.get(a.track) ?? 99
  const tb = trackOrder.get(b.track) ?? 99
  if (ta !== tb) return ta - tb
  return a.id.localeCompare(b.id)
})

export const TRACKS: Track[] = TRACK_META.map((meta) => ({
  ...meta,
  lessons: lessons.filter((l) => l.track === meta.id),
}))

export const ALL_LESSONS: Lesson[] = lessons
export const LESSON_BY_ID = new Map(lessons.map((l) => [l.id, l]))
export const TOTAL_EXERCISES = lessons.reduce(
  (n, l) => n + l.blocks.filter((b) => b.kind === 'exercise').length, 0
)
export const TOTAL_QUIZZES = lessons.reduce(
  (n, l) => n + l.blocks.filter((b) => b.kind === 'quiz').length, 0
)
export const TOTAL_DRILLS = lessons.reduce(
  (n, l) => n + l.blocks.filter((b) => b.kind === 'drill').length, 0
)
export const TOTAL_LESSONS = lessons.length

export function getLesson(id: string | null): Lesson | undefined {
  if (!id) return undefined
  return LESSON_BY_ID.get(id)
}

export interface LessonCompletion { total: number; passed: number; pct: number; done: boolean }

/** Compute completion for one lesson from persisted store stats. */
export function lessonCompletion(
  lesson: Lesson,
  quizStats: Record<string, { correct: number; wrong: number }>,
  drillPassMap: Record<string, boolean>,
  exercisePassMap: Record<string, boolean>,
): LessonCompletion {
  let total = 0
  let passed = 0
  lesson.blocks.forEach((b, i) => {
    if (b.kind === 'quiz') { total++; if ((quizStats[quizKey(lesson.id, i)]?.correct ?? 0) > 0) passed++ }
    else if (b.kind === 'drill') { total++; if (drillPassMap[drillKey(lesson.id, i)]) passed++ }
    else if (b.kind === 'exercise') { total++; if (exercisePassMap[exKey(lesson.id, i)]) passed++ }
  })
  const pct = total === 0 ? 0 : Math.round((passed / total) * 100)
  return { total, passed, pct, done: total > 0 && passed === total }
}

/** Stable id for a quiz question within a lesson (used for quizStats keys). */
export function quizKey(lessonId: string, blockIdx: number): string {
  return `L:${lessonId}:q${blockIdx}`
}
export function drillKey(lessonId: string, blockIdx: number): string {
  return `L:${lessonId}:d${blockIdx}`
}
export function exKey(lessonId: string, blockIdx: number): string {
  return `L:${lessonId}:e${blockIdx}`
}
export function flashKey(lessonId: string, cardIdx: number): string {
  return `L:${lessonId}:f${cardIdx}`
}

/* ------------------------------------------------------------------ */
/* Review-system bridges: lesson quizzes & flashcards join the decks   */
/* ------------------------------------------------------------------ */

/** A lesson quiz block, reshaped into the review bank's QuizQuestion shape. */
export interface LessonQuizItem {
  id: string // quizKey — same key LessonRunner records answers under
  topic: string
  q: string
  options: string[]
  answer: number
  why?: string
  lessonId: string
  lessonTitle: string
}

/**
 * Every quiz question across all lessons (or a subset by lesson id), in the
 * same shape as the review bank's QUIZ — so exams and drills can pull from
 * the full curriculum, not just the curated bank.
 */
export function lessonQuizItems(lessonIds?: string[]): LessonQuizItem[] {
  const out: LessonQuizItem[] = []
  const pool = lessonIds ? lessons.filter((l) => lessonIds.includes(l.id)) : lessons
  for (const lesson of pool) {
    lesson.blocks.forEach((b, i) => {
      if (b.kind !== 'quiz') return
      const options = b.options.map((o) => o.text)
      const answer = b.options.findIndex((o) => o.correct)
      if (answer < 0) return
      const topic = lesson.concepts[0] ?? TRACK_META.find((t) => t.id === lesson.track)?.title ?? lesson.track
      out.push({
        id: quizKey(lesson.id, i),
        topic,
        q: b.question,
        options,
        answer,
        why: b.explanation,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
      })
    })
  }
  return out
}

/** A lesson flashcard, reshaped for the Leitner deck. */
export interface LessonFlashItem {
  id: string // flashKey — same key LessonRunner grades under
  front: string
  back: string
  topic: string
  lessonId: string
  lessonTitle: string
}

/**
 * Flashcards authored inside lessons (@@flashcards blocks). IDs match the
 * keys FlashBlockView grades with (flashKey(lessonId, blockIdx*100+cardIdx)),
 * so grading inside a lesson and grading in Review drive the SAME Leitner
 * card state. Pass `visitedLessons` to only include cards from lessons the
 * learner has actually opened (IT-Quest style deck growth).
 */
export function lessonFlashcardItems(visitedLessons?: string[]): LessonFlashItem[] {
  const out: LessonFlashItem[] = []
  const pool = visitedLessons ? lessons.filter((l) => visitedLessons.includes(l.id)) : lessons
  for (const lesson of pool) {
    const topic = TRACK_META.find((t) => t.id === lesson.track)?.title ?? lesson.track
    lesson.blocks.forEach((b, bi) => {
      if (b.kind !== 'flashcards') return
      b.cards.forEach((card, ci) => {
        out.push({
          id: flashKey(lesson.id, bi * 100 + ci),
          front: card.term,
          back: card.def,
          topic,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
        })
      })
    })
  }
  return out
}

/**
 * Aggregate every lesson-quiz answer in quizStats by the lesson's concept tags
 * (@@concepts headers). Feeds the same weak-topic machinery the review bank uses,
 * so misses inside lessons surface as drillable topics.
 */
export function conceptStatsFromLessons(
  quizStats: Record<string, { correct: number; wrong: number }>,
): Record<string, { correct: number; wrong: number }> {
  const agg: Record<string, { correct: number; wrong: number }> = {}
  for (const lesson of lessons) {
    lesson.blocks.forEach((b, i) => {
      if (b.kind !== 'quiz') return
      const st = quizStats[quizKey(lesson.id, i)]
      if (!st) return
      for (const c of lesson.concepts) {
        const a = (agg[c] ??= { correct: 0, wrong: 0 })
        a.correct += st.correct
        a.wrong += st.wrong
      }
    })
  }
  return agg
}