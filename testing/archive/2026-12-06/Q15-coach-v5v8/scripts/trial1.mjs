import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const batch = `QA-${run}-Batch`;
const res = {}; const b = await launch(); const p = await page(b);
const sect = async () => { const t = await text(p); const i = t.indexOf('Trial requests'); return t.slice(i, i + 1500).replace(/Add existing students[\s\S]*/, ''); };
const open = async () => { await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Open batch ' + batch, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await open();
const F = l => p.getByLabel(l, { exact: true });
const add = async (n, ph, note) => { if (await p.getByRole('button', { name: 'Add a trial request', exact: true }).isVisible().catch(()=>false)) await p.getByRole('button', { name: 'Add a trial request', exact: true }).click(); await p.waitForTimeout(600); await F('Trial child name').fill(n); await F('Trial guardian phone').fill(ph); await F('Trial note').fill(note); const s = p.getByRole('button', { name: 'Save trial request', exact: true }); if (await s.isDisabled()) return 'DISABLED'; await s.click(); await p.waitForTimeout(2500); return 'clicked'; };
for (const [k, a] of Object.entries({ empty: ['', '', ''], badPhone: ['QA Trial Kid', '12', ''], sameAsEnrolled: [`QA Student ${run}`, '9000000009', ''], script: ['<b>x</b>', '9000000002', '<script>alert(1)</script>'] })) { res['add-' + k] = [await add(...a), ...(await sect()).split('\n').slice(0, 12)]; await shot(p, 'coach-w4-business-Q7-001', 'trial-' + k); const c = p.getByRole('button', { name: 'Cancel', exact: true }); if (await c.isVisible().catch(()=>false)) await c.click(); }
res.addValid = [await add(`QA Trial Kid ${run}`, '9000000003', 'Fictional trial'), ...(await sect()).split('\n').slice(0, 14)];
await shot(p, 'coach-w4-business-SC-001', 'trial-added', { full: true });
res.trialButtons = (await p.getByRole('button').allInnerTexts()).filter(x => /trial|accept|decline|propose|enrol|hold/i.test(x));
fs.writeFileSync(RUN + '/diagnostics/trial1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
