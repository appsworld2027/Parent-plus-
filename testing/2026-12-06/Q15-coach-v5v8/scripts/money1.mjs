// Money V5: payment details (UPI) validation + save + reload; fee plan versions boundaries.
import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN } from './lib.mjs';
const res = {}; const b = await launch(); const p = await page(b);
await signIn(p, 'coach');
async function openPlan() {
  await p.getByRole('tab', { name: 'Fees', exact: true }).click();
  await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor();
  await p.getByRole('button', { name: 'Fee plan', exact: true }).click();
  await p.getByLabel('UPI id', { exact: true }).waitFor();
}
await openPlan();
const upi = p.getByLabel('UPI id', { exact: true }), nm = p.getByLabel('Name families see', { exact: true });
const save = p.getByRole('button', { name: 'Save payment details', exact: true });
const cases = [['empty', '', 'QA Coach'], ['no-at', 'not-a-upi-id', 'QA Coach'], ['at-only', '@bank', 'QA Coach'], ['no-handle', 'name@', 'QA Coach'], ['space', 'na me@bank', 'QA Coach'], ['script', '<script>alert(1)</script>@bank', 'QA Coach'], ['long', 'a'.repeat(300) + '@bank', 'QA Coach'], ['valid-empty-name', 'qa-coach@examplebank', '']];
for (const [k, u, n] of cases) {
  await upi.fill(u); await nm.fill(n); await save.click(); await p.waitForTimeout(1500);
  const t = await text(p); const m = t.split('\n').filter(l => /valid|UPI|name|enter|required|saved|could not|too long/i.test(l)).slice(0, 6);
  res['upi-' + k] = m; res['upi-' + k + '-shot'] = await shot(p, 'coach-w3-money-Q7-001', 'upi-' + k);
}
await upi.fill('qa-coach.q15@examplebank'); await nm.fill('QA Coach Q15');
const t0 = Date.now(); await save.click();
await p.getByText(/saved/i).first().waitFor({ timeout: 15000 }).catch(() => {});
res.saveMs = Date.now() - t0;
res.upiSaved = (await text(p)).split('\n').filter(l => /saved|UPI|could not/i.test(l)).slice(0, 6);
res.upiSavedShot = await shot(p, 'coach-w3-money-SC-028', 'upi-saved');
// double save (same values) -> idempotent
await save.click(); await save.click(); await p.waitForTimeout(2000);
res.upiDouble = (await text(p)).split('\n').filter(l => /saved|could not|error/i.test(l)).slice(0, 6);
await p.reload(); await p.getByRole('tab', { name: 'Fees', exact: true }).waitFor({ timeout: 30000 });
await openPlan(); await p.waitForTimeout(1500);
res.upiAfterReload = [await upi.inputValue(), await nm.inputValue()];
res.upiReloadShot = await shot(p, 'coach-w3-money-SC-028', 'upi-after-reload');
// fee plan versions
const fee = p.getByLabel('New monthly fee in rupees', { exact: true }), from = p.getByLabel('Starts on (YYYY-MM-DD)', { exact: true });
const saveFee = p.getByRole('button', { name: 'Save new fee', exact: true });
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
const feeCases = [['zero', '0', tomorrow], ['negative', '-100', tomorrow], ['letters', 'abc', tomorrow], ['huge', '99999999999', tomorrow], ['decimal', '1200.555', tomorrow], ['past-date', '1500', yesterday], ['bad-date', '1500', '2026-13-45'], ['empty', '', '']];
const batchSel = p.getByText('QA-q', { exact: false });
for (const [k, a, d] of feeCases) {
  await fee.fill(a); await from.fill(d); await saveFee.click(); await p.waitForTimeout(1500);
  const t = await text(p); res['fee-' + k] = t.split('\n').filter(l => /fee|amount|date|past|valid|enter|saved|could not|rupee|start/i.test(l)).slice(0, 8);
  res['fee-' + k + '-shot'] = await shot(p, 'coach-w3-money-SC-021', 'fee-' + k);
}
fs.writeFileSync(RUN + '/diagnostics/money1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
