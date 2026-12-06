import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const batch = `QA-${run}-Batch`; const kid = `QA Trial Kid ${run}`;
const res = {}; const b = await launch(); const p = await page(b);
const sect = async () => { const t = await text(p); const i = t.indexOf('Trial requests'); return t.slice(i, i + 2500).replace(/Add existing students[\s\S]*/, ''); };
const open = async () => { await p.getByRole('tab', { name: 'Students', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Batches', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Open batch ' + batch, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await open();
await p.getByRole('button', { name: 'Propose a time for ' + kid, exact: true }).click(); await p.waitForTimeout(1500);
res.emptyPropose = (await sect()).split('\n').filter(l => /enter|time|day|propos/i.test(l)).slice(0, 4);
await p.getByLabel('Proposed day and time for ' + kid, { exact: true }).fill('Saturday 12 Dec, 10:00');
await p.getByRole('button', { name: 'Propose a time for ' + kid, exact: true }).dblclick(); await p.waitForTimeout(3000);
res.proposed = (await sect()).split('\n').filter(l => l.includes(kid) || /propos|accept|hold|seat/i.test(l)).slice(0, 14);
await shot(p, 'coach-w4-business-SC-005', 'trial-proposed', { full: true });
const acc = p.getByRole('button', { name: new RegExp('Accept.*' + kid) });
res.acceptCount = await acc.count();
if (res.acceptCount) { await acc.first().dblclick(); await p.waitForTimeout(3000); res.accepted = (await sect()).split('\n').filter(l => l.includes(kid) || /hold|seat|48|accepted|enrol/i.test(l)).slice(0, 14); await shot(p, 'coach-w4-business-SC-001', 'trial-accepted-hold', { full: true }); }
const en = p.getByRole('button', { name: new RegExp('Enrol.*' + kid) });
res.enrolCount = await en.count();
if (res.enrolCount) { await en.first().click(); await p.waitForTimeout(3000); res.enrolled = (await sect()).split('\n').filter(l => l.includes(kid) || /enrol|warning|same|already/i.test(l)).slice(0, 10); await shot(p, 'coach-w4-business-SC-008', 'trial-enrolled', { full: true }); }

res.proposeForm = await p.locator('input,select').evaluateAll(es => es.map(e => e.getAttribute('aria-label')).filter(x => /trial|propos|slot|time|date/i.test(x || '')));
res.afterProposeClick = (await sect()).split('\n').filter(l => /kid|propos|time|date|slot|class/i.test(l)).slice(0, 12);
await shot(p, 'coach-w4-business-SC-005', 'trial-propose-form', { full: true });
res.buttons = (await p.getByRole('button').allInnerTexts()).filter(x => /trial|accept|propos|enrol|hold|save|class/i.test(x));
fs.writeFileSync(RUN + '/diagnostics/trial2.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
