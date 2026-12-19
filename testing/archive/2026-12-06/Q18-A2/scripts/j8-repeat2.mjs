import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(-1500).replace(/\n/g, ' | ')); } }
const inputs = () => p.evaluate(() => [...document.querySelectorAll('input,textarea,select')].map(e => (e.getAttribute('aria-label') || e.placeholder) + '=' + e.value));
const tail = async (n = 1300) => (await text(p)).split('Jump to a date').slice(-1)[0].slice(0, n).replace(/\n/g, ' | ');
if(0) await step('holiday', async () => {
  await toClasses(p); await p.getByRole('button', { name: 'Holidays' }).click(); await p.waitForTimeout(1500);
  await p.getByLabel('Holiday date').fill('2026-12-26'); await p.getByLabel('Holiday name').fill('Q26 own holiday');
  const w = A.log.writes.length; await p.getByRole('button', { name: 'Add holiday' }).dblclick(); await p.waitForTimeout(4000);
  console.log('HOL writes', A.log.writes.slice(w)); console.log('HOL after', await tail()); await shot(p, 'holiday-calendar-X-002--01-holiday-added');
  await p.getByLabel('Holiday date').fill('2026-13-40'); await p.getByLabel('Holiday name').fill('Bad'); const w2 = A.log.writes.length; await p.getByRole('button', { name: 'Add holiday' }).click(); await p.waitForTimeout(2500);
  console.log('HOL bad writes', A.log.writes.slice(w2), await tail(600)); await shot(p, 'holiday-calendar-X-003--01-invalid-date');
});
await step('repeat', async () => {
  await toClasses(p); await p.getByRole('button', { name: 'Repeating schedule' }).click(); await p.waitForTimeout(1500);
  console.log('ROLES', await p.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.childElementCount<3 && /^Clay Saturday Q26$/.test((e.innerText||'').trim())).map(e => e.tagName + '|' + e.getAttribute('role') + '|' + e.getAttribute('aria-label') + '|' + (e.closest('[role]')||{}).getAttribute?.('role')).slice(-6)));
  await p.locator('select').last().selectOption({ label: 'Clay Saturday Q26' }); await p.waitForTimeout(1500);
  await p.getByText('Repeat a class weekly').click(); await p.waitForTimeout(1500); console.log('REP form', await tail(2500), await inputs(), JSON.stringify(await p.getByRole('button').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText).slice(-12)))); await shot(p, 'repeating-classes-V4-S-15--02-form-batch');
});
await b.close();
