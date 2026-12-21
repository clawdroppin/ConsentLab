// Single source of truth for Lab 14 — the Japan-aware consent decision.
// Imported by src/content/labs.tsx (the app ships LAB14_STARTER /
// LAB14_SOLUTION and grades drafts with verifyLab14) and by
// scripts/verify-lab14.mjs (npm run verify grades the shipped strings).
// Pure TypeScript: no React and no engine imports (only a type import),
// so the Node verifier can load it directly via type-stripping, with a
// typescript-transpile fallback for older Node. Edit the gate here and
// both the app and the verifier see the same change — there is no
// second copy to forget.

import type { CheckResult } from '../types'

export const LAB14_STARTER = `// LAB 14: The Japan branch of your consent engine.
// Japan is NOT the EU. There is no ePrivacy-style "block everything
// non-essential until opt-in". Japan is NOTICE-FIRST: publication is the
// baseline for external transmission; real consent is the EXCEPTION
// (Art. 31 matching, Art. 28 foreign personal data, 要配慮個人情報).
//
// \`flow\` describes one tracker/data flow:
//   { sensitive, recipientMatches, isPersonalData, toForeign,
//     adequate, equivalentSystem, isExternalSend, firstPartySelfReturn, essential }
//   (booleans; missing flags read as false)
//
// TASK: return { mode, basis } where mode is one of:
//   'consent' — a real consent flow is required (Art. 20 / 31 / 28)
//   'notice'  — publish a 外部送信規律 notice; do NOT block (GA-like case)
//   'allow'   — essential / first-party / server-side; just run it
//
// Walk the japan5 gate table IN ORDER and return on the FIRST match:
//   1. sensitive (要配慮個人情報)            -> consent (Art. 20; never opt-out)
//   2. recipientMatches (Art. 31)            -> consent (recipient consents; you confirm + record)
//   3. isPersonalData && toForeign &&
//      !adequate && !equivalentSystem (Art. 28) -> consent (+ pre-disclosure)
//   4. isExternalSend && !firstPartySelfReturn && !essential (外部送信規律) -> notice
//   5. otherwise                             -> allow
//
// The trap: GA is 個人関連情報 (not 個人データ) sent to Google —
// that is scenario 4 (notice), NOT scenario 3 (Art. 28 consent).

function decideJP(flow) {
  // TODO: implement the Japan gate table
  return { mode: 'block', basis: 'TODO' };
}`

export const LAB14_SOLUTION = `// Lab 14 SOLUTION — the Japan branch of decide(), per the japan5 gate table.
function decideJP(flow) {
  // Order matters: sensitive > matching > cross-border > external-transmission > allow.
  // Japan is notice-first: 'notice' is the default for external sends; 'consent' only
  // for the real triggers (Art. 31 matching, Art. 28 foreign personal data, sensitive).

  // 1. Sensitive data (要配慮個人情報) — consent to ACQUIRE (Art. 20), never opt-out.
  if (flow.sensitive === true) return { mode: 'consent', basis: '要配慮個人情報: 同意で取得 (第20条)' };

  // 2. Recipient will match it to their personal data (Art. 31) — the recipient
  //    obtains consent; we confirm + record. Publication never substitutes.
  if (flow.recipientMatches === true) return { mode: 'consent', basis: '個人関連情報の突合: 提供先の同意を確認 (第31条/第30条)' };

  // 3. Personal data going foreign without adequacy or 基準適合体制 (Art. 28) —
  //    consent specific to foreign provision + pre-disclosure.
  if (flow.isPersonalData === true && flow.toForeign === true &&
      flow.adequate !== true && flow.equivalentSystem !== true) {
    return { mode: 'consent', basis: '外国への個人データ提供: 特定同意＋事前情報提供 (第28条)' };
  }

  // 4. Non-essential data sent externally, not a first-party-self-return (外部送信規律) —
  //    publish the notice; do NOT block by default.
  if (flow.isExternalSend === true && flow.firstPartySelfReturn !== true && flow.essential !== true) {
    return { mode: 'notice', basis: '外部送信規律: 日本語・平易な公表 (内容/送信先/目的)' };
  }

  // 5. Essential / first-party / server-side — allow.
  return { mode: 'allow', basis: '必須・第一パーティ・サーバーサイド: 実行' };
}`

/** Safe execution of learner code (same new Function wrapper as engine.runLearner). */
function runLearner<T>(
  code: string,
  body: string,
): { ok: boolean; value?: T; error?: string } {
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict";\n${code}\n${body}`)
    const value = fn() as T
    return { ok: true, value }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export interface Lab14Scenario {
  flow: Record<string, boolean>
  expect: string
  label: string
}

// Each flow is one tracker/data flow on a Japanese user's session.
// Expected result is the MODE decideJP must return: consent | notice | allow.
// Scenario 1 is the GA trap: a plain external send is notice, not consent.
export const LAB14_SCENARIOS: Lab14Scenario[] = [
  { flow: { isExternalSend: true, essential: false }, expect: 'notice', label: 'GA-like (個人関連情報 sent to Google) → 外部送信規律 notice — NOT consent, NOT block (the #1 Japan trap)' },
  { flow: { recipientMatches: true, isExternalSend: true, essential: false }, expect: 'consent', label: 'Ad platform will MATCH it (Art. 31) → consent (recipient consents, you confirm + record)' },
  { flow: { isPersonalData: true, toForeign: true, isExternalSend: true, essential: false }, expect: 'consent', label: 'Personal data → US vendor, no adequacy / 基準適合体制 (Art. 28) → consent + pre-disclosure' },
  { flow: { isPersonalData: true, toForeign: true, equivalentSystem: true, isExternalSend: true, essential: false }, expect: 'notice', label: '基準適合体制 recipient → Art. 28 lifted, but the external send still needs a notice' },
  { flow: { sensitive: true, isExternalSend: true, essential: false }, expect: 'consent', label: '要配慮個人情報 → consent to ACQUIRE (Art. 20) — wins over every other gate' },
  { flow: { essential: true }, expect: 'allow', label: 'Essential / strictly necessary → allow' },
  { flow: { firstPartySelfReturn: true, isExternalSend: true, essential: false }, expect: 'allow', label: 'First-party self-return → exempt from 外部送信規律 → allow' },
]

// Hardcoding trap: domestic matching (not foreign, not personal data) must
// STILL be consent under Art. 31. A naive "foreign → consent" implementation
// returns notice here.
export const LAB14_TRAP_FLOW: Record<string, boolean> = {
  recipientMatches: true, isPersonalData: false, toForeign: false, isExternalSend: true, essential: false,
}
export const LAB14_TRAP_LABEL = 'Domestic Art. 31 matching → consent (the gate is the matching rule, not "is it foreign")'

export function verifyLab14(draft: string): CheckResult[] {
  const checks: CheckResult[] = []
  for (const sc of LAB14_SCENARIOS) {
    const res = runLearner<{ mode: string; basis?: string }>(draft, `return decideJP(${JSON.stringify(sc.flow)});`)
    if (!res.ok) { checks.push({ ok: false, label: `Your code threw: ${res.error}` }); continue }
    const got = res.value
    checks.push({
      ok: got?.mode === sc.expect && typeof got?.basis === 'string' && got.basis.length > 0,
      label: `${sc.label} — expected mode "${sc.expect}"${got ? `, got "${got.mode}"` : ''}`,
    })
  }
  const trap = runLearner<{ mode: string }>(draft, `return decideJP(${JSON.stringify(LAB14_TRAP_FLOW)});`)
  checks.push({
    ok: trap.ok && trap.value?.mode === 'consent',
    label: LAB14_TRAP_LABEL,
  })
  return checks
}
