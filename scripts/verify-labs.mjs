// Guard for the shipped labs, capstones and review bank — no second copy.
// Bundles src/content/labs.tsx + src/content/projects.tsx + src/content/review.tsx
// with esbuild (stubbing the two UI-only components), then grades the shipped
// starter/solution strings with each item's own shipped verify():
//   - every solution must pass ALL of its checks
//   - every starter must FAIL at least one check — and fail by assertion
//     (or a TODO-style throw surfaced as a failed check), NOT by a syntax
//     error: JS starters are compile-checked with `new Function` and JSON
//     starters with JSON.parse, separately from running verify()
//   - review.tsx must ship exactly f1..f68 / q1..q60, each quiz with a valid
//     single answer index over distinct options, every item with a
//     non-empty explanation, and no duplicated card text
// Lab numbering: the shipped LABS registry is lab1..lab14 (14 labs; Lab 14
// is deep-graded by verify-lab14.mjs, but is also graded here through its
// own verify()). There is no lab15 in the registry — coverage is asserted
// against the contiguous 1..14 index sequence actually shipped, not a
// hardcoded list that could silently miss a renumbered lab.
// scripts/verify-labs-projects.mjs separately checks hint tiering; this
// script does not duplicate that check.
// Usage: node scripts/verify-labs.mjs  (wired into npm run verify)
import { createRequire } from 'module';
import { mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(REPO, 'package.json'));
const { build } = require('esbuild');

const dir = mkdtempSync(join(tmpdir(), 'consentlab-verify-labs-'));
const entry = join(dir, 'entry.mjs');
const bundle = join(dir, 'bundle.mjs');
try {
  writeFileSync(entry, `
import { LABS, getStarter, getSolution } from ${JSON.stringify(join(REPO, 'src', 'content', 'labs.tsx'))};
import { PROJECTS, getProjectStarter, getProjectSolution } from ${JSON.stringify(join(REPO, 'src', 'content', 'projects.tsx'))};
import { FLASHCARDS, QUIZ } from ${JSON.stringify(join(REPO, 'src', 'content', 'review.tsx'))};
const out = { LABS, getStarter, getSolution, PROJECTS, getProjectStarter, getProjectSolution, FLASHCARDS, QUIZ };
export default out;
`);
  const stubPlugin = {
    name: 'stub-ui',
    setup(api) {
      api.onResolve({ filter: /components\/(CodeEditor|Checkpoint)$/ }, (args) => ({ path: args.path, namespace: 'stub' }));
      api.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
        contents: `export default function Stub() { return null; }\nexport function Checkpoint() { return null; }\n`,
        loader: 'js',
      }));
    },
  };
  await build({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'esm',
    jsx: 'automatic', outfile: bundle, plugins: [stubPlugin], logLevel: 'silent',
  });
  const { default: mod } = await import(pathToFileURL(bundle).href);
  const { LABS, getStarter, getSolution, PROJECTS, getProjectStarter, getProjectSolution, FLASHCARDS, QUIZ } = mod;

  const failures = [];
  const check = (name, actual, expected) => {
    const ok = actual === expected;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${actual}`);
    if (!ok) failures.push(name);
  };

  // --- Starter syntax criterion -------------------------------------------
  // Compile-check a starter WITHOUT executing it. A syntax error is a
  // broken starter, not a correctly failing one (same distinction as
  // verify-all-lessons.mjs). HTML drafts have no syntax to break.
  const JSON_DRAFTS = new Set(['lab1', 'lab11', 'proj4']);
  const HTML_DRAFTS = new Set(['lab2', 'proj2']);
  const draftKind = (id) => (JSON_DRAFTS.has(id) ? 'json' : HTML_DRAFTS.has(id) ? 'html' : 'js');
  function syntaxProblem(kind, code) {
    if (kind === 'html') return null;
    try {
      if (kind === 'json') JSON.parse(code);
      else new Function(`"use strict";\n${code}`); // construction only: parse, do not run
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }
  // Pin the criterion itself against synthetic drafts, so a regression that
  // again accepts a syntax-broken starter as "failing" fails here.
  const syntaxFixtures = [
    { name: 'valid JS', kind: 'js', code: 'function f() { return 1; }', expectProblem: false },
    { name: 'broken JS', kind: 'js', code: 'function f( { return 1; }', expectProblem: true },
    { name: 'valid JSON', kind: 'json', code: '{"a": 1}', expectProblem: false },
    { name: 'broken JSON', kind: 'json', code: '{"a": }', expectProblem: true },
    { name: 'HTML', kind: 'html', code: '<div><button>Accept</button>', expectProblem: false },
  ];
  for (const fx of syntaxFixtures) {
    const hasProblem = syntaxProblem(fx.kind, fx.code) !== null;
    check(`syntax fixture "${fx.name}"`, hasProblem, fx.expectProblem);
  }

  function runVerify(item, draft, role) {
    try {
      const checks = item.verify(draft);
      if (!Array.isArray(checks) || checks.length === 0) {
        failures.push(`${role} ${item.id}: verify returned no checks`);
        return null;
      }
      if (checks.some((c) => typeof c?.ok !== 'boolean' || typeof c?.label !== 'string')) {
        failures.push(`${role} ${item.id}: verify returned a malformed check`);
        return null;
      }
      return checks;
    } catch (e) {
      failures.push(`${role} ${item.id}: verify threw: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }

  function gradeItem(kindLabel, item, starter, solution) {
    const kind = draftKind(item.id);
    const solChecks = runVerify(item, solution, `${kindLabel} solution`);
    if (solChecks) {
      const passed = solChecks.filter((c) => c.ok).length;
      console.log(`${kindLabel} ${item.id}: solution ${passed}/${solChecks.length} ${passed === solChecks.length ? 'PASS' : 'FAIL'}`);
      if (passed !== solChecks.length) {
        failures.push(`${kindLabel} ${item.id} solution`);
        solChecks.filter((c) => !c.ok).forEach((c) => console.log('   SOLUTION FAIL:', c.label));
      }
      const solSyntax = syntaxProblem(kind, solution);
      if (solSyntax) failures.push(`${kindLabel} ${item.id} solution has a syntax error: ${solSyntax}`);
    }
    const staChecks = runVerify(item, starter, `${kindLabel} starter`);
    if (staChecks) {
      const passed = staChecks.filter((c) => c.ok).length;
      const allPass = passed === staChecks.length;
      console.log(`${kindLabel} ${item.id}: starter ${passed}/${staChecks.length} ${allPass ? '!! ALL PASS (BAD) !!' : 'fails as expected'}`);
      if (allPass) failures.push(`${kindLabel} ${item.id} starter passes everything`);
      const staSyntax = syntaxProblem(kind, starter);
      if (staSyntax) failures.push(`${kindLabel} ${item.id} starter has a syntax error (not a correctly failing starter): ${staSyntax}`);
      if (!staSyntax && !allPass) {
        // A failing check here is an assertion failure (or a TODO-style
        // throw captured by the verifier) in parseable code — the only
        // acceptable way for a starter to fail.
        console.log(`   ${kindLabel} ${item.id} starter: failing by assertion/TODO in parseable ${kind} (no syntax error)`);
      }
    }
    if (!starter || !solution) failures.push(`${kindLabel} ${item.id}: empty starter or solution`);
    if (starter === solution) failures.push(`${kindLabel} ${item.id}: starter is identical to solution`);
  }

  // --- Labs ---------------------------------------------------------------
  check('lab count', LABS.length, 14);
  check('lab ids are lab1..lab14', JSON.stringify(LABS.map((l) => l.id)) === JSON.stringify(Array.from({ length: 14 }, (_, i) => `lab${i + 1}`)), true);
  check('lab indexes are 1..14', JSON.stringify(LABS.map((l) => l.index)) === JSON.stringify(Array.from({ length: 14 }, (_, i) => i + 1)), true);
  for (const lab of LABS) {
    check(`lab ${lab.id} starter getter agrees with shipped starter`, getStarter(lab.id) === lab.starter, true);
    check(`lab ${lab.id} solution getter agrees with shipped solution`, getSolution(lab.id) === lab.solution, true);
    gradeItem('lab', lab, lab.starter, lab.solution);
  }

  // --- Capstones ----------------------------------------------------------
  check('project count', PROJECTS.length, 5);
  check('project ids are proj1..proj5', JSON.stringify(PROJECTS.map((p) => p.id)) === JSON.stringify(['proj1', 'proj2', 'proj3', 'proj4', 'proj5']), true);
  check('project indexes are 1..5', JSON.stringify(PROJECTS.map((p) => p.index)) === JSON.stringify([1, 2, 3, 4, 5]), true);
  for (const proj of PROJECTS) {
    check(`project ${proj.id} starter getter agrees with shipped starter`, getProjectStarter(proj.id) === proj.starter, true);
    check(`project ${proj.id} solution getter agrees with shipped solution`, getProjectSolution(proj.id) === proj.solution, true);
    gradeItem('project', proj, proj.starter, proj.solution);
  }

  // --- Review bank --------------------------------------------------------
  const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  check('flashcard count', FLASHCARDS.length, 68);
  check('flashcard ids are f1..f68', JSON.stringify(FLASHCARDS.map((c) => c.id)) === JSON.stringify(Array.from({ length: 68 }, (_, i) => `f${i + 1}`)), true);
  check('quiz count', QUIZ.length, 60);
  check('quiz ids are q1..q60', JSON.stringify(QUIZ.map((q) => q.id)) === JSON.stringify(Array.from({ length: 60 }, (_, i) => `q${i + 1}`)), true);

  const seenFronts = new Map();
  const seenBacks = new Map();
  for (const card of FLASHCARDS) {
    if (!card.front?.trim() || !card.back?.trim() || !card.topic?.trim()) {
      failures.push(`flashcard ${card.id}: empty front/back/topic`);
    }
    for (const [seen, text, what] of [[seenFronts, card.front, 'front'], [seenBacks, card.back, 'back']]) {
      const key = norm(text);
      if (!key) continue;
      if (seen.has(key)) failures.push(`duplicate flashcard ${what} text: ${card.id} repeats ${seen.get(key)}`);
      else seen.set(key, card.id);
    }
  }
  for (const q of QUIZ) {
    if (!q.q?.trim() || !q.why?.trim() || !q.topic?.trim()) {
      failures.push(`quiz ${q.id}: empty question/explanation (why)/topic`);
    }
    if (!Array.isArray(q.options) || q.options.length < 2) {
      failures.push(`quiz ${q.id}: needs at least 2 options`);
      continue;
    }
    // One correct answer: the single `answer` index must name exactly one
    // option (in range), over distinct option texts.
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
      failures.push(`quiz ${q.id}: answer index ${JSON.stringify(q.answer)} is not a valid single option index`);
    }
    if (q.options.some((o) => typeof o !== 'string' || !o.trim())) {
      failures.push(`quiz ${q.id}: empty option text`);
    }
    const seenOpts = new Set();
    for (const o of q.options) {
      if (seenOpts.has(norm(o))) failures.push(`quiz ${q.id}: duplicate option text "${o}"`);
      seenOpts.add(norm(o));
    }
  }

  if (failures.length) {
    console.log(`\n${failures.length} FAILURE(S): ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('\nALL LABS, PROJECTS AND REVIEW CHECKS PASSED');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
