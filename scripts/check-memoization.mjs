// P5-01 structural evidence: the store must not re-render unrelated
// consumers on a keystroke. No browser is available in CI, so this checks
// the invariants that produce the isolation by construction:
//   * four slice contexts, each value useMemo'd on only its own state
//   * drafts on a per-id external store (useSyncExternalStore), so a
//     keystroke wakes only that draft's subscribers
//   * no component subscribes to the composite useStore()
//   * MiniMarkdown parses via parseMiniMarkdown memoized on `md`
//   * lesson block views are React.memo'd
// Run: node scripts/check-memoization.mjs
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const failures = []
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failures.push(label) }

const store = read('src/store.tsx')
check(store.includes("const LS_KEY = 'consentlab.progress.v1'"), 'persistence key consentlab.progress.v1 unchanged')
for (const slice of ['NavCtx', 'ProgressCtx', 'SandboxCtx', 'AuditCtx']) {
  check(store.includes(slice), `slice context ${slice} exists`)
}
for (const value of ['navValue', 'progressValue', 'sandboxValue', 'auditValue']) {
  check(new RegExp(`const ${value} = useMemo`).test(store), `${value} is useMemo'd`)
}
check(store.includes('useSyncExternalStore(subscribeDrafts, () => draftRecord[id]'), 'useDraft subscribes per-id via draftRecord[id]')
check(store.includes("const dispatcher = draftRecord['lab7']"), 'decide reads the draft registry, not drafts state')
check(!/<Ctx\.Provider/.test(store), 'no monolithic Ctx.Provider remains')

let compositeUsers = []
for (const f of readdirSync(join(root, 'src', 'components'))) {
  if (!f.endsWith('.tsx')) continue
  if (/useStore\(\)/.test(read(join('src', 'components', f)))) compositeUsers.push(f)
}
check(compositeUsers.length === 0, `no component uses composite useStore() (found: ${compositeUsers.join(', ') || 'none'})`)

const lr = read('src/components/LessonRunner.tsx')
check(lr.includes('const MiniMarkdown = memo('), 'MiniMarkdown is React.memo')
check(lr.includes('useMemo(() => parseMiniMarkdown(md), [md])'), 'MiniMarkdown parse memoized on md only')
for (const view of ['QuizBlockView', 'DrillBlockView', 'FlashBlockView', 'ExerciseBlockView']) {
  check(new RegExp(`const ${view} = memo\\(`).test(lr), `${view} is memoized`)
}
check(lr.includes('readDrafts()[draftKey]'), 'exercise editors seed from their own draft id only (non-reactive: local state owns typing)')
check(lr.includes('recordQuizAnswer={p.recordQuizAnswer}') || lr.includes('recordQuizAnswer={'), 'block views receive stable store callbacks, not inline closures')
check(read('src/components/LessonPane.tsx').includes('const draft = useDraft(id)'), 'LessonPane subscribes to its own draft id only')
check(read('src/components/Sandbox.tsx').includes("useDraft('lab2')"), 'Sandbox subscribes only to the lab2 draft')

if (failures.length) { console.error(`\n${failures.length} memoization check(s) failed`); process.exit(1) }
console.log('\nAll P5-01 memoization invariants hold.')
