import { useEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState, Prec } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { indentWithTab } from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'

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

  useEffect(() => {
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
    ]
    if (readOnly) extensions.push(EditorState.readOnly.of(true), EditorView.editable.of(false))
    const view = new EditorView({ state: EditorState.create({ doc: value, extensions }), parent: hostRef.current! })
    viewRef.current = view
    return () => view.destroy()
    // Rebuild only when the mode changes; doc changes are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, sourceId])

  // Sync external value changes (Reset / Load Solution) without clobbering typing.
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
      <div ref={hostRef} style={{ height }} className="cm-host" />
    </div>
  )
}