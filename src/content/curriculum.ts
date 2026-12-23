import { LABS } from './labs'
import { PROJECTS } from './projects'
import { LESSON_BY_ID, TRACK_META } from './lessonIndex'

/**
 * The curriculum spine — the single ordered path through everything the app
 * teaches: lessons, labs and capstone projects interleaved so every concept
 * is immediately applied ("learn it → use it → build with it").
 *
 * Every screen (Home roadmap, Sidebar tree, lesson prev/next nav) derives its
 * order and progress from this one file. Adding content = adding a key here.
 *
 * Item keys are stable progress-friendly identifiers:
 *   lesson:<lessonId> | lab:<index> | project:<index>
 */

export type ItemKind = 'lesson' | 'lab' | 'project'

export interface CurriculumItem {
  key: string
  kind: ItemKind
  /** lesson id, or lab/project index as a string */
  ref: string
  title: string
  /** short label for badges: "Lesson" | "Lab" | "Project" */
  kindLabel: string
  /** estTime for labs/projects; "" for lessons */
  estTime: string
  stageId: string
}

export interface Stage {
  id: string
  num: number
  title: string
  /** what the learner can do when this stage is done — the promise on the roadmap */
  outcome: string
  blurb: string
  items: string[] // item keys, in order
}

/* ------------------------------------------------------------------ */
/* Stage definitions — the roadmap                                     */
/* ------------------------------------------------------------------ */

export const STAGES: Stage[] = [
  {
    id: 'foundations',
    num: 1,
    title: 'Foundations — How the Web Actually Works',
    outcome: 'You can explain exactly what a browser stores, who can read it, and why every tracking request is a consent decision in disguise.',
    blurb: 'Cookies, storage APIs, tracking techniques, network leaks — then apply it all in your first audit lab.',
    items: [
      'lesson:web1', 'lesson:web2', 'lesson:web3', 'lesson:web4', 'lesson:web5', 'lab:1',
    ],
  },
  {
    id: 'law',
    num: 2,
    title: 'The Law — Rules a CMP Must Encode',
    outcome: 'You can take any consent scenario — EU, US, UK, China — and state the legal basis, the required UX and the failure mode.',
    blurb: 'ePrivacy, GDPR, US state laws, the global map, international transfers — then remediate a dark-pattern banner and audit regimes live.',
    items: [
      'lesson:law1_consent_legality', 'lesson:law2_gdpr_principles', 'lab:2', 'lesson:law3_us_state_laws', 'lesson:law4_global_map', 'lesson:law5', 'lab:5', 'lab:11',
    ],
  },
  {
    id: 'engineering',
    num: 3,
    title: 'Engineering — Build the Consent Engine',
    outcome: 'You can build a prior-blocking CMP: state, versioning, revocation, Consent Mode v2, tag-manager integration, third-party embeds and a performant loader.',
    blurb: 'Blocking architecture, consent state, Consent Mode v2, SPA/perf/a11y, GTM integration, embeds & facades — each concept immediately coded in a lab.',
    items: [
      'lesson:eng1_blocking_architecture', 'lab:3', 'lesson:eng2_consent_state', 'lab:4', 'lesson:eng3_consent_mode_v2', 'lab:7', 'lesson:eng4_spa_perf_a11y', 'lesson:eng5', 'lab:12', 'lesson:eng6', 'lab:13',
    ],
  },
  {
    id: 'adtech',
    num: 4,
    title: 'AdTech — Protocols & Signals',
    outcome: 'You can decode TCF 2.4 and GPP strings, honor GPC before first paint, route consent server-side, and explain the post-cookie landscape.',
    blurb: 'TCF, GPP, RTB identity, server-side tagging, browser signals, Privacy Sandbox — with the protocol-decoding labs that make it real.',
    items: [
      'lesson:adtech1_tcf_gpp', 'lab:8', 'lab:9', 'lesson:adtech2_rtb_identity', 'lesson:adtech3_server_side', 'lab:10', 'lesson:adtech4_browser_signals', 'lab:6', 'lesson:adtech5',
    ],
  },
  {
    id: 'audit',
    num: 5,
    title: 'Auditing — Operate Like a Professional',
    outcome: 'You can run a full consent audit, produce the evidence pack, vet vendors and DPAs, and handle incidents like a pro.',
    blurb: 'Audit methodology, documents, incidents, career practice and vendor due diligence — capped by a launch-readiness audit.',
    items: [
      'lesson:audit1_methodology', 'lesson:audit2_documents', 'lesson:audit3_incidents', 'lesson:audit4_career', 'lesson:audit5', 'project:4',
    ],
  },
  {
    id: 'japan',
    num: 6,
    title: 'Japan — APPI & Consent',
    outcome: 'You can run a Japan-aware consent flow: classify cookies as 個人関連情報, gate Art. 31 matching and Art. 28 cross-border transfers, and default to 外部送信規律 notice instead of EU-style blocking.',
    blurb: 'The 個人情報保護法 from a CMP engineer\'s seat — bilingual EN + 日本語. Cookies, Article 31 matching, cross-border transfers, 匿名/仮名加工情報, then build the Japan branch of decide().',
    items: [
      'lesson:japan1_appi_basics', 'lesson:japan2_cookies_tracking', 'lesson:japan3_cross_border', 'lesson:japan4_anonymized_info', 'lesson:japan5_japan_aware_cmp', 'lab:14',
    ],
  },
  {
    id: 'capstones',
    num: 7,
    title: 'Capstones — Prove It',
    outcome: 'You ship a production-shaped CMP SDK and pass the final exam: one decide() function integrating TCF, GPP/USP, GPC, Japan\'s APPI notice-first rules (Art. 31 matching, Art. 28 transfers, 外部送信規律) and five legal regimes.',
    blurb: 'Four portfolio-grade builds. These are the things you show in interviews and audits.',
    items: ['project:1', 'project:2', 'project:3', 'project:5'],
  },
]

/* ------------------------------------------------------------------ */
/* Flat ordered index derived from the stages                          */
/* ------------------------------------------------------------------ */

function trackTitle(trackId: string): string {
  return TRACK_META.find((t) => t.id === trackId)?.title ?? trackId
}

function buildItem(key: string, stageId: string): CurriculumItem {
  const [kind, ref] = key.split(':')
  if (kind === 'lesson') {
    const lesson = LESSON_BY_ID.get(ref)
    return {
      key, kind: 'lesson', ref,
      title: lesson?.title ?? ref,
      kindLabel: 'Lesson',
      estTime: '',
      stageId,
    }
  }
  if (kind === 'lab') {
    const lab = LABS[Number(ref) - 1]
    return {
      key, kind: 'lab', ref,
      title: lab?.title ?? `Lab ${ref}`,
      kindLabel: 'Lab',
      estTime: lab?.estTime ?? '',
      stageId,
    }
  }
  const project = PROJECTS[Number(ref) - 1]
  return {
    key, kind: 'project', ref,
    title: project?.title ?? `Project ${ref}`,
    kindLabel: 'Project',
    estTime: project?.estTime ?? '',
    stageId,
  }
}

const _items: CurriculumItem[] = []
for (const stage of STAGES) {
  for (const key of stage.items) _items.push(buildItem(key, stage.id))
}

/** Every curriculum item in learning order. */
export const CURRICULUM: CurriculumItem[] = _items

const ITEM_BY_KEY = new Map(CURRICULUM.map((it) => [it.key, it]))

export function itemByKey(key: string | null | undefined): CurriculumItem | undefined {
  if (!key) return undefined
  return ITEM_BY_KEY.get(key)
}

export function itemIndex(key: string): number {
  return CURRICULUM.findIndex((it) => it.key === key)
}

export function prevKey(key: string): string | null {
  const i = itemIndex(key)
  return i > 0 ? CURRICULUM[i - 1].key : null
}

export function nextKey(key: string): string | null {
  const i = itemIndex(key)
  return i >= 0 && i < CURRICULUM.length - 1 ? CURRICULUM[i + 1].key : null
}

export function stageByKey(key: string): Stage | undefined {
  const it = itemByKey(key)
  return it ? STAGES.find((s) => s.id === it.stageId) : undefined
}

export function stageOf(lessonId: string): Stage | undefined {
  return STAGES.find((s) => s.items.includes(`lesson:${lessonId}`))
}

export function stageItems(stage: Stage): CurriculumItem[] {
  return stage.items.map((k) => ITEM_BY_KEY.get(k)!).filter(Boolean)
}

export const TOTAL_ITEMS = CURRICULUM.length

/** Helper for headers: "Web Fundamentals" etc. for a lesson item. */
export function lessonTrackTitle(lessonId: string): string {
  const lesson = LESSON_BY_ID.get(lessonId)
  return lesson ? trackTitle(lesson.track) : ''
}
