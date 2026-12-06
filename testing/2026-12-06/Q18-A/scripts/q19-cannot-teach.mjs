// Q19 write journey S-33: "I cannot teach today" on Today (real backend). STEP=open|confirm
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1'; const ID = 'cancel-reason-V4-S-33';
const { browser, page, log } = await open({ width: 390, height: 2600 });
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => (await text(page)).replace(/ \| Thoughtful teaching.*$/, '');
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : ''))));
await page.getByRole('button', { name: 'I cannot teach today' }).click(); await page.waitForTimeout(2000);
const b = await body(); const i = b.indexOf('cannot teach'); console.log('OPEN', b.slice(Math.max(0, i - 200), i + 900));
console.log('BTN', (await btns()).filter(x => !/Write a note|Open definition/.test(x)).join(' ; '));
console.log('INPUTS', await page.locator('input,textarea,select').evaluateAll(es => es.map(e => e.tagName + ':' + e.getAttribute('aria-label'))));
await shot(page, ID, '01-open');
if (process.env.STEP === 'confirm') {
  const c = page.getByRole('button', { name: /Cancel all|Cancel .*class|Confirm|cancel today/i }).filter({ hasNotText: 'cancelled classes' });
  console.log('cands', await c.evaluateAll(es => es.map(e => e.getAttribute('aria-label') || e.innerText)));
  const n = calls.length; await c.first().click(); await page.waitForTimeout(2500);
  let b2 = await body(); let j = b2.indexOf('cannot teach'); console.log('STEP2', b2.slice(Math.max(0, j - 100), j + 900)); await shot(page, ID, '02-after-first-tap');
  console.log('BTN2', (await btns()).filter(x => !/Write a note|Open definition/.test(x)).join(' ; '));
  const c2 = page.getByRole('button', { name: /Confirm|Yes|Cancel all/i }).filter({ hasNotText: 'cancelled classes' });
  if (await c2.count()) { await c2.first().dblclick(); await page.waitForTimeout(4000); b2 = await body(); j = b2.indexOf('cannot teach'); console.log('STEP3', b2.slice(Math.max(0, j - 300), j + 900)); await shot(page, ID, '03-after-confirm'); }
  console.log('rpc', calls.slice(n));
}
console.log(calls.filter(c => !/inbox|parent_requests|reactions|families/.test(c)), JSON.stringify(log.failed));
await browser.close();
