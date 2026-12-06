import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const student = `QA Student ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
const body = async () => { const t = await text(p); const i = t.indexOf('Owner'); return t.slice(i, i + 2600); };
await signIn(p, 'coach');
await p.getByRole('tab', { name: 'Fees', exact: true }).click();
await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor();
await p.getByRole('button', { name: 'Jan', exact: true }).click(); await p.waitForTimeout(1000);
await p.getByRole('button', { name: 'Open invoice for ' + student, exact: true }).first().click(); await p.waitForTimeout(1500);
// dispute with reason
await p.getByRole('textbox', { name: 'Reason (required)', exact: true }).last().fill('QA dispute: family says they paid in cash');
await p.getByRole('button', { name: 'Open dispute', exact: true }).click(); await p.waitForTimeout(1200);
if (await p.getByRole('button', { name: 'Confirm fee save', exact: true }).isVisible().catch(()=>false)) { await p.getByRole('button', { name: 'Confirm fee save', exact: true }).click(); }
await p.waitForTimeout(2500);
res.dispute = await body(); await shot(p, 'coach-w3-money-SC-013', 'dispute-with-reason', { full: true });
// full payment 2400 -> paid
await p.getByRole('button', { name: 'Record manual payment', exact: true }).click(); await p.waitForTimeout(600);
await p.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('2400');
await p.getByRole('button', { name: 'Review manual payment', exact: true }).click(); await p.waitForTimeout(600);
await p.getByRole('button', { name: 'Confirm fee save', exact: true }).click(); await p.waitForTimeout(3000);
res.paid = await body(); await shot(p, 'coach-w3-money-SC-011', 'paid-in-full', { full: true });
// receipt preview
const prev = p.getByRole('button', { name: /Preview receipt/ });
if (await prev.count()) { await prev.first().click(); await p.waitForTimeout(1500); res.receiptPreview = await body(); await shot(p, 'coach-w3-money-SC-028', 'receipt-preview', { full: true });
  res.waLinks = await p.locator('a[href*="wa.me"], a[href*="whatsapp"]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  res.buttons = await p.getByRole('button').allInnerTexts(); }
const vr = p.getByRole('button', { name: 'View receipt' });
if (await vr.count()) { await vr.first().click(); await p.waitForTimeout(1500); res.viewReceipt = await body(); await shot(p, 'coach-w3-money-SC-028', 'view-receipt', { full: true });
  res.waLinks2 = await p.locator('a[href*="wa.me"], a[href*="whatsapp"]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  res.buttons2 = await p.getByRole('button').allInnerTexts(); }
fs.writeFileSync(RUN + '/diagnostics/money5.json', JSON.stringify({ res, diag: p.diag }, null, 2));
for (const [k, v] of Object.entries(res)) console.log('####', k, '\n', typeof v === 'string' ? v.slice(0, 1800) : JSON.stringify(v));
await b.close();
