import fs from 'node:fs';
import { launch, page, signIn, text, shot, RUN, priv } from './lib.mjs';
const { run } = priv();
const res = {}; const b = await launch(); const p = await page(b);
p.on('response', async r => { if (/save_coach_page|provider_profile|save_provider|submit/.test(r.url()) && r.status() >= 400) (res.errs ||= []).push(r.status() + ' ' + new URL(r.url()).pathname + ' ' + (await r.text()).slice(0, 160)); });
const body = async () => { const t = await text(p); const i = t.indexOf('· Owner'); return t.slice(i + 8, i + 3000).replace(/Thoughtful[\s\S]*/, ''); };
const diff = (a, bb) => bb.split('\n').filter(l => !a.split('\n').includes(l));
const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForTimeout(2500); };
await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
await menu('Profile and verification');
res.profileView = (await body()).slice(0, 1200);
const base = await body(); const F = l => p.getByLabel(l, { exact: true }); const save = p.getByRole('button', { name: 'Save profile', exact: true });
const good = { 'Full name': 'Fictional Coach Q15', 'Phone number': '9000000001', 'About you': 'Fictional coach for QA testing of clay classes for small children.', 'Sports you coach': 'Clay modelling', 'Years of experience': '5' };
const fill = async (o) => { for (const [k, v] of Object.entries({ ...good, ...o })) await F(k).fill(v); };
for (const [k, o] of Object.entries({ emptyName: { 'Full name': '' }, badPhone: { 'Phone number': '12ab' }, yearsNeg: { 'Years of experience': '-1' }, yearsHuge: { 'Years of experience': '200' }, yearsLetters: { 'Years of experience': 'ten' } })) {
  await fill(o); await save.click(); await p.waitForTimeout(2500); res[k] = diff(base, await body()); await shot(p, 'coach-w4-business-Q7-002', 'profile-' + k);
}
await fill({}); await save.dblclick(); await p.waitForTimeout(3500); res.valid = diff(base, await body()); await shot(p, 'coach-w4-business-SC-021', 'profile-saved', { full: true });
const sub = p.getByRole('button', { name: 'Submit for review', exact: true });
res.submitDisabled = await sub.isDisabled(); if (!res.submitDisabled) { await sub.click(); await p.waitForTimeout(3000); res.submit = diff(base, await body()); }
await shot(p, 'coach-w4-business-SC-021', 'profile-submit-without-documents', { full: true });
// class page again
await menu('My Class Page'); const base2 = await body();
const G = { Activity: 'Clay modelling', 'About your classes': 'Small friendly clay classes for young children, learning by doing with plenty of time to play.', 'Age group': '4 to 7', 'Area or city': 'Indiranagar, Bengaluru', 'Price note': 'Fictional 1500 per month' };
const fill2 = async (o) => { for (const [k, v] of Object.entries({ ...G, ...o })) await F(k).fill(v); };
const sv = p.getByRole('button', { name: 'Save draft', exact: true });
for (const [k, o] of Object.entries({ aboutLong: { 'About your classes': 'x'.repeat(601) }, script: { Activity: '<img src=x onerror=alert(1)>' }, promise: { 'About your classes': 'Guaranteed results: your child will become a champion artist in a month.' } })) { await fill2(o); await sv.click(); await p.waitForTimeout(2500); res['cp-' + k] = diff(base2, await body()); await shot(p, 'coach-w4-business-SC-022', 'classpage-after-profile-' + k); }
await fill2({}); await sv.dblclick(); await p.waitForTimeout(3000); res['cp-valid'] = diff(base2, await body()); await shot(p, 'coach-w4-business-SC-021', 'classpage-valid-after-profile', { full: true });
await p.reload(); await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).waitFor({ timeout: 30000 }); await menu('My Class Page');
res.cpAfterReload = await F('About your classes').inputValue(); await shot(p, 'coach-w4-business-SC-021', 'classpage-after-reload');
fs.writeFileSync(RUN + '/diagnostics/profile1.json', JSON.stringify({ res, diag: p.diag }, null, 2));
console.log(JSON.stringify(res, null, 1));
await b.close();
