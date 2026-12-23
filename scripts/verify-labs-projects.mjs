// Grades the SHIPPED labs (14) and capstones (5) — no second copy.
// Bundles src/content/labs.tsx + src/content/projects.tsx with esbuild
// (stubbing the two UI-only components), then grades every shipped
// solution and starter with the shipped verifier:
//   - every solution must pass ALL of its checks
//   - every starter must FAIL at least one check
//   - every hint must be a tiered array (nudge → direction → near-solution)
// Usage: node scripts/verify-labs-projects.mjs  (wired into npm run verify)
import { createRequire } from 'module';
import { mkdtempSync, writeFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(REPO, 'package.json'));
const { build } = require('esbuild');

const dir = mkdtempSync(join(tmpdir(), 'consentlab-labs-projects-'));
const entry = join(dir, 'entry.mjs');
const bundle = join(dir, 'bundle.mjs');
try {
  writeFileSync(entry, `
import { LABS, getStarter, getSolution } from ${JSON.stringify(join(REPO, 'src', 'content', 'labs.tsx'))};
import { PROJECTS, getProjectStarter, getProjectSolution } from ${JSON.stringify(join(REPO, 'src', 'content', 'projects.tsx'))};
const out = { LABS, getStarter, getSolution, PROJECTS, getProjectStarter, getProjectSolution };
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
  const { LABS, getStarter, getSolution, PROJECTS, getProjectStarter, getProjectSolution } = mod;

  const failures = [];
  const check = (name, actual, expected) => {
    const ok = actual === expected;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${actual}`);
    if (!ok) failures.push(name);
  };
  check('lab count', LABS.length, 14);
  check('project count', PROJECTS.length, 5);

  for (const [label, items, starterFn, solutionFn] of [
    ['lab', LABS, getStarter, getSolution],
    ['project', PROJECTS, getProjectStarter, getProjectSolution],
  ]) {
    for (const item of items) {
      const sol = item.verify(solutionFn(item.id));
      const sta = item.verify(starterFn(item.id));
      const solAll = sol.length > 0 && sol.every((c) => c.ok);
      const staAll = sta.length > 0 && sta.every((c) => c.ok);
      console.log(
        `${label} ${item.id}: solution ${sol.filter((c) => c.ok).length}/${sol.length} ${solAll ? 'PASS' : 'FAIL'} | ` +
        `starter ${sta.filter((c) => c.ok).length}/${sta.length} ${staAll ? '!! ALL PASS (BAD) !!' : 'fails as expected'}`,
      );
      if (!solAll) {
        failures.push(`${label} ${item.id} solution`);
        sol.filter((c) => !c.ok).forEach((c) => console.log('   SOLUTION FAIL:', c.label));
      }
      if (staAll) failures.push(`${label} ${item.id} starter passes everything`);
      const tiers = Array.isArray(item.hint) ? item.hint.filter((h) => typeof h === 'string' && h.trim()) : [];
      check(`${label} ${item.id} hint is tiered (>= 2 tiers)`, tiers.length >= 2, true);
    }
  }

  if (failures.length) {
    console.log(`\n${failures.length} FAILURE(S): ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('\nALL LABS + PROJECTS CHECKS PASSED');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
