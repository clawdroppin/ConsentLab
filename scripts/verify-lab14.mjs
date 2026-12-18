// Standalone replication of Lab 14's verify engine (runLearner + verifyLab14
// from src/content/labs.tsx) to prove the reference SOLUTION passes all
// checks and the STARTER fails. Keep the scenario list in sync with labs.tsx.
// Usage: node scripts/verify-lab14.mjs
function runLearner(code, body) {
  try {
    const fn = new Function(`"use strict";\n${code}\n${body}`);
    const value = fn();
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

function verifyLab14(draft) {
  const checks = [];
  const scenarios = [
    { flow: { isExternalSend: true, essential: false }, expect: 'notice' },
    { flow: { recipientMatches: true, isExternalSend: true, essential: false }, expect: 'consent' },
    { flow: { isPersonalData: true, toForeign: true, isExternalSend: true, essential: false }, expect: 'consent' },
    { flow: { isPersonalData: true, toForeign: true, equivalentSystem: true, isExternalSend: true, essential: false }, expect: 'notice' },
    { flow: { sensitive: true, isExternalSend: true, essential: false }, expect: 'consent' },
    { flow: { essential: true }, expect: 'allow' },
    { flow: { firstPartySelfReturn: true, isExternalSend: true, essential: false }, expect: 'allow' },
  ];
  for (const sc of scenarios) {
    const res = runLearner(draft, `return decideJP(${JSON.stringify(sc.flow)});`);
    if (!res.ok) { checks.push({ ok: false, label: 'threw: ' + res.error }); continue; }
    const got = res.value;
    checks.push({
      ok: got?.mode === sc.expect && typeof got?.basis === 'string' && got.basis.length > 0,
      label: `expected mode "${sc.expect}"${got ? `, got "${got.mode}"` : ''}`,
    });
  }
  const trap = runLearner(draft, `return decideJP({ recipientMatches: true, isPersonalData: false, toForeign: false, isExternalSend: true, essential: false });`);
  checks.push({ ok: trap.ok && trap.value?.mode === 'consent', label: 'domestic Art. 31 matching must be consent' });
  return checks;
}

const SOLUTION = `function decideJP(flow) {
  if (flow.sensitive === true) return { mode: 'consent', basis: '要配慮個人情報: 同意で取得 (第20条)' };
  if (flow.recipientMatches === true) return { mode: 'consent', basis: '個人関連情報の突合: 提供先の同意を確認 (第31条/第30条)' };
  if (flow.isPersonalData === true && flow.toForeign === true &&
      flow.adequate !== true && flow.equivalentSystem !== true) {
    return { mode: 'consent', basis: '外国への個人データ提供: 特定同意＋事前情報提供 (第28条)' };
  }
  if (flow.isExternalSend === true && flow.firstPartySelfReturn !== true && flow.essential !== true) {
    return { mode: 'notice', basis: '外部送信規律: 日本語・平易な公表 (内容/送信先/目的)' };
  }
  return { mode: 'allow', basis: '必須・第一パーティ・サーバーサイド: 実行' };
}`;

const STARTER = `function decideJP(flow) {
  // TODO: implement the Japan gate table
  return { mode: 'block', basis: 'TODO' };
}`;

for (const [name, code, expectPass] of [['SOLUTION', SOLUTION, true], ['STARTER', STARTER, false]]) {
  const checks = verifyLab14(code);
  const passed = checks.filter(c => c.ok).length;
  const allPass = passed === checks.length;
  const verdict = allPass === expectPass ? 'OK' : '!! MISMATCH !!';
  console.log(`${name}: ${passed}/${checks.length} passing -> ${allPass ? 'ALL PASS' : 'HAS FAILURES'}  [expected ${expectPass ? 'ALL PASS' : 'HAS FAILURES'}]  ${verdict}`);
  if (!allPass) checks.forEach(c => { if (!c.ok) console.log('   FAIL:', c.label); });
  if (allPass !== expectPass) process.exitCode = 1;
}
