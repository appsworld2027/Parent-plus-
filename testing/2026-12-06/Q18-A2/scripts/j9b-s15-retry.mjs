// Q26 J9: S-15 repeating schedule on a Saturday rule with own holiday 2026-12-26 and existing class 2027-01-02 17:00.
import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
const f = (l, v) => p.getByLabel(l, { exact: true }).fill(v);
const tail = async (n = 1500) => (await text(p)).split('Repeat a class weekly').slice(-1)[0].slice(0, n).replace(/\n/g, ' | ');
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log(await tail()); } }
async function openRep() { await toClasses(p); await p.getByRole('button', { name: 'Repeating schedule' }).click(); await p.waitForTimeout(1200); await p.locator('select').last().selectOption({ label: 'Clay Saturday Q26' }); await p.waitForTimeout(800); await p.getByText('Repeat a class weekly').click(); await p.waitForTimeout(1000); }
async function rule(d, s, e, w) { await f('First class date', d); await f('Start time', s); await f('End time', e); await f('Number of weeks', w); }
if(0) await step('existing', async () => { await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor(); await f('Start date (YYYY-MM-DD)', '2027-01-02'); await f('Start time (HH:MM, 24 hour)', '17:00'); await f('End time (HH:MM, 24 hour)', '18:00'); await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000); });
if(0) await step('weeks-bad', async () => { await openRep(); for (const w of ['0', '53', '-1', '2.5']) { await rule('2026-12-19', '17:00', '18:00', w); const n = A.log.writes.length; await p.getByRole('button', { name: 'Preview repeating classes' }).click(); await p.waitForTimeout(1500); console.log('WEEKS', w, '->', (await tail(400)), 'writes', A.log.writes.slice(n)); } await shot(p, 'repeating-classes-X-004--01-weeks-invalid'); });
if(0) await step('preview', async () => {
  await rule('2026-12-19', '17:00', '18:00', '8'); const n = A.log.writes.length; await p.getByRole('button', { name: 'Preview repeating classes' }).click(); await p.waitForTimeout(3000);
  console.log('PREVIEW', await tail(2000), 'writes', A.log.writes.slice(n)); await shot(p, 'repeating-classes-V4-S-15--03-preview');
  await f('Number of weeks', '7'); await p.waitForTimeout(800); console.log('AFTER RULE CHANGE', await tail(700)); await shot(p, 'repeating-classes-V4-S-15--04-rule-changed');
  await f('Number of weeks', '8'); await p.getByRole('button', { name: 'Preview repeating classes' }).click(); await p.waitForTimeout(3000);
  const c = p.getByRole('button', { name: /Create/ }).first(); const n2 = A.log.writes.length; await c.dblclick(); await p.waitForTimeout(8000);
  console.log('CREATE writes', A.log.writes.slice(n2).length, A.log.writes.slice(n2)); console.log('AFTER CREATE', await tail(900)); await shot(p, 'repeating-classes-V4-S-15--05-created');
});
await step('retry', async () => { await openRep(); await rule('2026-12-19', '17:00', '18:00', '8'); await p.getByRole('button', { name: 'Preview repeating classes' }).click(); await p.waitForTimeout(3000); console.log('RETRY PREVIEW', await tail(900)); await shot(p, 'repeating-classes-V4-S-15--06-retry-nothing-new'); });
await step('monthend', async () => { await rule('2027-01-31', '17:00', '18:00', '5'); await p.getByRole('button', { name: 'Preview repeating classes' }).click(); await p.waitForTimeout(3000); console.log('MONTHEND', await tail(1200)); await shot(p, 'repeating-classes-X-005--01-month-end'); });
console.log('FAILED', JSON.stringify(A.log.failed.slice(0, 6)));
await b.close();
