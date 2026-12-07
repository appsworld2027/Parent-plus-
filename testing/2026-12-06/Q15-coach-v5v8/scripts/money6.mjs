import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const res = {}; const b = await launch(); const p = await page(b);
await signIn(p, 'coach');
await p.getByRole('tab', { name: 'Fees', exact: true }).click();
await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor();
await p.getByRole('button', { name: 'Reconciliation', exact: true }).click(); await p.waitForTimeout(2500);
let t = await text(p); res.recon = t.slice(t.indexOf('Owner'), t.indexOf('Owner') + 2000);
res.reconButtons = await p.getByRole('button').allInnerTexts();
await shot(p, 'coach-w3-money-SC-024', 'reconciliation-dec', { full: true });
const nxt = p.getByRole('button', { name: /Next|Jan|▶/ });
if (await nxt.count()) { await nxt.first().click(); await p.waitForTimeout(2000); t = await text(p); res.reconNext = t.slice(t.indexOf('Owner'), t.indexOf('Owner') + 2000); await shot(p, 'coach-w3-money-SC-024', 'reconciliation-next-month', { full: true }); }
// parent
const q = await page(b);
await signIn(q, 'parent'); await q.waitForTimeout(5000);
t = await text(q); res.parentHome = t.slice(0, 2500); await shot(q, 'coach-w3-money-SC-029', 'parent-home', { full: true });
res.parentButtons = await q.getByRole('button').allInnerTexts(); res.parentTabs = await q.getByRole('tab').allInnerTexts();
fs.writeFileSync(RUN + '/diagnostics/money6.json', JSON.stringify({ res, diag: p.diag, pdiag: q.diag }, null, 2));
for (const [k, v] of Object.entries(res)) console.log('####', k, '\n', typeof v === 'string' ? v.slice(0, 2000) : JSON.stringify(v));
await b.close();
