import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const batch = `QA-${run}-Batch`;
const res = {}; const b = await launch(); const p = await page(b);
const sect = async () => { const t = await text(p); const i = t.indexOf('Teaching path'); return t.slice(i, i + 1800).replace(/Trial requests[\s\S]*/, ''); };
const open = async () => { await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Open batch ' + batch, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await open();
await p.getByRole('button', { name: 'Describe how you teach', exact: true }).click(); await p.waitForTimeout(1500);
res.form = await sect(); res.inputs = await p.locator('input,textarea').evaluateAll(es => es.map(e => e.getAttribute('aria-label')).filter(x => !/Make-up|Announcement|Venue|Rent|Rental|Trial|Proposed/.test(x || '')));
res.buttons = (await p.getByRole('button').allInnerTexts()).filter(x => /path|answer|draft|approve|next|save|sample/i.test(x));
await shot(p, 'coach-w5-tutor-extras-SC-001', 'teaching-path-start', { full: true });
const ans = ['We play with soft clay and learn to roll and pinch.', 'They learn coils and simple pots.', 'Guaranteed champion results in one month.', 'They make a small pot on their own.'];
for (let i = 0; i < 4; i++) { const w = p.getByLabel('Your words (check and correct)', { exact: true }); await w.fill(ans[i]); const nx = p.getByRole('button', { name: 'Next question', exact: true }); if (i < 3 && await nx.count()) { await nx.click(); await p.waitForTimeout(800); } }
await p.getByRole('button', { name: 'Draft my path', exact: true }).click(); await p.waitForTimeout(3000);
res.draft = await sect(); await shot(p, 'coach-w5-tutor-extras-SC-002', 'teaching-path-draft-promise-answer', { full: true });
res.draftButtons = (await p.getByRole('button').allInnerTexts()).filter(x => /path|approve|save|edit|stage/i.test(x));
const ap = p.getByRole('button', { name: /Approve/ });
if (await ap.count()) { await ap.first().click(); await p.waitForTimeout(2500); res.approved = await sect(); await shot(p, 'coach-w5-tutor-extras-SC-001', 'teaching-path-approve', { full: true }); }
await p.reload(); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 }); await open();
res.afterReload = (await sect()).slice(0, 400); await shot(p, 'coach-w5-tutor-extras-Q7-015', 'teaching-path-after-reload', { full: true });
fs.writeFileSync(RUN + '/diagnostics/path1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
// Reports
await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor();
await p.getByRole('button', { name: 'Reports', exact: true }).click(); await p.waitForTimeout(2000);
await shot(p, 'coach-v8-reports-X-001', 'reports-dec', { full: true });
await p.getByRole('button', { name: /Previous/ }).click(); await p.waitForTimeout(2000);
const t = await text(p); res.reportsPrev = t.slice(t.indexOf('Reports'), t.indexOf('Reports') + 600); res.reportButtons = await p.getByRole('button').allInnerTexts();
await shot(p, 'coach-v8-reports-X-001', 'reports-previous-month', { full: true });
fs.writeFileSync(RUN + '/diagnostics/path1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(res.reportsPrev, res.reportButtons);
await b.close();
