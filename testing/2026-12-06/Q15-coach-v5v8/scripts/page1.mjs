import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv();
const res = {}; const b = await launch(); const p = await page(b);
const body = async () => { const t = await text(p); const i = t.indexOf('· Owner'); return t.slice(i + 8, i + 3000).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await menu('My Class Page');
const base = await body();
const F = l => p.getByLabel(l, { exact: true }); const save = p.getByRole('button', { name: 'Save draft', exact: true });
const good = { Activity: 'Clay modelling', 'About your classes': 'Small friendly clay classes for young children, learning by doing with plenty of time to play.', 'Age group': '4 to 7', 'Area or city': 'Indiranagar, Bengaluru', 'Price note': 'Fictional 1500 per month' };
const fill = async (o) => { for (const [k, v] of Object.entries({ ...good, ...o })) await F(k).fill(v); };
const cases = { aboutShort: { 'About your classes': 'Too short' }, aboutLong: { 'About your classes': 'x'.repeat(601) }, phone: { 'About your classes': 'Call me on 98765 43210 for a seat in the class anytime.' }, street: { 'Area or city': 'Flat 12B, 4th Cross Road' }, email: { 'About your classes': 'Write to me at coach.fictional@example.test about the clay classes.' }, childName: { 'About your classes': `${'QA Student ' + run} loves our clay classes and so will your child.` }, script: { Activity: '<img src=x onerror=alert(1)>' }, promise: { 'About your classes': 'Guaranteed results: your child will become a champion artist in a month.' } };
for (const [k, o] of Object.entries(cases)) { await fill(o); await save.click(); await p.waitForTimeout(2500); res[k] = diff(base, await body()); await shot(p, 'coach-w4-business-SC-022', 'classpage-' + k); }
await fill({}); await save.dblclick(); await p.waitForTimeout(3000); res.valid = diff(base, await body()); await shot(p, 'coach-w4-business-SC-021', 'classpage-valid-draft', { full: true });
const share = p.getByRole('button', { name: 'Share page by link', exact: true });
res.shareDisabled = await share.isDisabled(); if (!res.shareDisabled) { await share.click(); await p.waitForTimeout(2500); res.share = diff(base, await body()); }
await shot(p, 'coach-w4-business-SC-021', 'classpage-share-unverified', { full: true });
await p.getByRole('button', { name: 'Preview what parents see', exact: true }).click(); await p.waitForTimeout(2000);
res.preview = (await body()).slice(0, 1500); await shot(p, 'coach-w4-business-SC-021', 'classpage-preview', { full: true });
await p.reload(); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor({ timeout: 30000 }); await menu('My Class Page');
res.afterReload = await F('About your classes').inputValue(); await shot(p, 'coach-w4-business-SC-021', 'classpage-after-reload');
fs.writeFileSync(RUN + '/diagnostics/page1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
