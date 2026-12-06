import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const batch = `QA-${run}-Batch`; const student = `QA Student ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
const body = async () => { const t = await text(p); return t.slice(t.indexOf('· Owner') + 8).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const d = n => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + n * 86400000));
const openProfile = async () => { await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1500); await p.getByRole('button', { name: new RegExp(student) }).first().click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await openProfile();
const tryLeave = async (k, v) => { const base = await body(); const lb = p.getByRole('button', { name: 'Leave ' + batch, exact: true }); if (await lb.count()) await lb.click(); await p.waitForTimeout(600);
  await p.getByLabel(`Last class date in ${batch} (YYYY-MM-DD)`, { exact: true }).fill(v); await p.getByRole('button', { name: `Confirm leaving ${batch}`, exact: true }).click(); await p.waitForTimeout(3000);
  res[k] = diff(base, await body()).slice(0, 8); await shot(p, k.startsWith('future') ? 'coach-w1-families-SC-011' : 'coach-w1-families-Q7-001', 'leave-' + k, { full: k.startsWith('future') }); };
if (process.argv[2] !== 'skip') await tryLeave('bad', '2026-02-30');
const kb = p.getByRole('button', { name: `Keep in ${batch}`, exact: true }); 
if (process.argv[2] !== 'skip') { await tryLeave('past', d(-5)); await tryLeave('future10', d(10)); } else { const base = await body(); await tryLeave('future11', d(11)); }
for (const w of [2000, 10000, 20000]) { await p.waitForTimeout(w); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.waitForTimeout(1000); const busy = (await text(p)).includes('Please wait for the save to finish'); (res.menuBusy ||= []).push(busy); if (!busy) break; }
await shot(p, 'coach-w1-families-Q7-006', 'menu-blocked-after-leave-save', { full: false });
// Families status after future leave
if (res.menuBusy.at(-1)) { await p.getByRole('tab', { name: 'Today', exact: true }).click(); await p.waitForTimeout(1500); res.tabAfterBusy = (await text(p)).includes('Please wait'); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); } await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor({ timeout: 10000 }).catch(async () => { await p.reload(); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor({ timeout: 30000 }); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); }); await p.getByRole('button', { name: 'Families', exact: true }).click(); await p.waitForTimeout(2500);
res.familiesAfterFuture = (await body()).split('\n').filter(l => /connected|QA |Connected|invited/i.test(l)).slice(0, 10);
await shot(p, 'coach-w1-families-SC-011', 'families-after-future-leave', { full: true });
// parent still connected?
const q = await page(b); await signIn(q, 'parent'); await q.waitForTimeout(6000);
const qt = await text(q); res.parentAfterFuture = qt.split('\n').filter(l => /connected|coach|workshop|camp|cancel|QA-/i.test(l)).slice(0, 14);
await shot(q, 'coach-w1-families-SC-011', 'parent-still-connected-future-leave', { full: true });
fs.writeFileSync(RUN + '/diagnostics/leave1.json', JSON.stringify({ res, diag: p.diag, qdiag: q.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
