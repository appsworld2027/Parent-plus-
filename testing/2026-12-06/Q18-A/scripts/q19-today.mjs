// Q19 lane A1 Today: Needs you rows and taps, My week own slot (happy/negative/boundary), bell, tiles definitions, Fees plan helper. Account c1.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const W = +(process.env.W || 390);
const { browser, page, log } = await open({ width: W, height: 1600 });
const calls = []; page.on('response', r => { if (/rest\/v1\/rpc/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(process.env.ACCT || 'c1'));
const seg = async (a, len = 500) => { const b = await text(page); const i = b.indexOf(a); return i < 0 ? `[${a} not found]` : b.slice(i, i + len); };
console.log('NEEDS', await seg('Needs you', 300)); console.log('WEEK', await seg('My week', 300));
const order = await text(page); console.log('Needs-you above workspace', order.indexOf('Needs you') < order.indexOf('Your teaching workspace'));
await shot(page, 'coach-needs-you-SC-001', `01-today-${W}`);
await shot(page, 'coach-plus-week-fees-unwell-MW-01', `01-my-week-${W}`);
// own slot negative: end before start
const f = async (l, v) => page.getByLabel(l, { exact: true }).fill(v);
await f('Date', '2026-12-07'); await f('Start', '18:00'); await f('End', '17:00'); await f('Where or what', 'Q19 Home tuition');
let n = calls.length; await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(1500);
console.log('END<START', await seg('Add your own slot', 300), calls.slice(n)); await shot(page, 'coach-plus-week-fees-unwell-CP6.1-N', `01-end-before-start-${W}`);
await f('End', '19:00'); await f('Where or what', ''); n = calls.length; await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(1500);
console.log('BLANK PLACE', await seg('Add your own slot', 300), calls.slice(n)); await shot(page, 'coach-plus-week-fees-unwell-CP6.1-N', `02-blank-place-${W}`);
await f('Date', '2026-02-30'); await f('Where or what', 'Q19 Home tuition'); n = calls.length; await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(1500);
console.log('BAD DATE', await seg('Add your own slot', 300), calls.slice(n));
// happy: slot 21:15-21:45 today-ish near the 21:00 class (cancelled) and a 20:00 slot to clash with own slot
await f('Date', '2026-12-07'); await f('Start', '18:00'); await f('End', '19:00'); await f('Where or what', 'Q19 Home tuition');
n = calls.length; await page.getByRole('button', { name: 'Add to My Week' }).dblclick(); await page.waitForTimeout(2500);
console.log('ADDED', await seg('My week', 600), calls.slice(n)); await shot(page, 'coach-plus-week-fees-unwell-CP6.1-H', `01-slot-added-${W}`);
// boundary 29 minutes: another place starting 19:29 ; and 30 minutes: 19:30 next day pair
await f('Date', '2026-12-07'); await f('Start', '19:29'); await f('End', '20:00'); await f('Where or what', 'Q19 Studio B');
await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(2500);
await f('Date', '2026-12-08'); await f('Start', '18:00'); await f('End', '19:00'); await f('Where or what', 'Q19 Home tuition'); await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(2000);
await f('Date', '2026-12-08'); await f('Start', '19:30'); await f('End', '20:00'); await f('Where or what', 'Q19 Studio B'); await page.getByRole('button', { name: 'Add to My Week' }).click(); await page.waitForTimeout(2500);
console.log('BOUNDARY', await seg('My week', 1000)); await shot(page, 'coach-plus-week-fees-unwell-CP6.1-B', `01-29-vs-30-${W}`);
// needs-you tap
const fb = page.getByRole('button', { name: /children need feedback|child needs feedback/ }).first();
if (await fb.count()) { await fb.click(); await page.waitForTimeout(2500); console.log('TAP FEEDBACK', (await text(page)).replace(/^.*?☰ \| /, '').slice(0, 400)); await shot(page, 'coach-needs-you-SC-009', `01-tap-feedback-${W}`); }
console.log('console', log.console.filter(c => !/lock/.test(c)).slice(0, 5), 'failed', log.failed, 'pageerror', log.pageerror);
await browser.close();
