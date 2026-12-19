// Q26 J1: class form negatives, boundary classes (midnight, month end), double save of a new class.
import { browser, session, shot, text, toClasses, rec } from './jlib.mjs';
const b = await browser(); const { page, log, ctx } = await session(b, 'qa-q26-r1-coach@example.test');
console.log('signin ms', log.signin);
const f = (l, v) => page.getByLabel(l, { exact: true }).fill(v);
async function form() { await toClasses(page); await page.getByRole('button', { name: 'Add a class' }).click(); await page.getByLabel('Start date (YYYY-MM-DD)').waitFor(); }
async function save(n) { const w = log.writes.length; await page.getByRole('button', { name: 'Save class' }).click(); await page.waitForTimeout(3500); const t = await text(page); await shot(page, n); return { t, writes: log.writes.slice(w) }; }
await form();
await f('Start date (YYYY-MM-DD)', '2026-02-30'); let r = await save('core-classes-attendance-X-003--01-invalid-date');
console.log('INVALID DATE', r.writes, (r.t.match(/[^\n]*(date|valid|real)[^\n]*/gi) || []).slice(0, 4));
await f('Start date (YYYY-MM-DD)', '2026-12-06'); await f('Start time (HH:MM, 24 hour)', '18:00'); await f('End time (HH:MM, 24 hour)', '17:30');
r = await save('core-classes-attendance-X-004--01-end-before-start'); console.log('END<START', r.writes, (r.t.match(/[^\n]*(end|after|before)[^\n]*/gi) || []).slice(0, 4));
await f('Start time (HH:MM, 24 hour)', '25:00'); await f('End time (HH:MM, 24 hour)', '26:00');
r = await save('core-classes-attendance-X-004--02-hour-25'); console.log('25:00', r.writes, (r.t.match(/[^\n]*(time|hour|valid)[^\n]*/gi) || []).slice(0, 4));
// valid evening class today with venue + instructor; double-click save
await f('Start time (HH:MM, 24 hour)', '18:00'); await f('End time (HH:MM, 24 hour)', '19:00');
await f('Class room or location', 'Studio 1'); await f("Instructor for this class (optional, leave blank to use the batch's)", 'Kabir Test');
{ const w = log.writes.length; await page.getByRole('button', { name: 'Save class' }).dblclick(); await page.waitForTimeout(5000); await shot(page, 'core-classes-attendance-X-002--03-evening-class-double-save'); console.log('DOUBLE SAVE writes', log.writes.slice(w)); }
// midnight crossing class: 23:30 -> 00:30 next day
await form(); await f('Start date (YYYY-MM-DD)', '2026-12-31'); await f('Start time (HH:MM, 24 hour)', '23:30'); await f('End time (HH:MM, 24 hour)', '00:30');
await page.getByRole('button', { name: 'More class settings' }).click(); await page.getByLabel('End date (YYYY-MM-DD)').fill('2027-01-01');
r = await save('core-classes-attendance-X-005--01-midnight-month-end'); console.log('MIDNIGHT', r.writes, r.t.slice(0, 400).replace(/\n/g, ' | '));
// check listing for 31 Dec
await toClasses(page); await page.getByRole('button', { name: 'Jump to a date' }).click(); await page.waitForTimeout(1000);
console.log('JUMP UI', (await text(page)).slice(0, 1200).replace(/\n/g, ' | '));
await shot(page, 'core-classes-attendance-X-005--02-jump-to-date');
const tx = await text(page); console.log('DOM my-week count', (tx.match(/My week/g) || []).length);
console.log('LOG', JSON.stringify(log));
await b.close();
