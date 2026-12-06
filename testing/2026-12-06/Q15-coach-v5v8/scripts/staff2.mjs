import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run, accounts } = priv(); const batch = `QA-${run}-Batch`;
const res = {}; const b = await launch(); const p = await page(b);
const st = async () => { const t = await text(p); const i = t.indexOf('Assistants'); return t.slice(i, i + 2000).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const menu = async (pg, row) => { await pg.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await pg.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await pg.getByRole('button', { name: row, exact: true }).click(); await pg.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await menu(p, 'Staff and roles');
await p.getByRole('checkbox', { name: 'Batch ' + batch }).nth(1).click();
const base = await st();
const ae = p.getByLabel('Assistant email', { exact: true }), ad = p.getByLabel('Access days', { exact: true }), aa = p.getByRole('button', { name: 'Add assistant', exact: true });
for (const [k, d] of [['days-0', '0'], ['days-neg', '-3'], ['days-letters', 'abc'], ['days-huge', '99999'], ['days-ok-unknown-user', '7']]) {
  await ae.fill(`qa-nobody-${run}@example.test`); await ad.fill(d); await aa.click(); await p.waitForTimeout(2500);
  res['asst-' + k] = diff(base, await st()); await shot(p, 'coach-w4-business-Q7-002', 'assistant-' + k);
}
fs.writeFileSync(RUN + '/diagnostics/staff2.json', JSON.stringify({ res, diag: p.diag }, null, 2));
// staff (Coach role) signs in
const q = await page(b);
await signIn(q, 'staff'); await q.waitForTimeout(8000);
const t = await text(q); res.staffHome = t.slice(0, 1500);
res.staffTabs = await q.getByRole('tab').allInnerTexts();
await shot(q, 'coach-w4-business-SC-011', 'staff-coach-role-home', { full: true });
res.staffFeesTab = await q.getByRole('tab', { name: 'Fees', exact: true }).count();
const m = q.getByRole('button', { name: 'Open support and diagnostics', exact: true });
if (await m.count()) { await m.click(); await q.waitForTimeout(2000); res.staffMenu = (await text(q)).split('\n').filter(l => l.length > 2).slice(0, 60).join(' | '); await shot(q, 'coach-w4-business-SC-011', 'staff-coach-role-menu', { full: true }); }
fs.writeFileSync(RUN + '/diagnostics/staff2.json', JSON.stringify({ res, diag: p.diag, qdiag: q.diag }, null, 2));
console.log(JSON.stringify(res, null, 1).replaceAll(accounts.staff.email, '[staff-email]'));
await b.close();
