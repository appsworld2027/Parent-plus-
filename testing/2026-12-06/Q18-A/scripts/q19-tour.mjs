// Q19 read tour: open each lane-A screen, record text, buttons, timings; screenshot per screen at the given size.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
import fs from 'node:fs';
const RUN = process.env.RUN || 'a1';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
const tag = `${W}x${H}`;
const { browser, page, log } = await open({ width: W, height: H });
const res = { signin_ms: await signIn(page, emailFor(RUN)), screens: {} };
const body = async () => (await text(page)).replace(/ \| Thoughtful teaching.*$/, '');
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : ''))));
async function visit(name, go) {
  const t = Date.now();
  try { await go(); } catch (e) { res.screens[name] = { error: e.message.slice(0, 200) }; console.log('ERR', name, e.message.slice(0, 120)); return; }
  await page.waitForTimeout(2500);
  res.screens[name] = { ms: Date.now() - t, text: (await body()).slice(0, 2500), buttons: await btns() };
  await shot(page, 'TOUR-' + tag, name);
  console.log('==', name, res.screens[name].ms, res.screens[name].text.slice(0, 600));
}
const tab = (n) => () => page.getByRole('tab', { name: new RegExp(n) }).first().click();
await visit('today', async () => {});
await visit('bell', () => page.getByRole('button', { name: /need you|Checking what needs you/ }).first().click());
await visit('today2', tab('Today'));
await visit('cannot-teach', () => page.getByRole('button', { name: 'I cannot teach today' }).click());
await visit('schedule', tab('Schedule'));
await visit('cancel-class', () => page.getByRole('button', { name: /^Cancel class Q19 Clay Class/ }).click());
await visit('schedule-b', tab('Schedule'));
await visit('remind', () => page.getByRole('button', { name: /^Remind families about Q19 Clay Class/ }).click());
await visit('schedule-c', tab('Schedule'));
await visit('edit-class', () => page.getByRole('button', { name: /^Edit class Q19 Clay Class/ }).click());
await visit('schedule-d', tab('Schedule'));
await visit('repeating', () => page.getByRole('button', { name: 'Repeating schedule' }).click());
await visit('schedule-e', tab('Schedule'));
await visit('holidays', () => page.getByRole('button', { name: 'Holidays' }).click());
await visit('schedule-f', tab('Schedule'));
await visit('add-class', () => page.getByRole('button', { name: 'Add a class' }).click());
await visit('students', tab('Students'));
await visit('fees', tab('Fees'));
await visit('post', tab('Post'));
await visit('menu', () => page.getByRole('button', { name: 'Open support and diagnostics' }).click());
res.log = log;
fs.writeFileSync(`../tour-${RUN}-${tag}.json`, JSON.stringify(res, null, 1));
await browser.close();
