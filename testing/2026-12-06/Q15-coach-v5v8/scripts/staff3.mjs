import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run, accounts } = priv();
const res = {}; const b = await launch(); const q = await page(b);
const body = async () => { const t = await text(q); const i = t.indexOf('· Coach'); return t.slice(i + 8, i + 1500).replace(/Thoughtful[\s\S]*/, ''); };
const menu = async (row) => { await q.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await q.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await q.getByRole('button', { name: row, exact: true }).click(); await q.waitForTimeout(3000); };
await signIn(q, 'staff'); await q.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 }); await q.waitForTimeout(5000);
await q.getByRole('tab', { name: 'Students', exact: true }).click(); await q.waitForTimeout(3000);
res.students = await body(); await shot(q, 'coach-w4-business-SC-012', 'staff-coach-students', { full: true });
await q.getByRole('tab', { name: 'Schedule', exact: true }).click(); await q.waitForTimeout(3000);
res.schedule = await body(); await shot(q, 'coach-w4-business-SC-012', 'staff-coach-schedule', { full: true });
for (const r of ['Workshops', 'Families', 'Reports', 'Child cards', 'My Teaching Path']) { await menu(r); res[r] = await body(); await shot(q, 'coach-w4-business-SC-012', 'staff-coach-' + r.toLowerCase().replace(/\W+/g, '-'), { full: true }); }
fs.writeFileSync(RUN + '/diagnostics/staff3.json', JSON.stringify({ res, diag: q.diag }, null, 2));
for (const [k, v] of Object.entries(res)) console.log('####', k, '\n', v.slice(0, 1000));
console.log(q.diag.http4xx5xx);
await b.close();
