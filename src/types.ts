import type { ReactNode, ComponentType } from 'react'

export type Category = 'essential' | 'functional' | 'analytics' | 'marketing'
export type Region = 'EU' | 'US' | 'JP'
export type NetStatus = 'FIRED' | 'BLOCKED' | 'COOKIELESS'

export interface ConsentCategories {
  functional: boolean
  analytics: boolean
  marketing: boolean
}

export interface ConsentRecord {
  categories: ConsentCategories
  version: number
  timestamp: number
  consentId: string
}

export interface NetworkEntry {
  id: string
  time: string
  method: string
  url: string
  host: string
  category: string
  status: NetStatus
  note?: string
}

export interface AuditEntry {
  id: number
  time: string
  level: 'PASS' | 'FAIL' | 'WARN'
  message: string
}

export interface CheckResult {
  ok: boolean
  label: string
}

export interface TaskProps {
  draft: string
  setDraft: (s: string) => void
}

export interface LabDef {
  id: string
  index: number
  title: string
  estTime: string
  tagline: string
  concept: ReactNode
  Task: ComponentType<TaskProps>
  verify: (draft: string) => CheckResult[]
  starter: string
  solution: string
  /** Progressive hints: tiers of increasing specificity (nudge → direction → near-solution). */
  hint: string | string[]
}

export interface ProjectDef {
  id: string
  index: number
  title: string
  estTime: string
  brief: ReactNode
  milestones: string[]
  verify: (draft: string) => CheckResult[]
  starter: string
  solution: string
  /** Progressive hints: tiers of increasing specificity (nudge → direction → near-solution). */
  hint: string | string[]
}

export interface Flashcard {
  id: string
  front: string
  back: string
  topic: string
}

export interface QuizQuestion {
  id: string
  topic: string
  q: string
  options: string[]
  answer: number
  why: string
}