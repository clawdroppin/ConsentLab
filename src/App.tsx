import React, { useState } from 'react'
import { Menu, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useStore } from './store'
import Sidebar from './components/Sidebar'
import Home from './components/Home'
import LessonPane from './components/LessonPane'
import ReviewView from './components/ReviewView'
import LessonRunner from './components/LessonRunner'
import { getLesson } from './content/lessonIndex'
import Sandbox from './components/Sandbox'
import DevTools from './components/DevTools'
import { LABS } from './content/labs'
import { PROJECTS } from './content/projects'
import Coach from './components/Coach'

export default function App() {
  const s = useStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [rightOpen, setRightOpen] = useState(true)

  const activeLessonDef = s.view === 'lesson' ? getLesson(s.activeLesson) : undefined
  // Guarded like the lesson lookup above: a stale/out-of-range activeLab or
  // activeProject (persisted, or set before the registry changed) falls back
  // to Home instead of rendering LessonPane with an undefined def.
  const activeLabDef = s.view === 'lab' ? LABS[s.activeLab - 1] : undefined
  const activeProjectDef = s.view === 'project' ? PROJECTS[s.activeProject - 1] : undefined
  const center =
    s.view === 'home' ? <Home />
    : s.view === 'review' ? <ReviewView />
    : s.view === 'lesson' ? (activeLessonDef
      ? <LessonRunner lesson={activeLessonDef} />
      : <Home />)
    : s.view === 'lab' ? (activeLabDef
      ? <LessonPane kind="lab" def={activeLabDef} />
      : <Home />)
    : activeProjectDef
      ? <LessonPane kind="project" def={activeProjectDef} />
      : <Home />

  return (
    <div className="flex h-full overflow-hidden bg-[#0b0e14] text-slate-200">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Center pane */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Mobile / narrow top bar */}
        <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-slate-100" aria-label="Open curriculum">
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-[13px] font-bold text-slate-200">ConsentLab</span>
          <button
            onClick={() => setRightOpen((v) => !v)}
            className="ml-auto flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-[11.5px] font-semibold text-slate-400"
          >
            {rightOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            Sandbox
          </button>
        </div>

        {/*
          Below xl the center and right pane stack. The stack scrolls instead
          of using fixed vh heights: the sandbox wrapper has a 360px floor
          (controls + >=160px scroll area + footer strip at 375x568) and
          DevTools is capped at 140px, so neither can crush the other.
          At xl+ the row layout is unchanged.
        */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
          <div className="min-h-[220px] flex-1 xl:min-h-0">{center}</div>

          {/* Right pane: sandbox + devtools */}
          {rightOpen && (
            <aside className="flex min-h-0 flex-[1.5_1_0%] flex-col border-t border-slate-800 xl:flex-1 xl:w-[480px] xl:border-l xl:border-t-0">
              <div className="relative min-h-[360px] flex-1 xl:min-h-0">
                <Sandbox />
                <button
                  onClick={() => setRightOpen(false)}
                  aria-label="Hide sandbox pane"
                  className="absolute right-2 top-2 z-10 rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-slate-200"
                >
                  hide
                </button>
              </div>
              <div className="h-[140px] shrink-0 xl:h-[38%] xl:min-h-[180px]">
                <DevTools />
              </div>
            </aside>
          )}
        </div>
      </main>

      <Coach />

      {/*
        Re-open button for right pane. Visible at every width: the pane can
        be closed at all widths (hide button above), and below lg the top
        bar toggle is a second path. bottom-24 stacks it well clear of the
        Coach FAB, which sits at bottom-4 (right-4), so the two fixed
        controls never overlap in their default positions.
      */}
      {!rightOpen && (
        <button
          onClick={() => setRightOpen(true)}
          aria-label="Open sandbox"
          className="fixed bottom-24 right-4 z-40 flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-[12px] font-semibold text-slate-300 shadow-lg hover:text-cyan-300"
        >
          <PanelRightOpen className="h-4 w-4" /> Open sandbox
        </button>
      )}
    </div>
  )
}