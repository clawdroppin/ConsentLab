// Grades the SHIPPED Lab 14 code — no second copy.
// Imports LAB14_STARTER / LAB14_SOLUTION / verifyLab14 / LAB14_SCENARIOS /
// LAB14_TRAP_FLOW from src/content/lab14.ts, the same module labs.tsx
// ships to the app, and grades the shipped solution + starter with the
// shipped verifier. Editing Lab 14 in lab14.ts changes what verify
// grades; there is no duplicated scenario table or solution to forget.
// The module is pure TypeScript (type-only import), loaded via Node's
// type-stripping with a typescript-transpile fallback for older Node —
// the same pattern as scripts/verify-engine-gating.mjs.
// Usage: node scripts/verify-lab14.mjs
import { readFileSync, mkdtempSync, writeFileSync, rmSync, readdirSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const lab14Path = join(REPO, 'src', 'content', 'lab14.ts');

let lab14;
try {
  lab14 = await import(pathToFileURL(lab14Path).href);
} catch (e) {
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const out = ts.transpileModule(readFileSync(lab14Path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = mkdtempSync(join(tmpdir(), 'consentlab-lab14-'));
  try {
    const file = join(dir, 'lab14.mjs');
    writeFileSync(file, out);
    lab14 = await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const { verifyLab14, LAB14_STARTER, LAB14_SOLUTION, LAB14_SCENARIOS, LAB14_TRAP_FLOW } = lab14;

const failures = [];
function check(name, actual, expected) {
  const ok = actual === expected;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${actual}`);
  if (!ok) failures.push(name);
}

// The scenario table itself is the contract: seven scenarios, GA trap first
// (plain external send → notice, not consent), and the domestic Art. 31 trap.
check('scenario count', LAB14_SCENARIOS.length, 7);
check('GA trap scenario expects notice', LAB14_SCENARIOS[0]?.expect, 'notice');
check('GA trap scenario is a plain external send', JSON.stringify(LAB14_SCENARIOS[0]?.flow), JSON.stringify({ isExternalSend: true, essential: false }));
check('domestic trap flow is matching, not foreign/personal', JSON.stringify(LAB14_TRAP_FLOW), JSON.stringify({ recipientMatches: true, isPersonalData: false, toForeign: false, isExternalSend: true, essential: false }));
check('shipped starter defines decideJP', typeof LAB14_STARTER, 'string');
check('shipped solution defines decideJP', LAB14_SOLUTION.includes('function decideJP'), true);

for (const [name, code, expectPass] of [['SOLUTION', LAB14_SOLUTION, true], ['STARTER', LAB14_STARTER, false]]) {
  const checks = verifyLab14(code);
  check(`${name}: check count (7 scenarios + trap)`, checks.length, 8);
  const passed = checks.filter((c) => c.ok).length;
  const allPass = passed === checks.length;
  const verdict = allPass === expectPass ? 'OK' : '!! MISMATCH !!';
  console.log(`${name}: ${passed}/${checks.length} passing -> ${allPass ? 'ALL PASS' : 'HAS FAILURES'}  [expected ${expectPass ? 'ALL PASS' : 'HAS FAILURES'}]  ${verdict}`);
  if (!allPass) checks.forEach((c) => { if (!c.ok) console.log('   FAIL:', c.label); });
  if (allPass !== expectPass) failures.push(name);
}

// --- Drift guard (P6-02) ---------------------------------------------------
// P3-03 used extraction, so there is no second copy to diff — but that only
// holds while labs.tsx and this verifier keep importing the shared module.
// Fail if either side grows its own copy of the starter/solution/scenarios.
const labsSrc = readFileSync(join(REPO, 'src', 'content', 'labs.tsx'), 'utf8');
check('labs.tsx imports Lab 14 from ./lab14', labsSrc.includes("import { LAB14_STARTER, LAB14_SOLUTION, verifyLab14 } from './lab14'"), true);
check('labs.tsx ships the shared starter', labsSrc.includes('lab14: LAB14_STARTER,'), true);
check('labs.tsx ships the shared solution', labsSrc.includes('lab14: LAB14_SOLUTION,'), true);
check('labs.tsx grades with the shared verifier', labsSrc.includes('verify: verifyLab14,'), true);
check('labs.tsx has no inline decideJP copy', labsSrc.includes('function decideJP'), false);
check('labs.tsx has no duplicated scenario table', labsSrc.includes('LAB14_SCENARIOS') || labsSrc.includes('LAB14_TRAP_FLOW'), false);

const srcFiles = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mjs)$/.test(e.name)) srcFiles.push(p);
  }
})(join(REPO, 'src'));
const definitionsOutsideLab14 = srcFiles
  .filter((p) => !p.endsWith(join('content', 'lab14.ts')) && !p.endsWith(join('content', 'lab14.tsx')))
  .filter((p) => /export const LAB14_(STARTER|SOLUTION|SCENARIOS)/.test(readFileSync(p, 'utf8')));
check('no Lab 14 definitions outside src/content/lab14.ts', definitionsOutsideLab14.length, 0);

if (failures.length) {
  console.log(`\n${failures.length} FAILURE(S): ${failures.join('; ')}`);
  process.exit(1);
}
console.log('\nALL LAB 14 CHECKS PASSED');
