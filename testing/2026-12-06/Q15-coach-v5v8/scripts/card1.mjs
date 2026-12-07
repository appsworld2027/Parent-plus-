import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const student = `QA Student ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await p.waitForTimeout(3000); await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(4000);
await p.getByRole('button', { name: new RegExp(student) }).first().click(); await p.waitForTimeout(3000);
const t = await text(p); const i = t.indexOf(student + ' · December'); res.card = t.slice(i, i + 1500);
res.buttons = (await p.getByRole('button').allInnerTexts()).filter(x => /card|approve|withdraw|idea|skill/i.test(x));
const el = p.getByText(student + ' · December', { exact: true }); if (await el.count()) await el.first().scrollIntoViewIfNeeded();
await shot(p, 'coach-w5-tutor-extras-SC-003', 'monthly-card-on-profile');
const ap = p.getByRole('button', { name: /Approve/ }); res.approveCount = await ap.count();
if (res.approveCount) { await ap.first().click(); await p.waitForTimeout(2500); const t2 = await text(p); const j = t2.indexOf(student + ' · December'); res.afterApprove = t2.slice(j, j + 900); await shot(p, 'coach-w5-tutor-extras-SC-003', 'monthly-card-approve-attempt'); }
fs.writeFileSync(RUN + '/diagnostics/card1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
