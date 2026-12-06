import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const batch = `QA-${run}-Batch`;
const res = {}; const b = await launch(); const p = await page(b);
const body = async () => { const t = await text(p); return t.slice(t.indexOf('· Owner') + 8).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const open = async () => { await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Open batch ' + batch, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await open(); let base = await body();
const F = l => p.getByLabel(l, { exact: true });
await F('Venue').fill('QA Community Hall'); await F('Rent or booking note').fill('Fictional rent 3000 a month');
await p.getByRole('button', { name: 'Save venue note', exact: true }).click(); await p.waitForTimeout(2500);
res.venue = diff(base, await body()); await shot(p, 'coach-w4-business-SC-016', 'venue-note-saved');
const d = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
for (const [k, v] of [['bad', '2026-02-30'], ['past', d(-3)], ['d46', d(46)], ['d44', d(44)]]) {
  base = await body(); await F('Rental end date').fill(v); await p.getByRole('button', { name: 'Save rental end', exact: true }).click(); await p.waitForTimeout(2500);
  res['rent-' + k] = diff(base, await body()); await shot(p, 'coach-w4-business-SC-015', 'rental-end-' + k, { full: k === 'd44' });
}
// Today / My Week warning?
await p.getByRole('tab', { name: 'Today', exact: true }).click(); await p.waitForTimeout(4000);
res.todayRental = (await text(p)).split('\n').filter(l => /rent|venue|ends|hall/i.test(l));
await shot(p, 'coach-w4-business-SC-015', 'today-after-rental-44', { full: true });
// trial request form
await open(); base = await body();
await p.getByRole('button', { name: 'Add a trial request', exact: true }).click(); await p.waitForTimeout(1500);
res.trialForm = diff(base, await body()); res.trialInputs = await p.locator('input,textarea,select').evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
await shot(p, 'coach-w4-business-Q7-001', 'trial-form', { full: true });
fs.writeFileSync(RUN + '/diagnostics/batch2.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
