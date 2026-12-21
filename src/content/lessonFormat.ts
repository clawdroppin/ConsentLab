/**
 * Lesson format parser — ConsentLab's version of it-quest's MD-driven lessons.
 *
 * A lesson file is plain markdown interleaved with block markers:
 *   @@lesson <id> <Title>       — lesson header (id + display title)
 *   @@concepts a, b             — concept tags used for weak-topic routing
 *   @@objectives                — learning objectives ("- " bullets) until the next marker; rendered under the title
 *   @@text                     — markdown prose until the next marker
 *   @@quiz                     — question line, then "* " correct / "- " wrong options, "? " explanation
 *   @@drill                    — prompt lines, "= " acceptable answers (any number), "? " explanation
 *   @@flashcards               — "term :: definition" lines
 *   @@exercise <Title>          — description prose, then @@starter / @@tests / @@hint / @@solution
 *
 * Parsed once at build time (Vite ?raw glob) into structured blocks the
 * LessonRunner renders as an interleaved concept -> quiz -> drill -> exercise flow.
 */

export interface QuizOption { text: string; correct: boolean }
export interface QuizBlock { kind: 'quiz'; question: string; options: QuizOption[]; explanation?: string }
export interface DrillBlock { kind: 'drill'; prompt: string; answers: string[]; explanation?: string }
export interface FlashcardBlock { kind: 'flashcards'; cards: { term: string; def: string }[] }
export interface ExerciseBlock {
  kind: 'exercise'; title: string; description: string
  starter: string; tests: string; hint: string; solution: string
}
export interface TextBlock { kind: 'text'; md: string }
export type Block = TextBlock | QuizBlock | DrillBlock | FlashcardBlock | ExerciseBlock

export interface Lesson {
  id: string
  title: string
  concepts: string[]
  objectives: string[]
  track: string // track folder id
  blocks: Block[]
}

export interface Track {
  id: string
  title: string
  blurb: string
  lessons: Lesson[]
}

export function parseLesson(raw: string, track: string): Lesson {
  // Strip a leading UTF-8 BOM (U+FEFF) before anything else: a BOM-prefixed
  // file would otherwise fail the `@@lesson` check on the first line and
  // silently fall back to `id = track`.
  const lines = raw.replace(/^\uFEFF+/, '').replace(/\r\n/g, '\n').split('\n')
  let id = ''
  let title = ''
  const concepts: string[] = []
  const blocks: Block[] = []

  let mode: 'header' | 'text' | 'quiz' | 'drill' | 'flash' | 'exercise' | 'sub' | 'objectives' = 'header'
  const objectives: string[] = []
  let textBuf: string[] = []
  let quiz: QuizBlock | null = null
  let quizQ: string[] = []
  let drill: DrillBlock | null = null
  let drillPrompt: string[] = []
  let flash: { term: string; def: string }[] = []
  let ex: ExerciseBlock | null = null
  let exDesc: string[] = []
  let subKey: '' | 'starter' | 'tests' | 'hint' | 'solution' = ''
  let subBuf: string[] = []

  const flushText = () => {
    if (textBuf.length) {
      const md = textBuf.join('\n').trim()
      if (md) blocks.push({ kind: 'text', md })
      textBuf = []
    }
  }
  const flushQuiz = () => {
    if (quiz) {
      if (!quiz.question && quizQ.length) quiz.question = quizQ.join(' ')
      blocks.push(quiz)
      quiz = null
      quizQ = []
    }
  }
  const flushDrill = () => {
    if (drill) {
      if (!drill.prompt && drillPrompt.length) drill.prompt = drillPrompt.join('\n')
      blocks.push(drill)
      drill = null
      drillPrompt = []
    }
  }
  const flushFlash = () => {
    if (flash.length) { blocks.push({ kind: 'flashcards', cards: flash }); flash = [] }
  }
  const flushSub = () => {
    if (!ex || !subKey) return
    const body = subBuf.join('\n').trim()
    if (subKey === 'starter') ex.starter = body
    else if (subKey === 'tests') ex.tests = body
    else if (subKey === 'hint') ex.hint = body
    else if (subKey === 'solution') ex.solution = body
    subBuf = []
    // Clear subKey so a second flush (flushEx calls flushSub after the marker
    // flush already ran) can't overwrite the assigned section with "".
    subKey = ''
  }
  const flushEx = () => {
    if (!ex) return
    flushSub()
    ex.description = exDesc.join('\n').trim()
    blocks.push(ex)
    ex = null
    exDesc = []
    subKey = ''
  }

  for (const line of lines) {
    if (line.startsWith('@@')) {
      const m = line.slice(2).trim()
      const marker = m.split(/\s+/)[0].toLowerCase()
      const rest = m.slice(marker.length).trim()

      // Closing any open section
      if (mode === 'text') flushText()
      if (mode === 'quiz') flushQuiz()
      if (mode === 'drill') flushDrill()
      if (mode === 'flash') flushFlash()
      if (mode === 'sub') flushSub()

      // If a new top-level block (anything that is not a starter/tests/hint/
      // solution sub-marker, and not another exercise) follows an open exercise,
      // finalize it NOW — otherwise a trailing @@text (e.g. a lesson summary)
      // would be pushed before the exercise at EOF and render out of order.
      if (ex && (mode === 'sub' || mode === 'exercise') &&
          marker !== 'starter' && marker !== 'tests' && marker !== 'hint' &&
          marker !== 'solution' && marker !== 'exercise') {
        flushEx()
      }

      if (marker === 'lesson') {
        const parts = rest.split(/\s+/)
        id = parts[0] || ''
        title = parts.slice(1).join(' ') || id
        mode = 'header'
      } else if (marker === 'concepts') {
        concepts.push(...rest.split(',').map((c) => c.trim()).filter(Boolean))
        mode = 'header'
      } else if (marker === 'objectives') {
        mode = 'objectives'
      } else if (marker === 'text') {
        mode = 'text'
      } else if (marker === 'quiz') {
        mode = 'quiz'
        quiz = { kind: 'quiz', question: '', options: [] }
      } else if (marker === 'drill') {
        mode = 'drill'
        drill = { kind: 'drill', prompt: '', answers: [] }
      } else if (marker === 'flashcards') {
        mode = 'flash'
      } else if (marker === 'exercise') {
        flushEx() // an exercise ends when the next one starts
        mode = 'exercise'
        ex = { kind: 'exercise', title: rest || 'Exercise', description: '', starter: '', tests: '', hint: '', solution: '' }
        exDesc = []
        subKey = ''
      } else if (marker === 'starter' && ex) {
        mode = 'sub'; subKey = 'starter'
      } else if (marker === 'tests' && ex) {
        mode = 'sub'; subKey = 'tests'
      } else if (marker === 'hint' && ex) {
        mode = 'sub'; subKey = 'hint'
      } else if (marker === 'solution' && ex) {
        mode = 'sub'; subKey = 'solution'
      }
      // Unknown markers are ignored (forward-compatible).
      continue
    }

    if (mode === 'objectives') {
      if (line.startsWith('- ')) objectives.push(line.slice(2).trim())
      else if (line.trim()) objectives.push(line.trim())
      continue
    }

    if (mode === 'text') { textBuf.push(line); continue }

    if (mode === 'quiz' && quiz) {
      if (line.startsWith('* ')) quiz.options.push({ text: line.slice(2), correct: true })
      else if (line.startsWith('- ')) quiz.options.push({ text: line.slice(2), correct: false })
      else if (line.startsWith('? ')) quiz.explanation = line.slice(2)
      else if (line.trim()) quizQ.push(line.trim())
      continue
    }

    if (mode === 'drill' && drill) {
      if (line.startsWith('= ')) drill.answers.push(line.slice(2).trim())
      else if (line.startsWith('? ')) drill.explanation = line.slice(2)
      else if (line.trim()) drillPrompt.push(line.trim())
      continue
    }

    if (mode === 'flash') {
      const i = line.indexOf('::')
      if (i > 0) flash.push({ term: line.slice(0, i).trim(), def: line.slice(i + 2).trim() })
      continue
    }

    if (mode === 'exercise' && ex) {
      if (line.trim()) exDesc.push(line.trim())
      continue
    }

    if (mode === 'sub') { subBuf.push(line); continue }
  }

  // Flush trailing sections
  if (mode === 'text') flushText()
  if (mode === 'quiz') flushQuiz()
  if (mode === 'drill') flushDrill()
  if (mode === 'flash') flushFlash()
  flushEx()

  return { id: id || track, title: title || 'Lesson', concepts, objectives, track, blocks }
}