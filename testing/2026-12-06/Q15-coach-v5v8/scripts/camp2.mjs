import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const student = `QA Student ${run}`; const camp = `QA Clay Camp ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
const sect = async () => { const t = await text(p); const i = t.indexOf('Workshops and camps'); return t.slice(i, i + 1800).replace(/Thoughtful[\s\S]*/, ''); };
const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await p.waitForTimeout(8000);
await menu('Workshops');
res.view = await sect(); await shot(p, 'coach-w5-tutor-extras-SC-005', 'camp-after-today-loaded', { full: true });
const kit = p.getByRole('checkbox', { name: `Include kit for ${student} in ${camp}` });
res.kitCount = await kit.count();
if (res.kitCount) {
  await kit.first().click();
  await p.getByRole('button', { name: `Enrol ${student} in ${camp}` }).first().dblclick(); await p.waitForTimeout(4000);
  res.enrolled = await sect(); await shot(p, 'coach-w5-tutor-extras-SC-005', 'camp-enrolled-fee-and-kit-lines', { full: true });
  await p.getByRole('button', { name: `Enrol ${student} in ${camp}` }).first().click().catch(()=>{}); await p.waitForTimeout(3000);
  res.enrolAgain = (await sect()).split('\n').slice(-6); await shot(p, 'coach-w5-tutor-extras-Q7-012', 'camp-enrol-again');
  await p.getByRole('button', { name: `Cancel ${camp}` }).first().click(); await p.waitForTimeout(600);
  await p.getByRole('button', { name: `Confirm cancel ${camp}` }).click(); await p.waitForTimeout(2500);
  res.cancelNoReason = (await sect()).split('\n').slice(-4); await shot(p, 'coach-w5-tutor-extras-SC-005', 'camp-cancel-no-reason');
  await p.getByLabel(`Reason for cancelling ${camp}`).fill('QA: venue unavailable');
  await p.getByRole('button', { name: `Confirm cancel ${camp}` }).click(); await p.waitForTimeout(3000);
  res.cancelled = await sect(); await shot(p, 'coach-w5-tutor-extras-SC-005', 'camp-cancelled-families-told', { full: true });
}
// reload directly on Workshops (fresh) -> are students listed?
await p.reload(); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor({ timeout: 30000 });
await menu('Workshops'); res.afterReloadKit = await p.getByRole('button', { name: new RegExp(`^Enrol `) }).count();
await shot(p, 'coach-w5-tutor-extras-Q7-015', 'camp-after-reload');
fs.writeFileSync(RUN + '/diagnostics/camp2.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
