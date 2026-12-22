// Full curriculum verification: parse every lesson MD, run every exercise
// solution against its tests, confirm starters fail correctly, check
// structure counts.
// Usage (from anywhere): node scripts/verify-all-lessons.mjs
//
// Single parser: this script imports parseLesson from
// src/content/lessonFormat.ts — the exact module the app ships via
// lessonIndex.ts — instead of keeping a second copy. The verifier therefore
// cannot drift from the app parser (notably: flushing an open exercise when
// a non-sub marker such as a trailing @@text follows it, and stripping a
// leading BOM). Loaded via Node's type-stripping, with a typescript-transpile
// fallback for older Node — the same pattern as scripts/verify-lab14.mjs.
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(REPO, 'src/content/lessons');
const TRACKS = ['web', 'law', 'eng', 'adtech', 'audit', 'japan'];

const lessonFormatPath = join(REPO, 'src', 'content', 'lessonFormat.ts');
let lessonFormat;
try {
  lessonFormat = await import(pathToFileURL(lessonFormatPath).href);
} catch (e) {
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const out = ts.transpileModule(readFileSync(lessonFormatPath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = mkdtempSync(join(tmpdir(), 'consentlab-lessonformat-'));
  try {
    const file = join(dir, 'lessonFormat.mjs');
    writeFileSync(file, out);
    lessonFormat = await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const { parseLesson } = lessonFormat;
if (typeof parseLesson !== 'function') {
  console.error('FAIL: src/content/lessonFormat.ts does not export parseLesson');
  process.exit(1);
}

const problems = [];

// --- Parser fixtures (run against the shared parser) -----------------------
// BOM fixture: a BOM-prefixed lesson must parse to its real ID/title and
// identically to the same lesson without a BOM. The fixture also carries an
// exercise followed by a trailing @@text: the exercise must be flushed
// (with its solution intact) BEFORE that text block, in both parses.
const BOM_FIXTURE = [
  '@@lesson bom_fixture BOM Fixture Title',
  '@@concepts bom, parser',
  '@@objectives',
  '- First objective',
  '- Second objective',
  '@@text',
  'Intro.',
  '@@exercise Flush Order',
  'Describe the flush.',
  '@@starter',
  'throw new Error("TODO: implement")',
  '@@tests',
  'check(1, 1, "one")',
  '@@hint',
  'Use the hint.',
  '@@solution',
  'function answer() { return 1; }',
  '@@text',
  '## Summary',
  'Trailing summary.',
  '',
].join('\n');
const fixturePlain = parseLesson(BOM_FIXTURE, 'web');
const fixtureBom = parseLesson('\uFEFF' + BOM_FIXTURE, 'web');
if (fixtureBom.id !== 'bom_fixture' || fixtureBom.title !== 'BOM Fixture Title') {
  problems.push(`BOM fixture: expected id bom_fixture / title "BOM Fixture Title", got "${fixtureBom.id}" / "${fixtureBom.title}"`);
}
if (JSON.stringify(fixturePlain) !== JSON.stringify(fixtureBom)) {
  problems.push('BOM fixture: BOM-prefixed parse differs from plain parse');
}
const fixtureExIdx = fixturePlain.blocks.findIndex((b) => b.kind === 'exercise');
const fixtureTextIdx = fixturePlain.blocks.findIndex((b, i) => b.kind === 'text' && i > fixtureExIdx);
if (fixtureExIdx < 0) problems.push('flush fixture: no exercise block parsed');
if (fixtureTextIdx < 0) problems.push('flush fixture: trailing @@text not parsed after the exercise');
if (fixtureExIdx >= 0 && fixtureTextIdx >= 0 && fixtureTextIdx < fixtureExIdx) {
  problems.push('flush fixture: trailing @@text block precedes the exercise (open exercise not flushed on non-sub marker)');
}
if (fixtureExIdx >= 0 && !fixturePlain.blocks[fixtureExIdx].solution.includes('function answer')) {
  problems.push('flush fixture: exercise solution lost when flushed by trailing @@text');
}
if (!problems.length) console.log('ok   BOM fixture: real id/title, BOM-identical parse, exercise flushed before trailing @@text');

// --- run one exercise: solution must pass all tests; starter must fail ---
// Starter criterion (P6-01): a starter is "correctly failing" only when it
// throws a TODO-style error or at least one assertion recorded by the real
// `check` fails. Construction (`new Function`) is kept separate from
// invocation: a SyntaxError raised while compiling starter+tests is a
// broken starter, not a failing one, and must fail verify. Any other
// runtime throw (ReferenceError, TypeError, a non-TODO Error, ...) only
// qualifies when an assertion had already failed; otherwise it is
// reported as a non-TODO throw. The starter is graded with the real
// `check`, not a no-op, so assertion failures are actually observed.
function isTodoError(e) {
  const message = e instanceof Error ? e.message : String(e);
  return /^\s*TODO\b/i.test(message);
}
function runExercise(ex) {
  const results = [];
  const check = (actual, expected, label) => {
    results.push({ ok: JSON.stringify(actual) === JSON.stringify(expected), label });
  };
  const starterResults = [];
  const starterCheck = (actual, expected, label) => {
    starterResults.push({ ok: JSON.stringify(actual) === JSON.stringify(expected), label });
  };
  let solutionOk = false, solutionError = null;
  try {
    new Function('check', `"use strict";\n${ex.solution}\n${ex.tests}`)(check);
    solutionOk = results.every(r => r.ok);
  } catch (e) { solutionError = e.message; }
  let starterOk = false, starterSyntaxError = null, starterError = null;
  let starterFn = null;
  try {
    starterFn = new Function('check', `"use strict";\n${ex.starter}\n${ex.tests}`);
  } catch (e) {
    // `new Function` throws SyntaxError for unparseable code; any other
    // construction failure is likewise a compile failure, never a
    // "correctly failing" starter.
    starterSyntaxError = e instanceof Error ? e.message : String(e);
  }
  if (starterFn) {
    try {
      starterFn(starterCheck);
      // Completed without throwing: correctly failing only if a test failed.
      starterOk = starterResults.some(r => !r.ok);
    } catch (e) {
      starterError = e instanceof Error ? e.message : String(e);
      starterOk = isTodoError(e) || starterResults.some(r => !r.ok);
    }
  }
  return { results, solutionOk, solutionError, starterOk, starterSyntaxError, starterError, starterResults };
}

// Starter-criterion fixtures: pin each branch of runExercise's starter
// grading against synthetic exercises, so a regression that again accepts
// any throw (or masks assertion failures behind a dummy check) fails here
// even if no lesson on disk exercises that branch.
const starterFixtures = [
  { name: 'TODO throw', starter: 'function f() { throw new Error("TODO: implement f"); }',
    expectStarterOk: true, expectStarterSyntaxError: false },
  { name: 'assertion failure', starter: 'function f() { return 0; }',
    expectStarterOk: true, expectStarterSyntaxError: false },
  { name: 'syntax error', starter: 'function f( { return 1; }',
    expectStarterOk: false, expectStarterSyntaxError: true },
  { name: 'passing starter', starter: 'function f() { return 1; }',
    expectStarterOk: false, expectStarterSyntaxError: false },
  { name: 'non-TODO throw', starter: 'function f() { throw new Error("boom"); }',
    expectStarterOk: false, expectStarterSyntaxError: false },
  { name: 'runtime ReferenceError', starter: 'function f() { return undefinedHelper(); }',
    expectStarterOk: false, expectStarterSyntaxError: false },
];
const starterFixtureProblems = [];
for (const fx of starterFixtures) {
  const r = runExercise({
    starter: fx.starter,
    tests: 'check(f(), 1, "one");',
    solution: 'function f() { return 1; }',
  });
  if (r.starterOk !== fx.expectStarterOk) {
    starterFixtureProblems.push(`starter fixture "${fx.name}": expected starterOk=${fx.expectStarterOk}, got ${r.starterOk} (starterError=${r.starterError ?? 'null'}, starterSyntaxError=${r.starterSyntaxError ?? 'null'})`);
  }
  if ((r.starterSyntaxError !== null) !== fx.expectStarterSyntaxError) {
    starterFixtureProblems.push(`starter fixture "${fx.name}": expected starterSyntaxError ${fx.expectStarterSyntaxError ? 'set' : 'null'}, got ${r.starterSyntaxError ?? 'null'}`);
  }
}
problems.push(...starterFixtureProblems);
if (!starterFixtureProblems.length) console.log('ok   starter criterion: TODO throw and assertion failure pass; syntax error, passing starter, non-TODO throw and ReferenceError fail');

let totalExercises = 0, failedExercises = 0, totalQuizzes = 0, totalDrills = 0, totalFlash = 0;
let filesChecked = 0, agreementChecked = 0;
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
    filesChecked++;
    const lesson = parseLesson(raw, track);
    // Parser-agreement over the full corpus: re-parsing the same bytes with
    // a leading BOM must yield a deep-identical Lesson. (Both parses use the
    // shared lessonFormat.ts, so this pins BOM handling on real content,
    // not just on the synthetic fixture above.)
    agreementChecked++;
    if (JSON.stringify(lesson) !== JSON.stringify(parseLesson('\uFEFF' + raw, track))) {
      problems.push(`${track}/${f}: BOM-prefixed parse differs from plain parse`);
    }
    // Shared parser falls back to id=track when no @@lesson id is present,
    // so check the (BOM-stripped) source rather than the fallback value.
    if (!/^@@lesson\s+\S/m.test(raw.replace(/^\uFEFF+/, ''))) problems.push(`${track}/${f}: no @@lesson id`);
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
      const { results, solutionOk, solutionError, starterOk, starterSyntaxError, starterError } = runExercise(ex);
      if (!solutionOk) {
        failedExercises++;
        const failed = results.filter(r => !r.ok);
        problems.push(`${lesson.id} EX "${ex.title}": solution ${solutionError ? 'ERROR: ' + solutionError : `fails ${failed.length}/${results.length}: ` + failed.map(f => f.label).join('; ')}`);
      }
      if (starterSyntaxError) {
        problems.push(`${lesson.id} EX "${ex.title}": STARTER syntax error: ${starterSyntaxError} (a syntax error is not a correctly failing starter)`);
      } else if (!starterOk) {
        problems.push(starterError
          ? `${lesson.id} EX "${ex.title}": STARTER throws non-TODO error "${starterError}" with no failing assertion (must throw a TODO-style error or fail an assertion)`
          : `${lesson.id} EX "${ex.title}": STARTER passes tests (must fail)`);
      }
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

if (agreementChecked !== filesChecked) {
  problems.push(`parser-agreement: BOM re-parse checked for ${agreementChecked}/${filesChecked} lesson files`);
} else {
  console.log(`parser-agreement: ${agreementChecked} lessons parsed by shared lessonFormat.ts; BOM-prefixed parse deep-identical for all ${agreementChecked}`);
}

console.log(`\n${lessonIds.size} lessons | ${totalQuizzes} quizzes | ${totalDrills} drills | ${totalFlash} flashcards | ${totalExercises} exercises`);
if (problems.length) {
  console.log(`\n${problems.length} PROBLEM(S):`);
  for (const p of problems) console.log('  -', p);
  process.exit(1);
} else {
  console.log('\nALL CHECKS PASSED');
}
