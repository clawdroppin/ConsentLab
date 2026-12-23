import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { AuditEntry, ConsentCategories, ConsentRecord, Region } from './types'
import { POLICY_VERSION_START, genConsentId, fmtTime } from './engine'
import { LABS } from './content/labs'
import { PROJECTS } from './content/projects'
import { TOTAL_EXERCISES, TOTAL_QUIZZES, TOTAL_DRILLS } from './content/lessonIndex'
import { itemByKey } from './content/curriculum'

const LS_KEY = 'consentlab.progress.v1'

export type View = 'home' | 'lab' | 'project' | 'review' | 'lesson'

/** Leitner card state: box 0..5 and when the card is due again (ms epoch). */
export interface CardState { box: number; due: number }

/** Leitner boxes: how long until a card you knew comes back (days). */
const DAY = 86400000
const INTERVALS = [0, 1, 3, 7, 16, 35].map((d) => d * DAY)

function dayKey(t = Date.now()): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Sandbox levers, persisted as a sub-field of the single progress record
 *  (same `consentlab.progress.v1` key — no separate storage key). */
interface SandboxState {
  region: Region
  gpc: boolean
  policyVersion: number
  noticePublished: boolean
  adMatching: boolean
  consent: ConsentRecord | null
}

function defaultSandboxState(): SandboxState {
  return {
    region: 'EU',
    gpc: false,
    policyVersion: POLICY_VERSION_START,
    noticePublished: false,
    adMatching: false,
    consent: null,
  }
}

/** Validate a persisted sandboxState, falling back field-by-field to the
 *  defaults so a corrupted/partial record never breaks restore. A stale
 *  consent receipt (version < policyVersion) is kept as-is: restoring it
 *  is the stale-receipt demo, and gating treats it as no consent. */
function parseSandboxState(raw: unknown): SandboxState {
  if (!raw || typeof raw !== 'object') return defaultSandboxState()
  const s = raw as Record<string, unknown>
  const region: Region = s.region === 'EU' || s.region === 'US' || s.region === 'JP' ? s.region : 'EU'
  const policyVersion = typeof s.policyVersion === 'number' && Number.isFinite(s.policyVersion)
    ? Math.max(POLICY_VERSION_START, Math.floor(s.policyVersion))
    : POLICY_VERSION_START
  let consent: ConsentRecord | null = null
  if (s.consent && typeof s.consent === 'object') {
    const c = s.consent as Record<string, unknown>
    const cats = c.categories && typeof c.categories === 'object' ? c.categories as Record<string, unknown> : null
    if (cats && typeof c.version === 'number' && Number.isFinite(c.version)
      && typeof c.timestamp === 'number' && Number.isFinite(c.timestamp)
      && typeof c.consentId === 'string' && c.consentId.length > 0) {
      consent = {
        categories: {
          functional: !!cats.functional,
          analytics: !!cats.analytics,
          marketing: !!cats.marketing,
        },
        version: Math.floor(c.version),
        timestamp: c.timestamp,
        consentId: c.consentId,
      }
    }
  }
  return {
    region,
    gpc: s.gpc === true,
    policyVersion,
    noticePublished: s.noticePublished === true,
    adMatching: s.adMatching === true,
    consent,
  }
}

interface Persisted {
  labsDone: boolean[]
  projectsDone: boolean[]
  drafts: Record<string, string>
  flashLeitner: Record<string, CardState>
  streak: { count: number; lastDay: string }
  quizStats: Record<string, { correct: number; wrong: number; firstTry?: number }>
  drillPass: Record<string, boolean>
  exercisePass: Record<string, boolean>
  visitedLessons: string[]
  lastItem: string | null
  sandboxState: SandboxState
}

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      // Migration: old format was Record<string, number> (box only) -> {box, due:0}
      const fl: Record<string, CardState> = {}
      if (p.flashLeitner && typeof p.flashLeitner === 'object') {
        for (const [k, v] of Object.entries(p.flashLeitner as Record<string, unknown>)) {
          if (typeof v === 'number') fl[k] = { box: Math.min(5, Math.max(0, v - 1)), due: 0 }
          else if (v && typeof v === 'object' && 'box' in (v as object)) fl[k] = v as CardState
        }
      }
      return {
        labsDone: Array.isArray(p.labsDone) ? p.labsDone : [],
        projectsDone: Array.isArray(p.projectsDone) ? p.projectsDone : [],
        drafts: p.drafts && typeof p.drafts === 'object' ? p.drafts : {},
        flashLeitner: fl,
        streak: p.streak && typeof p.streak.count === 'number' ? p.streak : { count: 0, lastDay: '' },
        quizStats: p.quizStats && typeof p.quizStats === 'object' ? p.quizStats : {},
        drillPass: p.drillPass && typeof p.drillPass === 'object' ? p.drillPass as Record<string, boolean> : {},
        exercisePass: p.exercisePass && typeof p.exercisePass === 'object' ? p.exercisePass as Record<string, boolean> : {},
        visitedLessons: Array.isArray(p.visitedLessons) ? p.visitedLessons as string[] : [],
        lastItem: typeof p.lastItem === 'string' ? p.lastItem : null,
        sandboxState: parseSandboxState(p.sandboxState),
      }
    }
  } catch { /* corrupted -> start fresh */ }
  return { labsDone: [], projectsDone: [], drafts: {}, flashLeitner: {}, streak: { count: 0, lastDay: '' }, quizStats: {}, drillPass: {}, exercisePass: {}, visitedLessons: [], lastItem: null, sandboxState: defaultSandboxState() }
}

interface StoreShape {
  view: View
  setView: (v: View) => void
  activeLab: number // 1..13
  setActiveLab: (n: number) => void
  activeProject: number // 1..5
  setActiveProject: (n: number) => void
  activeLesson: string | null
  openLesson: (id: string) => void

  /** Curriculum navigation: 'lesson:<id>' | 'lab:<n>' | 'project:<n>' — remembers lastItem for "Continue". */
  lastItem: string | null
  openItem: (key: string) => void

  /** Lessons the learner has opened — gates which lesson flashcards join the Leitner deck. */
  visitedLessons: string[]

  labsDone: boolean[]
  projectsDone: boolean[]
  completeLab: (n: number) => void
  completeProject: (n: number) => void

  drafts: Record<string, string>
  setDraft: (id: string, code: string) => void

  region: Region
  setRegion: (r: Region) => void
  gpc: boolean
  setGPC: (v: boolean) => void
  policyVersion: number
  bumpPolicyVersion: () => void

  /** JP only: 外部送信規律 notice published (the baseline compliance route). */
  noticePublished: boolean
  setNoticePublished: (v: boolean) => void
  /** JP only: simulate an ad platform MATCHING cookie data (Art. 31 consent trigger). */
  adMatching: boolean
  setAdMatching: (v: boolean) => void

  consent: ConsentRecord | null
  /** 'accept' with no categories = Accept All; with a payload, honors per-category booleans. */
  decide: (action: 'accept' | 'reject' | 'dismiss' | 'reset', categories?: Partial<ConsentCategories>) => void
  // No setConsentDirect: receipts may only enter via decide(), which
  // stamps the current policyVersion + consentId and writes an audit
  // entry. A direct setter would inject unstamped records that gating
  // (trackerStatus) could then trust.

  audit: AuditEntry[]
  addAudit: (level: AuditEntry['level'], message: string) => void
  clearAudit: () => void

  flashLeitner: Record<string, CardState>
  gradeFlash: (cardId: string, known: boolean) => void
  streak: { count: number; lastDay: string }
  quizStats: Record<string, { correct: number; wrong: number; firstTry?: number }>
  recordQuizAnswer: (qid: string, correct: boolean) => void
  drillPass: Record<string, boolean>
  markDrillPass: (key: string) => void
  exercisePass: Record<string, boolean>
  markExercisePass: (key: string) => void

  mastery: number // 0..100
  resetProgress: () => void
}

/* ------------------------------------------------------------------ */
/* Slice contexts.                                                      */
/* One monolithic context value re-rendered EVERY consumer on EVERY     */
/* keystroke (drafts change per keystroke). Splitting into slices lets  */
/* each consumer subscribe only to the state it reads, and each slice   */
/* value is useMemo'd on only that slice's state, so a keystroke in one */
/* editor re-renders neither the sidebar, the sandbox, nor the audit    */
/* log. Drafts get an even narrower channel (see below): a per-id       */
/* external store, so only the consumer editing that one draft wakes.   */
/* ------------------------------------------------------------------ */

interface NavShape {
  view: View
  setView: (v: View) => void
  activeLab: number // 1..13
  setActiveLab: (n: number) => void
  activeProject: number // 1..5
  setActiveProject: (n: number) => void
  activeLesson: string | null
  openLesson: (id: string) => void
  /** Curriculum navigation: 'lesson:<id>' | 'lab:<n>' | 'project:<n>' — remembers lastItem for "Continue". */
  lastItem: string | null
  openItem: (key: string) => void
}

interface ProgressShape {
  /** Lessons the learner has opened — gates which lesson flashcards join the Leitner deck. */
  visitedLessons: string[]
  labsDone: boolean[]
  projectsDone: boolean[]
  completeLab: (n: number) => void
  completeProject: (n: number) => void
  flashLeitner: Record<string, CardState>
  gradeFlash: (cardId: string, known: boolean) => void
  streak: { count: number; lastDay: string }
  quizStats: Record<string, { correct: number; wrong: number; firstTry?: number }>
  recordQuizAnswer: (qid: string, correct: boolean) => void
  drillPass: Record<string, boolean>
  markDrillPass: (key: string) => void
  exercisePass: Record<string, boolean>
  markExercisePass: (key: string) => void
  mastery: number // 0..100
  resetProgress: () => void
}

interface SandboxShape {
  region: Region
  setRegion: (r: Region) => void
  gpc: boolean
  setGPC: (v: boolean) => void
  policyVersion: number
  bumpPolicyVersion: () => void
  /** JP only: 外部送信規律 notice published (the baseline compliance route). */
  noticePublished: boolean
  setNoticePublished: (v: boolean) => void
  /** JP only: simulate an ad platform MATCHING cookie data (Art. 31 consent trigger). */
  adMatching: boolean
  setAdMatching: (v: boolean) => void
  consent: ConsentRecord | null
  /** 'accept' with no categories = Accept All; with a payload, honors per-category booleans. */
  decide: (action: 'accept' | 'reject' | 'dismiss' | 'reset', categories?: Partial<ConsentCategories>) => void
}

interface AuditShape {
  audit: AuditEntry[]
  addAudit: (level: AuditEntry['level'], message: string) => void
  clearAudit: () => void
}

const NavCtx = createContext<NavShape | null>(null)
const ProgressCtx = createContext<ProgressShape | null>(null)
const SandboxCtx = createContext<SandboxShape | null>(null)
const AuditCtx = createContext<AuditShape | null>(null)

function useCtx<T>(ctx: React.Context<T | null>, name: string): T {
  const v = useContext(ctx)
  if (!v) throw new Error(`${name} outside provider`)
  return v
}

export function useNav(): NavShape { return useCtx(NavCtx, 'useNav') }
export function useProgress(): ProgressShape { return useCtx(ProgressCtx, 'useProgress') }
export function useSandbox(): SandboxShape { return useCtx(SandboxCtx, 'useSandbox') }
export function useAudit(): AuditShape { return useCtx(AuditCtx, 'useAudit') }

/* Drafts: per-id external store. The provider keeps a `drafts` state for
 * persistence, but editor consumers subscribe here instead, so typing in
 * one editor only wakes that draft's subscribers — and `decide` reads the
 * registry directly instead of depending on the drafts state. */
type DraftListener = () => void
const draftListeners = new Set<DraftListener>()
let draftRecord: Record<string, string> = {}
let draftWriter: ((id: string, code: string) => void) | null = null

function subscribeDrafts(listener: DraftListener): () => void {
  draftListeners.add(listener)
  return () => { draftListeners.delete(listener) }
}

function notifyDrafts(): void {
  draftListeners.forEach((l) => l())
}

/** Non-reactive snapshot of all drafts, for send-time readers (Coach) and
 *  one-off initializers (exercise editors). Does not subscribe. */
export function readDrafts(): Record<string, string> {
  return draftRecord
}

export function useDraftsReader(): () => Record<string, string> {
  return useCallback(() => draftRecord, [])
}

/** Subscribe to ONE draft id only; other drafts' keystrokes never re-render this consumer. */
export function useDraft(id: string): string | undefined {
  return useSyncExternalStore(subscribeDrafts, () => draftRecord[id], () => undefined)
}

function useDraftsRecord(): Record<string, string> {
  return useSyncExternalStore(subscribeDrafts, () => draftRecord, () => draftRecord)
}

/** The stable setDraft writer (assigned by the provider). */
export function useSetDraft(): (id: string, code: string) => void {
  return draftWriter ?? (() => { /* provider not mounted */ })
}

/** Composite legacy view: subscribes to every slice + the drafts record. Prefer
 *  the slice hooks — this re-renders on any store change, by design. */
export function useStore(): StoreShape {
  const nav = useNav()
  const progress = useProgress()
  const sandbox = useSandbox()
  const audit = useAudit()
  const drafts = useDraftsRecord()
  const setDraft = useSetDraft()
  return useMemo<StoreShape>(
    () => ({ ...nav, ...progress, ...sandbox, ...audit, drafts, setDraft }),
    [nav, progress, sandbox, audit, drafts, setDraft],
  )
}

let auditId = 1

export function StoreProvider({ children }: { children: React.ReactNode }) {
  // Lazy init: parse localStorage ONCE, not on every provider render
  // (the provider re-renders on every editor keystroke via `drafts`).
  const initialRef = useRef<Persisted | null>(null)
  if (initialRef.current === null) initialRef.current = loadPersisted()
  const initial = initialRef.current

  // Seed the draft registry from persisted drafts exactly once, so per-id
  // subscribers see restored code before any setDraft happens.
  const draftSeededRef = useRef(false)
  if (!draftSeededRef.current) {
    draftSeededRef.current = true
    draftRecord = { ...initial.drafts }
  }

  const [view, setView] = useState<View>('home')
  const [activeLab, setActiveLab] = useState(1)
  const [activeProject, setActiveProject] = useState(1)

  const [labsDone, setLabsDone] = useState<boolean[]>(() => {
    const arr = initial.labsDone.slice(0, LABS.length)
    while (arr.length < LABS.length) arr.push(false)
    return arr
  })
  const [projectsDone, setProjectsDone] = useState<boolean[]>(() => {
    const arr = initial.projectsDone.slice(0, PROJECTS.length)
    while (arr.length < PROJECTS.length) arr.push(false)
    return arr
  })
  const [drafts, setDrafts] = useState<Record<string, string>>(initial.drafts)
  const [flashLeitner, setFlashLeitner] = useState<Record<string, CardState>>(initial.flashLeitner)
  const [streak, setStreak] = useState(initial.streak)
  const [quizStats, setQuizStats] = useState<Record<string, { correct: number; wrong: number; firstTry?: number }>>(initial.quizStats)
  const [drillPass, setDrillPass] = useState<Record<string, boolean>>(initial.drillPass)
  const [exercisePass, setExercisePass] = useState<Record<string, boolean>>(initial.exercisePass)
  const [activeLesson, setActiveLesson] = useState<string | null>(null)
  const [visitedLessons, setVisitedLessons] = useState<string[]>(initial.visitedLessons)
  const [lastItem, setLastItem] = useState<string | null>(initial.lastItem)

  const [region, setRegionState] = useState<Region>(initial.sandboxState.region)
  const [gpc, setGPCState] = useState(initial.sandboxState.gpc)
  const [policyVersion, setPolicyVersion] = useState(initial.sandboxState.policyVersion)
  const [consent, setConsent] = useState<ConsentRecord | null>(initial.sandboxState.consent)
  const [audit, setAudit] = useState<AuditEntry[]>([])
  // Japan simulation levers (only meaningful while region === 'JP').
  const [noticePublished, setNoticePublishedState] = useState(initial.sandboxState.noticePublished)
  const [adMatching, setAdMatchingState] = useState(initial.sandboxState.adMatching)

  // Latest persisted payload, refreshed every render so the shutdown flush
  // never writes stale state.
  const persistRef = useRef<Persisted>({ labsDone: [], projectsDone: [], drafts: {}, flashLeitner: {}, streak: { count: 0, lastDay: '' }, quizStats: {}, drillPass: {}, exercisePass: {}, visitedLessons: [], lastItem: null, sandboxState: initial.sandboxState })

  // Persist progress — DEBOUNCED. `drafts` changes on every editor keystroke,
  // and serializing + writing the whole state per keystroke is the app's
  // biggest avoidable cost. 400ms of quiet is plenty; pagehide /
  // visibilitychange flushes guarantee nothing is lost when the tab closes.
  useEffect(() => {
    persistRef.current = { labsDone, projectsDone, drafts, flashLeitner, streak, quizStats, drillPass, exercisePass, visitedLessons, lastItem, sandboxState: { region, gpc, policyVersion, noticePublished, adMatching, consent } }
  })
  useEffect(() => {
    const write = () => {
      try { localStorage.setItem(LS_KEY, JSON.stringify(persistRef.current)) } catch { /* quota */ }
    }
    const t = window.setTimeout(write, 400)
    const onVis = () => { if (document.visibilityState === 'hidden') write() }
    window.addEventListener('pagehide', write)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('pagehide', write)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [labsDone, projectsDone, drafts, flashLeitner, streak, quizStats, drillPass, exercisePass, visitedLessons, lastItem, region, gpc, policyVersion, noticePublished, adMatching, consent])

  // A study day counts toward the streak when the learner grades a card or
  // passes a unit — consecutive days build the count, a gap resets it to 1.
  const touchStreak = useCallback(() => {
    setStreak((prev) => {
      const today = dayKey()
      if (prev.lastDay === today) return prev
      const yesterday = dayKey(Date.now() - DAY)
      return { count: prev.lastDay === yesterday ? prev.count + 1 : 1, lastDay: today }
    })
  }, [])

  // Expose a tiny global API so learner-written inline onclick handlers in the
  // ShopDemo banner preview can talk back to the engine. saveConsent HONORS the
  // payload's per-category booleans — a learner-built "save my selections"
  // banner gets exactly the consent it asked for, not an automatic accept-all.
  useEffect(() => {
    ;(window as any).ConsentLab = {
      saveConsent: (payload: unknown) =>
        decideRef.current('accept', payload && typeof payload === 'object' ? payload as Partial<ConsentCategories> : undefined),
      rejectAll: () => decideRef.current('reject'),
      closeBanner: () => decideRef.current('dismiss'),
    }
  }, [])

  const decideRef = useRef<(a: 'accept' | 'reject' | 'dismiss' | 'reset', cats?: Partial<ConsentCategories>) => void>(() => {})

  const addAudit = useCallback((level: AuditEntry['level'], message: string) => {
    setAudit((prev) => [{ id: auditId++, time: fmtTime(), level, message }, ...prev].slice(0, 250))
  }, [])

  // Latest labsDone, read by decide() without making decide depend on the
  // labsDone state (that would churn the sandbox slice on every completion).
  const labsDoneRef = useRef(labsDone)
  labsDoneRef.current = labsDone

  const decide = useCallback((action: 'accept' | 'reject' | 'dismiss' | 'reset', categories?: Partial<ConsentCategories>) => {
    if (action === 'reset') {
      setConsent(null)
      addAudit('WARN', 'Consent reset — visitor has no decision on file; banner must re-prompt.')
      return
    }
    if (action === 'dismiss') {
      addAudit('WARN', 'Banner dismissed via X / Escape — correctly NOT counted as consent (no storage written).')
      return
    }
    const accept = action === 'accept'
    // Granular consent: honor a per-category payload when present (a real
    // "save my selections" banner); otherwise Accept/Reject is all-or-nothing.
    const cats: ConsentCategories = categories && typeof categories === 'object'
      ? {
          functional: !!categories.functional,
          analytics: !!categories.analytics,
          marketing: !!categories.marketing,
        }
      : { functional: accept, analytics: accept, marketing: accept }
    const record: ConsentRecord = {
      categories: cats,
      version: policyVersion,
      timestamp: Date.now(),
      consentId: genConsentId(),
    }
    setConsent(record)

    if (accept) {
      const enabled = (Object.keys(cats) as (keyof ConsentCategories)[]).filter((k) => cats[k])
      addAudit('PASS', enabled.length > 0
        ? `Consent recorded (policy v${policyVersion}, id ${record.consentId.slice(0, 14)}…) — categories: ${enabled.join(', ')}. Others remain blocked.`
        : `Visitor unchecked every category — refusal recorded (policy v${policyVersion}). Non-essential trackers stay blocked.`)
    } else {
      addAudit('PASS', 'Opt-in refused — non-essential trackers remain blocked. Consent receipt stored as evidence of refusal.')
    }

    // If Lab 7 is complete, route the decision through the learner's own
    // Consent Mode v2 dispatcher so the Audit Log reacts to THEIR code.
    // Read the draft registry + labsDone ref directly: depending on the
    // drafts/labsDone state here would re-create decide on every keystroke.
    const dispatcher = draftRecord['lab7']
    if (labsDoneRef.current[6] && dispatcher) {
      try {
        // eslint-disable-next-line no-new-func
        const gtagLog: unknown[][] = []
        const gtag = (...args: unknown[]) => { gtagLog.push(args) }
        // eslint-disable-next-line no-new-func
        const fn = new Function('gtag', `"use strict";\n${dispatcher}\n;if (typeof dispatchConsentMode === 'function') dispatchConsentMode('${accept ? 'accept' : 'reject'}");`)
        fn(gtag)
        addAudit('PASS', `Your Consent Mode v2 dispatcher fired ${gtagLog.length} gtag call(s) for action "${accept ? 'accept' : 'reject'}" — see Audit details in Lab 7.`)
      } catch (e) {
        addAudit('FAIL', `Your Lab 7 dispatcher threw at runtime: ${e instanceof Error ? e.message : String(e)}`)
      }
    }
  }, [addAudit, policyVersion])

  useEffect(() => { decideRef.current = decide }, [decide])

  const setRegion = useCallback((r: Region) => {
    setRegionState(r)
    setConsent(null)
    addAudit('WARN', r === 'EU'
      ? 'Region switched to EU/EEA — strict PRIOR OPT-IN regime (ePrivacy + GDPR). Banner must block trackers until consent.'
      : r === 'JP'
        ? 'Region switched to Japan — NOTICE-FIRST regime (APPI + 外部送信規律 27-12). External sends may RUN by default; the legal baseline is a published plain-Japanese notice, not a consent wall. Art. 31 matching is the real consent trigger.'
        : 'Region switched to California/US — OPT-OUT regime (CCPA/CPRA). Trackers may fire by default; GPC must be honored and "Do Not Sell or Share" must be available.')
  }, [addAudit])

  const setNoticePublished = useCallback((v: boolean) => {
    setNoticePublishedState(v)
    addAudit(v ? 'PASS' : 'WARN', v
      ? '外部送信規律 notice published (plain Japanese: data sent, recipient, purpose) — external sends are now lawful. This, not a consent wall, is Japan\'s baseline.'
      : '外部送信規律 notice withdrawn — external data sends are now UNLAWFUL. Publication is the baseline compliance route (電事法 27-12).')
  }, [addAudit])

  const setAdMatching = useCallback((v: boolean) => {
    setAdMatchingState(v)
    addAudit(v ? 'WARN' : 'WARN', v
      ? 'Art. 31 simulation ON — an ad platform will MATCH cookie-derived data against its own users. The RECIPIENT must obtain consent; the source must confirm + record (Art. 30). Marketing tags now require consent.'
      : 'Art. 31 matching simulation OFF — no matching; marketing runs under the 外部送信規律 notice baseline.')
  }, [addAudit])

  const setGPC = useCallback((v: boolean) => {
    setGPCState(v)
    addAudit(v ? 'PASS' : 'WARN', v
      ? 'navigator.globalPrivacyControl = true — marketing & "sale/share" tags suppressed BEFORE any banner renders. Visible confirmation required in CA.'
      : 'GPC signal cleared — simulator back to baseline.')
  }, [addAudit])

  const bumpPolicyVersion = useCallback(() => {
    setPolicyVersion((v) => v + 1)
    // Audit write lives OUTSIDE the updater: StrictMode double-invokes
    // updaters, and a setState inside an updater duplicates the entry.
    addAudit('WARN', `Policy version bumped to v${policyVersion + 1} — any stored consent receipt with an older version is stale; the banner MUST re-prompt.`)
  }, [addAudit, policyVersion])

  const clearAudit = useCallback(() => setAudit([]), [])

  const setDraft = useCallback((id: string, code: string) => {
    if (draftRecord[id] === code) return
    draftRecord = { ...draftRecord, [id]: code }
    // Keep the persistence state in step (same object the registry holds);
    // per-id subscribers are notified through the registry, not React state.
    setDrafts(draftRecord)
    notifyDrafts()
  }, [])
  draftWriter = setDraft

  const completeLab = useCallback((n: number) => {
    setLabsDone((prev) => {
      if (prev[n - 1]) return prev
      const next = prev.slice()
      next[n - 1] = true
      return next
    })
    // Side effects outside the updater (StrictMode-safe); the guard makes
    // repeat completions no-ops so the audit log can't gain duplicates.
    if (!labsDone[n - 1]) {
      addAudit('PASS', `Lab ${n} verified — learner logic passed all automated checks. ✓`)
      touchStreak()
    }
  }, [addAudit, touchStreak, labsDone])

  const completeProject = useCallback((n: number) => {
    setProjectsDone((prev) => {
      if (prev[n - 1]) return prev
      const next = prev.slice()
      next[n - 1] = true
      return next
    })
    if (!projectsDone[n - 1]) {
      addAudit('PASS', `Project ${n} passed all tests — build added to your portfolio. ✓`)
      touchStreak()
    }
  }, [addAudit, touchStreak, projectsDone])

  const gradeFlash = useCallback((cardId: string, known: boolean) => {
    setFlashLeitner((prev) => {
      const old = prev[cardId]
      // Known -> promote a box; the card returns after 1/3/7/16/35 days.
      // A brand-new card graded "knew it" lands in box 1 (due in 1 day),
      // matching the interval labels shown in Review.
      // Missed -> back to box 0, due immediately (retrieval practice).
      const box = known ? Math.min(5, (old?.box ?? 0) + 1) : 0
      const due = Date.now() + INTERVALS[box]
      return { ...prev, [cardId]: { box, due } }
    })
    touchStreak()
  }, [touchStreak])

  const recordQuizAnswer = useCallback((qid: string, correct: boolean) => {
    setQuizStats((prev) => {
      const cur = prev[qid]
      // First recorded attempt for this id is the first try: only a correct
      // first attempt earns firstTry. Later correct answers still count
      // toward stats/weak-topic tracking, but cannot retroactively turn a
      // miss into mastery by retrying after seeing the explanation.
      if (!cur) {
        return { ...prev, [qid]: { correct: correct ? 1 : 0, wrong: correct ? 0 : 1, firstTry: correct ? 1 : 0 } }
      }
      return { ...prev, [qid]: correct ? { ...cur, correct: cur.correct + 1 } : { ...cur, wrong: cur.wrong + 1 } }
    })
    touchStreak()
  }, [touchStreak])

  const markDrillPass = useCallback((key: string) => {
    setDrillPass((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
    touchStreak()
  }, [touchStreak])

  const markExercisePass = useCallback((key: string) => {
    setExercisePass((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
    // touchStreak is idempotent within a day; keep it out of the updater.
    touchStreak()
  }, [touchStreak])

  /**
   * Mastery across the WHOLE curriculum: labs + projects + every lesson's
   * exercises, quizzes and drills. Only lesson-keyed stats ('L:' prefix)
   * count, each once, so review-bank answers can't inflate the score.
   * Lesson quizzes require a correct FIRST attempt (firstTry), so
   * remounting and retrying after the explanation cannot brute-force
   * mastery. Legacy entries recorded before firstTry existed keep their
   * ever-correct credit; new attempts are judged on the first try only.
   */
  const mastery = useMemo(() => {
    const lessonDone =
      Object.entries(exercisePass).filter(([k, v]) => k.startsWith('L:') && v).length +
      Object.entries(quizStats).filter(([k, v]) => k.startsWith('L:') && (v.firstTry !== undefined ? v.firstTry > 0 : v.correct > 0)).length +
      Object.entries(drillPass).filter(([k, v]) => k.startsWith('L:') && v).length
    const done = labsDone.filter(Boolean).length + projectsDone.filter(Boolean).length + lessonDone
    const total = LABS.length + PROJECTS.length + TOTAL_EXERCISES + TOTAL_QUIZZES + TOTAL_DRILLS
    return total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100))
  }, [labsDone, projectsDone, exercisePass, quizStats, drillPass])

  const resetProgress = useCallback(() => {
    // Clear the per-id draft registry too, or useDraft subscribers would
    // keep serving wiped drafts after the persistence state is reset.
    draftRecord = {}
    notifyDrafts()
    setLabsDone(new Array(LABS.length).fill(false))
    setProjectsDone(new Array(PROJECTS.length).fill(false))
    setDrafts({})
    setFlashLeitner({})
    setStreak({ count: 0, lastDay: '' })
    setQuizStats({})
    setDrillPass({})
    setExercisePass({})
    setVisitedLessons([])
    setLastItem(null)
    // Sandbox levers reset too — otherwise a reset would leave a stale
    // receipt / bumped policy / JP levers behind for the next session.
    setRegionState('EU')
    setGPCState(false)
    setPolicyVersion(POLICY_VERSION_START)
    setNoticePublishedState(false)
    setAdMatchingState(false)
    setConsent(null)
    setAudit([])
    try { localStorage.removeItem(LS_KEY) } catch { /* ignore */ }
  }, [])

  const openLesson = useCallback((id: string) => {
    setActiveLesson(id)
    setView('lesson')
    setVisitedLessons((prev) => (prev.includes(id) ? prev : [...prev, id]))
    setLastItem(`lesson:${id}`)
  }, [])

  /** Unified curriculum navigation — the single entry point every screen uses. */
  const openItem = useCallback((key: string) => {
    const item = itemByKey(key)
    if (!item) return
    setLastItem(key)
    if (item.kind === 'lesson') {
      setActiveLesson(item.ref)
      setView('lesson')
      setVisitedLessons((prev) => (prev.includes(item.ref) ? prev : [...prev, item.ref]))
    } else if (item.kind === 'lab') {
      setActiveLab(Number(item.ref))
      setView('lab')
    } else {
      setActiveProject(Number(item.ref))
      setView('project')
    }
  }, [])

  // Each slice value is memoized on ONLY that slice's state, so a drafts
  // keystroke (or an audit write) leaves the other slices referentially
  // identical and their consumers un-rendered.
  const navValue = useMemo<NavShape>(() => ({
    view, setView, activeLab, setActiveLab, activeProject, setActiveProject,
    activeLesson, openLesson, lastItem, openItem,
  }), [view, activeLab, activeProject, activeLesson, openLesson, lastItem, openItem])

  const progressValue = useMemo<ProgressShape>(() => ({
    visitedLessons,
    labsDone, projectsDone, completeLab, completeProject,
    flashLeitner, gradeFlash, streak, quizStats, recordQuizAnswer,
    drillPass, markDrillPass, exercisePass, markExercisePass,
    mastery, resetProgress,
  }), [visitedLessons, labsDone, projectsDone, completeLab, completeProject,
    flashLeitner, gradeFlash, streak, quizStats, recordQuizAnswer,
    drillPass, markDrillPass, exercisePass, markExercisePass, mastery, resetProgress])

  const sandboxValue = useMemo<SandboxShape>(() => ({
    region, setRegion, gpc, setGPC, policyVersion, bumpPolicyVersion,
    noticePublished, setNoticePublished, adMatching, setAdMatching,
    consent, decide,
  }), [region, setRegion, gpc, setGPC, policyVersion, bumpPolicyVersion,
    noticePublished, setNoticePublished, adMatching, setAdMatching, consent, decide])

  const auditValue = useMemo<AuditShape>(() => ({
    audit, addAudit, clearAudit,
  }), [audit, addAudit, clearAudit])

  return (
    <NavCtx.Provider value={navValue}>
      <ProgressCtx.Provider value={progressValue}>
        <SandboxCtx.Provider value={sandboxValue}>
          <AuditCtx.Provider value={auditValue}>
            {children}
          </AuditCtx.Provider>
        </SandboxCtx.Provider>
      </ProgressCtx.Provider>
    </NavCtx.Provider>
  )
}