import { browser, session, shot, text } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
async function step(name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(p, 'Q26-' + name + '--fail'); console.log((await text(p)).slice(0, 2000).replace(/\n/g, ' | ')); } }
const inputs = () => p.evaluate(() => [...document.querySelectorAll('input,textarea,select')].map(e => (e.getAttribute('aria-label') || e.placeholder) + '=' + e.value.slice(0, 40)));
await step('announce', async () => {
  await p.getByText('☰').first().click(); await p.waitForTimeout(1200); await p.getByText('Messages and announcements').click(); await p.waitForTimeout(3000);
  console.log('ANN UI', (await text(p)).slice(0, 2500).replace(/\n/g, ' | ')); console.log('ANN IN', await inputs()); await shot(p, 'class-announcements-X-001--01-screen');
});
await step('makeup', async () => {
  await p.getByRole('tab', { name: 'Students' }).click(); await p.waitForTimeout(3000);
  const chip = p.getByRole('button', { name: /Clay Saturday Q26/ }).first(); if (await chip.count()) { await chip.click(); await p.waitForTimeout(3000); }
  const t = await text(p); const i = t.indexOf('Make-up'); console.log('MK UI', t.slice(Math.max(0, i - 100), i + 1500).replace(/\n/g, ' | ')); await shot(p, 'makeup-classes-X-001--01-students');
});
await b.close();
