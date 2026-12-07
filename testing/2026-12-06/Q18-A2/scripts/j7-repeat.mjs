// Q26 J7: holidays (own holiday 2026-12-26), S-15 repeating schedule preview/create/retry, weeks 0/53.
import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(0, 1500).replace(/\n/g, ' | ')); } }
const inputs = () => p.evaluate(() => [...document.querySelectorAll('input,textarea')].map(e => (e.getAttribute('aria-label') || e.placeholder) + '=' + e.value));
const btns = () => p.getByRole('button').evaluateAll(es => es.map(e => e.getAttribute('aria-label') || e.innerText).filter(Boolean).slice(-25));
await step('holidays', async () => {
  await toClasses(p); await p.getByRole('button', { name: 'Holidays' }).click(); await p.waitForTimeout(2000);
  console.log('HOL UI', (await text(p)).slice(0, 1400).replace(/\n/g, ' | ')); console.log('HOL IN', await inputs(), await btns());
  await shot(p, 'holiday-calendar-X-001--01-holidays');
});
await step('repeat', async () => {
  await toClasses(p); await p.getByRole('button', { name: 'Repeating schedule' }).click(); await p.waitForTimeout(2000);
  console.log('REP UI', (await text(p)).slice(0, 1600).replace(/\n/g, ' | ')); console.log('REP IN', await inputs(), await btns());
  await shot(p, 'repeating-classes-V4-S-15--01-form');
});
await b.close();
