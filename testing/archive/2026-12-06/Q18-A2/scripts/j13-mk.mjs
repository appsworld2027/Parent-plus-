import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page; const f = (l, v) => p.getByLabel(l, { exact: true }).fill(v);
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(0, 1500).replace(/\n/g, ' | ')); } }
await step('past', async () => {
  await toClasses(p); await p.getByRole('button', { name: 'Add a class' }).click(); await p.getByLabel('Start date (YYYY-MM-DD)').waitFor();
  await f('Start date (YYYY-MM-DD)', '2026-11-28'); await f('Start time (HH:MM, 24 hour)', '10:00'); await f('End time (HH:MM, 24 hour)', '11:00'); await p.getByRole('button', { name: 'Save class' }).click(); await p.waitForTimeout(4000);
  await p.getByRole('button', { name: 'Attendance for Clay Saturday Q26 at 10:00' }).click(); await p.getByText(/marked/).first().waitFor(); await p.waitForTimeout(1500);
  await p.getByRole('radio', { name: 'Aarav Test: present' }).click(); await p.getByRole('radio', { name: 'Kiara Test: absent' }).click(); await p.getByRole('radio', { name: 'Ria Test: excused' }).click();
  await p.getByRole('button', { name: 'Save attendance to class' }).click(); await p.waitForTimeout(4000); console.log('PAST SAVE', (await text(p)).split('\n').slice(0, 2).join(' | ')); await shot(p, 'excused-attendance-X-002--01-past-class-excused');
});
await step('mk', async () => {
  await p.getByRole('tab', { name: 'Students' }).click(); await p.waitForTimeout(2500); await p.getByRole('button', { name: 'Batches' }).last().click(); await p.waitForTimeout(2500); await p.getByRole('button', { name: 'Open batch Clay Saturday Q26' }).click(); await p.waitForTimeout(3500);
  let t = await text(p); let i = t.indexOf('Make-up classes'); console.log('MK', t.slice(i, i + 700).replace(/\n/g, ' | ')); await shot(p, 'makeup-classes-V4-S-35--02-eligible');
  const btns = await p.getByRole('button').evaluateAll(es => es.map(e => e.getAttribute('aria-label') || e.innerText).filter(x => /make|propose|expire|complete/i.test(x))); console.log('MK BTNS', btns);
  const prop = p.getByRole('button', { name: /Propose|Offer/i }).first();
  if (await prop.count()) { await prop.click(); await p.waitForTimeout(1500); t = await text(p); i = t.indexOf('Make-up classes'); console.log('MK propose UI', t.slice(i, i + 900).replace(/\n/g, ' | ')); console.log('IN', await p.evaluate(() => [...document.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label') + '=' + e.value))); await shot(p, 'makeup-classes-V4-S-35--03-propose'); }
});
console.log('FAILED', JSON.stringify(A.log.failed.slice(0, 5)), A.log.writes);
await b.close();
