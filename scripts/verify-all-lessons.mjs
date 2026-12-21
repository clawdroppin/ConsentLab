// Full curriculum verification: parse every lesson MD, run every exercise
// solution against its tests, confirm starters fail, check structure counts.
// Usage (from anywhere): node scripts/verify-all-lessons.mjs
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(REPO, 'src/content/lessons');
const TRACKS = ['web', 'law', 'eng', 'adtech', 'audit', 'japan'];

function parseLesson(raw) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let id = '', title = '', concepts = [];
  const objectives = [];
  const blocks = [];
  let mode = 'header', textBuf = [], quiz = null, quizQ = [], drill = null, drillPrompt = [],
      flash = [], ex = null, exDesc = [], subKey = '', subBuf = [];
  const flushText = () => { if (textBuf.length) { const md = textBuf.join('\n').trim(); if (md) blocks.push({ kind: 'text', md }); textBuf = []; } };
  const flushQuiz = () => { if (quiz) { if (!quiz.question && quizQ.length) quiz.question = quizQ.join(' '); blocks.push(quiz); quiz = null; quizQ = []; } };
  const flushDrill = () => { if (drill) { if (!drill.prompt && drillPrompt.length) drill.prompt = drillPrompt.join('\n'); blocks.push(drill); drill = null; drillPrompt = []; } };
  const flushFlash = () => { if (flash.length) { blocks.push({ kind: 'flashcards', cards: flash }); flash = []; } };
  const flushSub = () => { if (!ex || !subKey) return; const body = subBuf.join('\n').trim(); if (subKey === 'starter') ex.starter = body; else if (subKey === 'tests') ex.tests = body; else if (subKey === 'hint') ex.hint = body; else if (subKey === 'solution') ex.solution = body; subBuf = []; subKey = ''; };
  const flushEx = () => { if (!ex) return; flushSub(); ex.description = exDesc.join('\n').trim(); blocks.push(ex); ex = null; exDesc = []; subKey = ''; };
  for (const line of lines) {
    if (line.startsWith('@@')) {
      const m = line.slice(2).trim();
      const marker = m.split(/\s+/)[0].toLowerCase();
      const rest = m.slice(marker.length).trim();
      if (mode === 'text') flushText();
      if (mode === 'quiz') flushQuiz();
      if (mode === 'drill') flushDrill();
      if (mode === 'flash') flushFlash();
      if (mode === 'sub') flushSub();
      if (marker === 'lesson') { const p = rest.split(/\s+/); id = p[0] || ''; title = p.slice(1).join(' ') || id; mode = 'header'; }
      else if (marker === 'concepts') { concepts.push(...rest.split(',').map(c => c.trim()).filter(Boolean)); mode = 'header'; }
      else if (marker === 'objectives') mode = 'objectives';
      else if (marker === 'text') mode = 'text';
      else if (marker === 'quiz') { mode = 'quiz'; quiz = { kind: 'quiz', question: '', options: [] }; }
      else if (marker === 'drill') { mode = 'drill'; drill = { kind: 'drill', prompt: '', answers: [] }; }
      else if (marker === 'flashcards') mode = 'flash';
      else if (marker === 'exercise') { flushEx(); mode = 'exercise'; ex = { kind: 'exercise', title: rest || 'Exercise', description: '', starter: '', tests: '', hint: '', solution: '' }; exDesc = []; subKey = ''; }
      else if (marker === 'starter' && ex) { mode = 'sub'; subKey = 'starter'; }
      else if (marker === 'tests' && ex) { mode = 'sub'; subKey = 'tests'; }
      else if (marker === 'hint' && ex) { mode = 'sub'; subKey = 'hint'; }
      else if (marker === 'solution' && ex) { mode = 'sub'; subKey = 'solution'; }
      continue;
    }
    if (mode === 'objectives') {
      if (line.startsWith('- ')) objectives.push(line.slice(2).trim());
      else if (line.trim()) objectives.push(line.trim());
      continue;
    }
    if (mode === 'text') { textBuf.push(line); continue; }
    if (mode === 'quiz' && quiz) {
      if (line.startsWith('* ')) quiz.options.push({ text: line.slice(2), correct: true });
      else if (line.startsWith('- ')) quiz.options.push({ text: line.slice(2), correct: false });
      else if (line.startsWith('? ')) quiz.explanation = line.slice(2);
      else if (line.trim()) quizQ.push(line.trim());
      continue;
    }
    if (mode === 'drill' && drill) {
      if (line.startsWith('= ')) drill.answers.push(line.slice(2).trim());
      else if (line.startsWith('? ')) drill.explanation = line.slice(2);
      else if (line.trim()) drillPrompt.push(line.trim());
      continue;
    }
    if (mode === 'flash') { const i = line.indexOf('::'); if (i > 0) flash.push({ term: line.slice(0, i).trim(), def: line.slice(i + 2).trim() }); continue; }
    if (mode === 'exercise' && ex) { if (line.trim()) exDesc.push(line.trim()); continue; }
    if (mode === 'sub') { subBuf.push(line); continue; }
  }
  if (mode === 'text') flushText();
  if (mode === 'quiz') flushQuiz();
  if (mode === 'drill') flushDrill();
  if (mode === 'flash') flushFlash();
  flushEx();
  return { id, title, concepts, objectives, blocks };
}

// --- run one exercise: solution must pass all tests; starter must fail ---
function runExercise(ex) {
  const results = [];
  const check = (actual, expected, label) => {
    results.push({ ok: JSON.stringify(actual) === JSON.stringify(expected), label });
  };
  let solutionOk = false, solutionError = null, starterOk = false;
  try {
    new Function('check', `"use strict";\n${ex.solution}\n${ex.tests}`)(check);
    solutionOk = results.every(r => r.ok);
  } catch (e) { solutionError = e.message; }
  // starter: must throw (TODO) rather than pass tests
  try {
    new Function('check', `"use strict";\n${ex.starter}\n${ex.tests}`)((a, b) => {});
    // if it completes without throwing, the starter did NOT fail -> suspicious
    starterOk = false;
  } catch (e) { starterOk = true; } // starter threw = expected (TODO error or test failure)
  return { results, solutionOk, solutionError, starterOk };
}

let totalExercises = 0, failedExercises = 0, totalQuizzes = 0, totalDrills = 0, totalFlash = 0;
const problems = [];
const lessonIds = new Set();
// Fast-moving lessons (standards, vendor APIs, enforcement guidance): must
// carry a Sources footer with a 2026-12-21 check date. Prefix match, so both
// short ids (eng6, law5) and full ids (law1_consent_legality) are covered.
const FAST_MOVING = ['web5', 'law1', 'law3', 'law4', 'law5', 'eng3', 'eng5', 'eng6',
  'adtech1', 'adtech2', 'adtech3', 'adtech4', 'adtech5', 'audit3',
  'japan1', 'japan2', 'japan3', 'japan4', 'japan5'];
const isFastMoving = (id) => FAST_MOVING.some((p) => id === p || id.startsWith(p + '_'));

for (const track of TRACKS) {
  const dir = join(ROOT, track);
  const files = readdirSync(dir).filter(f => f.endsWith('.md')).sort();
  for (const f of files) {
    const raw = readFileSync(join(dir, f), 'utf8');
    const lesson = parseLesson(raw);
    if (!lesson.id) problems.push(`${track}/${f}: no @@lesson id`);
    if (lessonIds.has(lesson.id)) problems.push(`DUPLICATE lesson id: ${lesson.id} (${track}/${f})`);
    lessonIds.add(lesson.id);
    const quizzes = lesson.blocks.filter(b => b.kind === 'quiz');
    const drills = lesson.blocks.filter(b => b.kind === 'drill');
    const flashBlocks = lesson.blocks.filter(b => b.kind === 'flashcards');
    const exercises = lesson.blocks.filter(b => b.kind === 'exercise');
    totalQuizzes += quizzes.length; totalDrills += drills.length;
    for (const fb of flashBlocks) totalFlash += fb.cards.length;
    // structure checks
    if (!lesson.objectives || lesson.objectives.length < 2) problems.push(`${lesson.id}: missing @@objectives block (need at least 2 objectives)`);
    if (isFastMoving(lesson.id) && !(raw.includes('Sources') && raw.includes('2026-12-21'))) problems.push(`${lesson.id}: fast-moving lesson lacks a Sources footer with a 2026-12-21 check date`);
    if (quizzes.length < 3) problems.push(`${lesson.id}: only ${quizzes.length} quizzes`);
    if (drills.length < 1) problems.push(`${lesson.id}: no drill`);
    if (flashBlocks.length < 1) problems.push(`${lesson.id}: no flashcards`);
    if (exercises.length < 1) problems.push(`${lesson.id}: no exercises`);
    for (const q of quizzes) {
      if (!q.question) problems.push(`${lesson.id}: quiz without question`);
      if (q.options.filter(o => o.correct).length !== 1) problems.push(`${lesson.id}: quiz "${q.question.slice(0, 40)}" has ${q.options.filter(o => o.correct).length} correct options`);
      if (!q.explanation) problems.push(`${lesson.id}: quiz "${q.question.slice(0, 40)}" has no ? explanation`);
    }
    for (const d of drills) {
      if (!d.answers.length) problems.push(`${lesson.id}: drill without answers`);
      if (!d.explanation) problems.push(`${lesson.id}: drill "${d.prompt.slice(0, 40)}" has no ? explanation`);
    }
    // exercises
    for (const ex of exercises) {
      totalExercises++;
      const { results, solutionOk, solutionError, starterOk } = runExercise(ex);
      if (!solutionOk) {
        failedExercises++;
        const failed = results.filter(r => !r.ok);
        problems.push(`${lesson.id} EX "${ex.title}": solution ${solutionError ? 'ERROR: ' + solutionError : `fails ${failed.length}/${results.length}: ` + failed.map(f => f.label).join('; ')}`);
      }
      if (!starterOk) problems.push(`${lesson.id} EX "${ex.title}": STARTER passes tests (must fail)`);
      if (!ex.hint.trim()) problems.push(`${lesson.id} EX "${ex.title}": no hint`);
    }
    console.log(`${lesson.id.padEnd(8)} obj:${lesson.objectives.length} q:${quizzes.length} d:${drills.length} f:${flashBlocks.reduce((n, b) => n + b.cards.length, 0)} ex:${exercises.length}  ${lesson.title.slice(0, 50)}`);
  }
}

// curriculum resolution check — extract actual lesson refs from curriculum.ts
const curSrc = readFileSync(join(REPO, 'src/content/curriculum.ts'), 'utf8');
const lessonRefs = [...curSrc.matchAll(/lesson:([A-Za-z0-9_]+)/g)].map((m) => m[1]);
if (!lessonRefs.length) problems.push('curriculum.ts: no lesson: refs found');
for (const id of lessonRefs) if (!lessonIds.has(id)) problems.push(`curriculum references missing lesson: ${id}`);
// every lesson on disk should appear in the curriculum
for (const id of lessonIds) if (!lessonRefs.includes(id)) problems.push(`lesson on disk not in curriculum: ${id}`);

console.log(`\n${lessonIds.size} lessons | ${totalQuizzes} quizzes | ${totalDrills} drills | ${totalFlash} flashcards | ${totalExercises} exercises`);
if (problems.length) {
  console.log(`\n${problems.length} PROBLEM(S):`);
  for (const p of problems) console.log('  -', p);
  process.exit(1);
} else {
  console.log('\nALL CHECKS PASSED');
}
