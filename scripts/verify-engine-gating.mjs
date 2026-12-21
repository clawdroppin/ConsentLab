// Version-aware gating at the trackerStatus boundary (P3-02 / QA N8).
// Direct trackerStatus calls with a stale receipt must not gate a
// tracker: staleness is enforced inside the function via activeConsent,
// and omitting policyVersion enforces the POLICY_VERSION_START floor
// instead of silently disabling the check.
// Usage: node scripts/verify-engine-gating.mjs
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const enginePath = join(REPO, 'src', 'engine.ts');

// Prefer Node's type stripping (Node >= 23.6 / 22.18+); fall back to
// transpiling with the repo's typescript devDependency on older Node.
let engine;
try {
  engine = await import(pathToFileURL(enginePath).href);
} catch (e) {
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const out = ts.transpileModule(readFileSync(enginePath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = mkdtempSync(join(tmpdir(), 'consentlab-engine-'));
  try {
    const file = join(dir, 'engine.mjs');
    writeFileSync(file, out);
    engine = await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const { trackerStatus, snapshotNetwork, cookieJar, complianceScan, POLICY_VERSION_START, TRACKERS } = engine;
const byId = (id) => TRACKERS.find((t) => t.id === id);
const ALL = { functional: true, analytics: true, marketing: true };
const receipt = (version, categories = ALL) => ({
  categories, version, timestamp: Date.now(), consentId: 'cnsl_test_12345678',
});

const failures = [];
function check(name, actual, expected) {
  const ok = actual === expected;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${actual}`);
  if (!ok) failures.push(name);
}

// N8: direct call, stale receipt (v2) vs current policy v4 — EU must BLOCK.
check('N8 stale analytics EU (v2 vs v4)', trackerStatus(byId('ga'), 'EU', false, receipt(2), false, 4), 'BLOCKED');
check('N8 stale marketing EU (v3 vs v4)', trackerStatus(byId('fb'), 'EU', false, receipt(3), false, 4), 'BLOCKED');
// Active receipt at the current version still fires.
check('active analytics EU (v4 vs v4)', trackerStatus(byId('ga'), 'EU', false, receipt(4), false, 4), 'FIRED');
// Omitted policyVersion enforces the POLICY_VERSION_START floor, not 0.
check('default floor: receipt v2 (below start)', trackerStatus(byId('ga'), 'EU', false, receipt(2)), 'BLOCKED');
check('default floor: receipt at start fires', trackerStatus(byId('ga'), 'EU', false, receipt(POLICY_VERSION_START)), 'FIRED');
// Essential is exempt even with a stale receipt.
check('essential exempt with stale receipt', trackerStatus(byId('sid'), 'EU', false, receipt(1), false, 9), 'FIRED');
// Gate order preserved: no consent EU blocks, US fires; stale falls back to regime default.
check('no consent EU', trackerStatus(byId('ga'), 'EU', false, null), 'BLOCKED');
check('no consent US', trackerStatus(byId('ga'), 'US', false, null), 'FIRED');
check('stale US falls back to opt-out default', trackerStatus(byId('ga'), 'US', false, receipt(2), false, 4), 'FIRED');
check('GPC blocks marketing despite active consent', trackerStatus(byId('fb'), 'US', true, receipt(4), false, 4), 'BLOCKED');
// JP: stale receipt blocks only the Art. 31 matching branch; notice-first sends still run.
check('JP Art.31 stale marketing blocked', trackerStatus(byId('fb'), 'JP', false, receipt(2), true, 4), 'BLOCKED');
check('JP Art.31 active marketing fires', trackerStatus(byId('fb'), 'JP', false, receipt(4), true, 4), 'FIRED');
check('JP non-matching stale still fires (notice-first)', trackerStatus(byId('ga'), 'JP', false, receipt(2), false, 4), 'FIRED');
// Partial consent: denied category blocked even when the receipt is current.
check('active receipt, denied category blocked', trackerStatus(byId('ga'), 'EU', false, receipt(4, { functional: true, analytics: false, marketing: true }), false, 4), 'BLOCKED');

// snapshotNetwork / cookieJar pass the raw receipt through the same boundary.
const staleSnap = snapshotNetwork('EU', false, receipt(2), { policyVersion: 4 });
check('snapshotNetwork stale GA blocked', staleSnap.find((n) => n.host === 'google-analytics.com')?.status, 'BLOCKED');
check('snapshotNetwork stale note flags staleness', staleSnap.find((n) => n.host === 'google-analytics.com')?.note.includes('stale'), true);
const defaultSnap = snapshotNetwork('EU', false, receipt(2)); // no opts at all
check('snapshotNetwork default opts stale GA blocked', defaultSnap.find((n) => n.host === 'google-analytics.com')?.status, 'BLOCKED');
check('cookieJar stale has no GA cookie', cookieJar('EU', false, receipt(2), { policyVersion: 4 }).includes('_ga'), false);
check('cookieJar active has GA cookie', cookieJar('EU', false, receipt(4), { policyVersion: 4 }).includes('_ga'), true);

// complianceScan still flags the stale receipt itself as a freshness failure.
const scan = complianceScan({ region: 'EU', gpc: false, consent: receipt(2), policyVersion: 4, lab2Draft: '', lab7Done: true });
check('scan flags stale receipt version', scan.some((c) => !c.ok && c.label.includes('stored consent is for policy')), true);

if (failures.length) {
  console.log(`\n${failures.length} FAILURE(S): ${failures.join('; ')}`);
  process.exit(1);
}
console.log('\nALL GATING CHECKS PASSED');
