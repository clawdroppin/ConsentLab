import { useEffect, useRef, useState } from 'react'
import type { EditorView } from '@codemirror/view'

// CodeMirror is loaded with dynamic import() inside the mount effect, not
// statically: the `codemirror` chunk (503.88 kB / 169.13 kB gzip, measured
// 2026-12-22) is no longer modulepreload-ed on initial load — it arrives
// only when an editor first mounts (lesson exercise, lab, or project task),
// and the browser caches it for every editor after that. The dynamic
// import resolves to a relative ./assets/… URL under `base: './'`, so it
// works from file:// (Electron) exactly like the static chunks do.
// Type-only imports above are erased at build time and pull in no runtime.

interface Props {
  value: string
  onChange: (v: string) => void
  height?: number
  readOnly?: boolean
  /** Identifies THIS editor in the 'consentlab-verify' event, so a page with
   *  several editors doesn't run all of them on one Ctrl+Enter. Omit for
   *  single-editor pages (labs/projects) where "run whatever is on screen"
   *  is the intended behavior. */
  sourceId?: string
}

/** CodeMirror 6 dark-IDE editor: syntax highlighting, bracket matching, autocomplete. */
export default function CodeEditor({ value, onChange, height = 300, readOnly = false, sourceId }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const [ready, setReady] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  // Latest prop values, read by the async init below so a value change that
  // lands while the chunk is still in flight is used at creation time.
  const valueRef = useRef(value)
  valueRef.current = value
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    let cancelled = false
    setReady(false)
    setLoadFailed(false)
    ;(async () => {
      try {
        const [{ EditorView, basicSetup }, { EditorState, Prec }, { keymap }, { indentWithTab }, { javascript }, { oneDark }] =
          await Promise.all([
            import('codemirror'),
            import('@codemirror/state'),
            import('@codemirror/view'),
            import('@codemirror/commands'),
            import('@codemirror/lang-javascript'),
            import('@codemirror/theme-one-dark'),
          ])
        if (cancelled || !hostRef.current) return
        // Ctrl+Enter / F5 notifies listeners to run verification. The event carries
        // the editor's sourceId so multi-editor pages can filter to just this one.
        const fireRun = () => window.dispatchEvent(new CustomEvent('consentlab-verify', { detail: { source: sourceId ?? null } }))
        const runKey = keymap.of([
          { key: 'Mod-Enter', run: () => (fireRun(), true) },
          { key: 'F5', run: () => (fireRun(), true) },
        ])
        const extensions = [
          basicSetup,
          Prec.highest(runKey),
          keymap.of([indentWithTab]),
          javascript({ typescript: true }),
          oneDark,
          EditorView.theme({
            '&': { fontSize: '16px', height: '100%' },
            '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: '1.55' },
            '.cm-content': { paddingBottom: '24px' },
            '.cm-gutters': { backgroundColor: '#0f172a', color: '#475569', border: 'none' },
            '.cm-activeLineGutter': { backgroundColor: '#1e293b' },
          }),
          EditorState.tabSize.of(2),
          // Report edits to the parent (drafts / verify); the original
          // static version never wired this up, so typing was invisible
          // to Run/Verify. Programmatic syncs below re-dispatch the same
          // text the parent already holds, so this cannot loop.
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.view.state.doc.toString())
          }),
        ]
        if (readOnly) extensions.push(EditorState.readOnly.of(true), EditorView.editable.of(false))
        const view = new EditorView({ state: EditorState.create({ doc: valueRef.current, extensions }), parent: hostRef.current })
        if (cancelled) { view.destroy(); return }
        viewRef.current = view
        setReady(true)
      } catch {
        if (!cancelled) setLoadFailed(true)
      }
    })()
    return () => {
      cancelled = true
      viewRef.current?.destroy()
      viewRef.current = null
    }
    // Rebuild only when the mode changes; doc changes are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, sourceId])

  // Sync external value changes (Reset / Load Solution) without clobbering typing.
  // Changes arriving before the chunk loads are picked up from valueRef at creation.
  useEffect(() => {
    const v = viewRef.current
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
    }
  }, [value])

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700/70 bg-[#0d1220]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">editor · typescript</span>
        <span className="text-[11px] text-slate-400">Ctrl+Enter to verify</span>
      </div>
      <div ref={hostRef} style={{ height }} className="cm-host">
        {!ready && (
          <p aria-busy={!loadFailed} className="px-3 py-2 text-[12px] text-slate-500">
            {loadFailed ? 'Editor failed to load.' : 'Loading editor…'}
          </p>
        )}
      </div>
    </div>
  )
}
