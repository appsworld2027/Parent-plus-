import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const student = `QA Student ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
const msgs = async () => (await text(p)).split('\n').filter(l => /balance|amount|reason|recorded|reversed|credit|dispute|void|not saved|enter|more than|refused|cannot|already|must|receipt/i.test(l)).slice(0, 14);
await signIn(p, 'coach');
await p.getByRole('tab', { name: 'Fees', exact: true }).click();
await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor();
// open the Jan invoice: month chip Jan
await p.getByRole('button', { name: 'Jan', exact: true }).click(); await p.waitForTimeout(1000);
await p.getByRole('button', { name: 'Open invoice for ' + student, exact: true }).first().click(); await p.waitForTimeout(1500);
res.head = (await text(p)).split('\n').slice(4, 8);
await p.getByRole('button', { name: 'Record manual payment', exact: true }).click(); await p.waitForTimeout(800);
for (const el of await p.locator('input,textarea,select').all()) (res.payInputs ||= []).push(await el.getAttribute('aria-label'));
const amt = p.getByRole('textbox', { name: 'Amount received (₹)', exact: true });
const review = p.getByRole('button', { name: 'Review manual payment', exact: true });
for (const [k, v] of [['zero', '0'], ['negative', '-5'], ['letters', 'abc'], ['paise3', '0.001'], ['over', '99999'], ['huge', '1e12'], ['empty', '']]) {
  await amt.fill(v); await review.click(); await p.waitForTimeout(900);
  res['pay-' + k] = await msgs(); await shot(p, 'coach-w3-money-SC-011', 'pay-' + k);
  const c = p.getByRole('button', { name: 'Confirm fee save', exact: true });
  if (await c.isVisible().catch(() => false)) { res['pay-' + k + '-confirmShown'] = true; await c.click(); await p.waitForTimeout(2500); res['pay-' + k + '-afterConfirm'] = await msgs(); await shot(p, 'coach-w3-money-SC-011', 'pay-' + k + '-after-confirm');
    if (await p.getByRole('button', { name: 'Record manual payment', exact: true }).isVisible().catch(()=>false)) await p.getByRole('button', { name: 'Record manual payment', exact: true }).click(); }
}
// part payment 500 with double-tap confirm
await amt.fill('500'); await review.click(); await p.waitForTimeout(800);
await shot(p, 'coach-w3-money-SC-011', 'part-500-review');
const t0 = Date.now();
await p.getByRole('button', { name: 'Confirm fee save', exact: true }).dblclick(); await p.waitForTimeout(3500);
res.partMs = Date.now() - t0;
res.part = await msgs(); res.receiptCount = await p.getByTestId('fee-receipt').count();
await shot(p, 'coach-w3-money-SC-011', 'part-500-recorded', { full: true });
await shot(p, 'coach-w3-money-Q7-009', 'double-tap-one-receipt', { full: true });
// void with live receipt
const rsn = p.getByRole('textbox', { name: 'Reason (required)', exact: true });
res.reasonBoxes = await rsn.count();
await rsn.last().fill('QA void attempt with live receipt');
await p.getByRole('button', { name: 'Void invoice', exact: true }).click(); await p.waitForTimeout(800);
if (await p.getByRole('button', { name: 'Confirm fee save', exact: true }).isVisible().catch(()=>false)) { await p.getByRole('button', { name: 'Confirm fee save', exact: true }).click(); await p.waitForTimeout(2500); }
res.voidLive = await msgs(); await shot(p, 'coach-w3-money-SC-017', 'void-with-live-receipt', { full: true });
// dispute without reason
await rsn.last().fill('');
await p.getByRole('button', { name: 'Open dispute', exact: true }).click(); await p.waitForTimeout(900);
res.disputeBlank = await msgs(); await shot(p, 'coach-w3-money-SC-013', 'dispute-blank-reason');
// credit note: over balance, blank reason, equal
const ca = p.getByLabel('Credit amount in rupees', { exact: true }), cr = p.getByLabel('Credit reason', { exact: true });
const ic = p.getByRole('button', { name: 'Issue credit note', exact: true });
await ca.fill('2001'); await cr.fill('QA credit over balance'); await ic.click(); await p.waitForTimeout(1500);
res.creditOver = await msgs(); await shot(p, 'coach-w3-money-SC-014', 'credit-over-balance');
await ca.fill('100'); await cr.fill(''); await ic.click(); await p.waitForTimeout(1500);
res.creditBlank = await msgs(); await shot(p, 'coach-w3-money-SC-014', 'credit-blank-reason');
await ca.fill('100'); await cr.fill('QA sibling credit'); await ic.click(); await p.waitForTimeout(1200);
if (await p.getByRole('button', { name: 'Confirm fee save', exact: true }).isVisible().catch(()=>false)) { await p.getByRole('button', { name: 'Confirm fee save', exact: true }).click(); }
await p.waitForTimeout(2500);
res.creditOk = await msgs(); await shot(p, 'coach-w3-money-SC-014', 'credit-100-issued', { full: true });
// reversal: blank then valid then second reversal
const rev = p.getByRole('button', { name: 'Reverse', exact: true });
res.reverseButtons = await rev.count();
if (res.reverseButtons) {
  await rev.first().click(); await p.waitForTimeout(800);
  await rsn.first().fill(''); 
  const rc = p.getByRole('button', { name: 'Review correction', exact: true });
  await rc.click(); await p.waitForTimeout(900);
  res.reverseBlank = await msgs(); await shot(p, 'coach-w3-money-SC-012', 'reverse-blank-reason');
  await rsn.first().fill('QA reversal: entered by mistake'); await rc.click(); await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Confirm fee save', exact: true }).click(); await p.waitForTimeout(2500);
  res.reverseOk = await msgs(); await shot(p, 'coach-w3-money-SC-012', 'reverse-done', { full: true });
  res.reverseButtonsAfter = await rev.count();
}
const t = await text(p); res.final = t.slice(t.indexOf('Owner'), t.indexOf('Owner') + 2200);
fs.writeFileSync(RUN + '/diagnostics/money4.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
