// Snapshot-derived complianceScan negative tests (P3-01 / P6-02, QA §3 N1–N7).
//
// With a correct gate a violating snapshot is UNREACHABLE through the public
// API — EU unconsented fires, GPC fires and consented-but-BLOCKED entries
// only exist when the gate is broken. So this script proves honesty in two
// ways:
//
//   A. Base cases on the shipped engine: the snapshot and the scan agree
//      (N1, N2, N4, N6, N7) — including the JP notice check failing with no
//      notice and passing with one.
//   B. Forced-snapshot fixtures: scratch copies of src/engine.ts (in a temp
//      dir, never the repo) whose snapshotNetwork status for the Meta pixel
//      is forced to the violating value. The scan must FAIL on each. If a
//      scan check were ever reverted to a tautology (|| true, unconditional
//      PASS, or a ctx-flag read), a forced fixture would pass and this
//      script would go red — that is the regression P3-01 removed.
//
// Usage: node scripts/verify-scan-negatives.mjs
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const enginePath = join(REPO, 'src', 'engine.ts');
const engineSource = readFileSync(enginePath, 'utf8');

// Load an engine source string via Node type-stripping, falling back to
// transpiling with the repo's typescript devDependency (same pattern as
// scripts/verify-engine-gating.mjs). Each load gets its own temp dir so
// forced fixtures never collide in the module cache.
async function loadEngineSource(source, tag) {
  const dir = mkdtempSync(join(tmpdir(), `consentlab-scan-${tag}-`));
  try {
    const tsFile = join(dir, 'engine.ts');
    writeFileSync(tsFile, source);
    try {
      return await import(pathToFileURL(tsFile).href);
    } catch {
      const require = createRequire(import.meta.url);
      const ts = require('typescript');
      const out = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      const jsFile = join(dir, 'engine.mjs');
      writeFileSync(jsFile, out);
      return await import(pathToFileURL(jsFile).href);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const failures = [];
function check(name, actual, expected) {
  const ok = actual === expected;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${actual}`);
  if (!ok) failures.push(name);
}

const ALL = { functional: true, analytics: true, marketing: true };
const receipt = (version, categories = ALL, consentId = 'cnsl_test_12345678') => ({
  categories, version, timestamp: Date.now(), consentId,
});
const ctx = (region, gpc, consent, extra = {}) => ({
  region, gpc, consent,
  policyVersion: POLICY_VERSION_START, lab2Draft: '', lab7Done: true, ...extra,
});
const entry = (engine, snap, host) => snap.find((n) => n.host === host);
const regimeCheck = (scan) => scan[0];
// §2 only: the US regime check also labels a GPC fire "FAIL: GPC signaled…"
// (ending "in the US"), so match §2's own wording, not the prefix.
const gpcCheck = (scan) =>
  scan.find((c) => c.label.startsWith('PASS: GPC signal honored') || c.label.includes('still fires!'));
const jpExternalCheck = (scan) =>
  scan.find((c) => c.label.includes('外部送信規律') && !c.label.startsWith('INFO'));
const art31Check = (scan) => scan.find((c) => c.label.includes('Art. 31'));
const consentIdCheck = (scan) => scan.find((c) => c.label.includes('unique consentId'));

// --- Base cases on the shipped engine -------------------------------------
const engine = await loadEngineSource(engineSource, 'base');
const { snapshotNetwork, complianceScan, POLICY_VERSION_START } = engine;

// N1: EU, marketing, no consent -> snapshot BLOCKED, scan passes.
{
  const snap = snapshotNetwork('EU', false, null, { policyVersion: POLICY_VERSION_START });
  check('N1 snapshot fb BLOCKED (EU, no consent)', entry(engine, snap, 'connect.facebook.net')?.status, 'BLOCKED');
  const scan = complianceScan(ctx('EU', false, null));
  check('N1 regime check passes', regimeCheck(scan)?.ok, true);
  check('N1 regime label is PASS', regimeCheck(scan)?.label.startsWith('PASS:'), true);
}

// N2: EU, active consent -> snapshot FIRED, scan passes (inverse check
// must not false-fail a legitimately consented tracker).
{
  const snap = snapshotNetwork('EU', false, receipt(POLICY_VERSION_START), { policyVersion: POLICY_VERSION_START });
  check('N2 snapshot fb FIRED (EU, consent)', entry(engine, snap, 'connect.facebook.net')?.status, 'FIRED');
  check('N2 snapshot ga FIRED (EU, consent)', entry(engine, snap, 'google-analytics.com')?.status, 'FIRED');
  const scan = complianceScan(ctx('EU', false, receipt(POLICY_VERSION_START)));
  check('N2 regime check passes', regimeCheck(scan)?.ok, true);
}

// N2 (partial): denied analytics is BLOCKED, consented marketing FIRED,
// and the inverse check still passes.
{
  const partial = receipt(POLICY_VERSION_START, { functional: true, analytics: false, marketing: true });
  const snap = snapshotNetwork('EU', false, partial, { policyVersion: POLICY_VERSION_START });
  check('N2-partial snapshot ga BLOCKED', entry(engine, snap, 'google-analytics.com')?.status, 'BLOCKED');
  check('N2-partial snapshot fb FIRED', entry(engine, snap, 'connect.facebook.net')?.status, 'FIRED');
  const scan = complianceScan(ctx('EU', false, partial));
  check('N2-partial regime check passes', regimeCheck(scan)?.ok, true);
}

// N4: US, GPC on, no consent -> snapshot BLOCKED, scan passes.
{
  const snap = snapshotNetwork('US', true, null, { policyVersion: POLICY_VERSION_START });
  check('N4 snapshot fb BLOCKED (US, GPC)', entry(engine, snap, 'connect.facebook.net')?.status, 'BLOCKED');
  const scan = complianceScan(ctx('US', true, null));
  check('N4 regime check passes', regimeCheck(scan)?.ok, true);
  check('N4 GPC check passes', gpcCheck(scan)?.ok, true);
}

// N4 (consented): GPC still outranks a full consent in the US.
{
  const scan = complianceScan(ctx('US', true, receipt(POLICY_VERSION_START)));
  check('N4-consented regime check passes', regimeCheck(scan)?.ok, true);
  check('N4-consented GPC check passes', gpcCheck(scan)?.ok, true);
}

// US opt-out default: firing with no consent and no GPC is lawful.
{
  const snap = snapshotNetwork('US', false, null, { policyVersion: POLICY_VERSION_START });
  check('US default snapshot fb FIRED', entry(engine, snap, 'connect.facebook.net')?.status, 'FIRED');
  check('US default regime check passes', regimeCheck(complianceScan(ctx('US', false, null)))?.ok, true);
}

// N6: JP, external send, no notice published -> scan FAILS from the
// snapshot's violation marking; with a notice it passes.
{
  const snap = snapshotNetwork('JP', false, null, { policyVersion: POLICY_VERSION_START, noticePublished: false });
  check('N6 snapshot ga FIRED (JP, no notice)', entry(engine, snap, 'google-analytics.com')?.status, 'FIRED');
  const scan = complianceScan(ctx('JP', false, null, { noticePublished: false }));
  check('N6 JP external-send check fails', jpExternalCheck(scan)?.ok, false);
  check('N6 JP external-send label is FAIL', jpExternalCheck(scan)?.label.startsWith('FAIL:'), true);
  const noticed = complianceScan(ctx('JP', false, null, { noticePublished: true }));
  check('N6-notice JP external-send check passes', jpExternalCheck(noticed)?.ok, true);
}

// N7: JP Art. 31 matching — BLOCKED without consent, FIRED with it.
{
  const snap = snapshotNetwork('JP', false, null, { policyVersion: POLICY_VERSION_START, adMatching: true });
  check('N7 snapshot fb BLOCKED (JP, matching, no consent)', entry(engine, snap, 'connect.facebook.net')?.status, 'BLOCKED');
  const scan = complianceScan(ctx('JP', false, null, { adMatching: true }));
  check('N7 Art. 31 check passes (blocked until consent)', art31Check(scan)?.ok, true);
}
{
  const snap = snapshotNetwork('JP', false, receipt(POLICY_VERSION_START), { policyVersion: POLICY_VERSION_START, adMatching: true });
  check('N7 snapshot fb FIRED (JP, matching, consent)', entry(engine, snap, 'connect.facebook.net')?.status, 'FIRED');
  const scan = complianceScan(ctx('JP', false, receipt(POLICY_VERSION_START), { adMatching: true }));
  check('N7-consent Art. 31 check passes', art31Check(scan)?.ok, true);
}
// Without the matching lever there is no Art. 31 check, and GPC is inert
// in Japan: the send runs notice-first.
{
  const scan = complianceScan(ctx('JP', false, null, { noticePublished: true }));
  check('N7 no Art. 31 check without adMatching', art31Check(scan), undefined);
  const gpcSnap = snapshotNetwork('JP', true, null, { policyVersion: POLICY_VERSION_START });
  check('N7 GPC inert in JP (fb FIRED)', entry(engine, gpcSnap, 'connect.facebook.net')?.status, 'FIRED');
  const gpcScan = complianceScan(ctx('JP', true, null, { noticePublished: true }));
  check('N7 GPC check is INFO in JP', gpcScan.some((c) => c.label.startsWith('INFO: GPC is a US signal')), true);
}

// Consent receipt without a unique consentId fails (the old always-PASS
// bug from P3-01).
{
  const scan = complianceScan(ctx('EU', false, receipt(POLICY_VERSION_START, ALL, 'short')));
  check('consentId check fails for short id', consentIdCheck(scan)?.ok, false);
  const good = complianceScan(ctx('EU', false, receipt(POLICY_VERSION_START)));
  check('consentId check passes for valid id', consentIdCheck(good)?.ok, true);
}

// --- Forced-snapshot fixtures (N3, N5, and the other snapshot reads) ------
const STATUS_ANCHOR = 'const status = trackerStatus(t, region, gpc, consent, adMatching, policyVersion)';

const forcedFixtures = [
  {
    name: 'N3 forced: consented EU marketing BLOCKED',
    cond: `region === 'EU' && t.id === 'fb'`, forced: 'BLOCKED',
    make: () => ctx('EU', false, receipt(POLICY_VERSION_START)),
    expectSnapshot: 'BLOCKED', check: regimeCheck, expectFail: true,
  },
  {
    name: 'forced: unconsented EU marketing FIRED',
    cond: `region === 'EU' && t.id === 'fb'`, forced: 'FIRED',
    make: () => ctx('EU', false, null),
    expectSnapshot: 'FIRED', check: regimeCheck, expectFail: true,
  },
  {
    name: 'N5 forced: US GPC marketing FIRED',
    cond: `region === 'US' && gpc && t.id === 'fb'`, forced: 'FIRED',
    make: () => ctx('US', true, null),
    expectSnapshot: 'FIRED', check: regimeCheck, expectFail: true, alsoGpc: true,
  },
  {
    name: 'forced: US consent-denied marketing FIRED',
    cond: `region === 'US' && t.id === 'fb' && active && !active.categories.marketing`, forced: 'FIRED',
    make: () => ctx('US', false, receipt(POLICY_VERSION_START, { functional: true, analytics: true, marketing: false })),
    expectSnapshot: 'FIRED', check: regimeCheck, expectFail: true,
  },
  {
    name: 'forced: JP Art. 31 FIRED without consent',
    cond: `region === 'JP' && adMatching && t.id === 'fb'`, forced: 'FIRED',
    make: () => ctx('JP', false, null, { adMatching: true, noticePublished: true }),
    expectSnapshot: 'FIRED', check: art31Check, expectFail: true,
  },
  {
    name: 'forced: JP Art. 31 BLOCKED despite consent',
    cond: `region === 'JP' && adMatching && t.id === 'fb'`, forced: 'BLOCKED',
    make: () => ctx('JP', false, receipt(POLICY_VERSION_START), { adMatching: true, noticePublished: true }),
    expectSnapshot: 'BLOCKED', check: art31Check, expectFail: true,
  },
];

for (const [i, fx] of forcedFixtures.entries()) {
  if (!engineSource.includes(STATUS_ANCHOR)) {
    check(`${fx.name}: snapshotNetwork status anchor present`, false, true);
    continue;
  }
  const forcedSource = engineSource.replace(
    STATUS_ANCHOR,
    `const status = (${fx.cond}) ? '${fx.forced}' : trackerStatus(t, region, gpc, consent, adMatching, policyVersion)`,
  );
  check(`${fx.name}: fixture actually rewrites the source`, forcedSource !== engineSource, true);
  try {
    const forced = await loadEngineSource(forcedSource, `forced-${i}`);
    const c = fx.make();
    const snap = forced.snapshotNetwork(c.region, c.gpc, c.consent, {
      policyVersion: c.policyVersion, noticePublished: c.noticePublished, adMatching: c.adMatching,
    });
    check(`${fx.name}: fixture snapshot fb`, entry(forced, snap, 'connect.facebook.net')?.status, fx.expectSnapshot);
    const scan = forced.complianceScan(c);
    const result = fx.check(scan);
    check(`${fx.name}: scan check fails`, result?.ok, false);
    check(`${fx.name}: failure label is FAIL:`, result?.label.startsWith('FAIL:'), true);
    if (fx.alsoGpc) check(`${fx.name}: GPC check also fails`, gpcCheck(scan)?.ok, false);
  } catch (e) {
    check(`${fx.name}: forced fixture loads and runs (${e.message})`, false, true);
  }
}

if (failures.length) {
  console.log(`\n${failures.length} FAILURE(S): ${failures.join('; ')}`);
  process.exit(1);
}
console.log('\nALL SCAN NEGATIVE CHECKS PASSED');
