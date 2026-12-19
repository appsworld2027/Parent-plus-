// Q19 write journey S-34: cancel with reason "Heavy rain", notice not yet sent, send notice twice, restore (real backend).
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'b1'; const ID = 'schedule-changes-V4-S-34';
const { browser, page, log } = await open({ width: 390, height: 1600 });
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => { const b = (await text(page)).replace(/ \| Thoughtful teaching.*$/, ''); const i = b.indexOf('Weekly rhythm'); return b.slice(i > 0 ? i : 0, (i > 0 ? i : 0) + 1100); };
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : '')))).filter(x => !/Dec$|need you|diagnostics/.test(x)).join(' ; ');
const rpc = () => calls.filter(c => /rpc\/(cancel|restore|send|schedule|notice)|notify/.test(c));
await page.getByRole('tab', { name: /Schedule/ }).first().click(); await page.waitForTimeout(2500);
await page.getByRole('button', { name: /^Cancel class Q19 Rain Class/ }).click(); await page.waitForTimeout(1500);
console.log('CANCEL-OPEN', await body()); console.log('BTN', await btns());
console.log('INPUTS', await page.locator('input,textarea,select').evaluateAll(es => es.map(e => e.tagName + ':' + e.getAttribute('aria-label'))));
await shot(page, ID, '01-cancel-open');
const reason = page.locator('input[aria-label*="eason" i],textarea[aria-label*="eason" i],select[aria-label*="eason" i]').first();
if (await reason.count()) { const tag = await reason.evaluate(e => e.tagName); if (tag === 'SELECT') await reason.selectOption({ label: 'Heavy rain' }).catch(async () => console.log('opts', await reason.locator('option').allInnerTexts())); else await reason.fill('Heavy rain'); }
else { const chip = page.getByRole('button', { name: /rain/i }).first(); if (await chip.count()) await chip.click(); }
await page.waitForTimeout(500); await shot(page, ID, '02-reason');
let n = calls.length; await page.getByRole('button', { name: 'Confirm cancel class' }).dblclick(); await page.waitForTimeout(3500);
console.log('CANCELLED', await body(), calls.slice(n)); console.log('BTN', await btns()); await shot(page, ID, '03-cancelled');
const send = page.getByRole('button', { name: /Send notice/ }).first();
if (await send.count()) { n = calls.length; await send.dblclick(); await page.waitForTimeout(3500); console.log('SENT', await body(), calls.slice(n)); await shot(page, ID, '04-notice-sent');
  const again = page.getByRole('button', { name: /Send notice/ }).first(); if (await again.count()) { n = calls.length; await again.click(); await page.waitForTimeout(3000); console.log('SENT2', await body(), calls.slice(n)); } }
const restore = page.getByRole('button', { name: /Restore|Undo cancel|Reinstate/i }).first();
if (await restore.count()) { n = calls.length; await restore.click(); await page.waitForTimeout(2000); const c = page.getByRole('button', { name: /Confirm restore|Restore class/i }).first(); if (await c.count()) { await c.click(); await page.waitForTimeout(3000); } console.log('RESTORED', await body(), calls.slice(n)); await shot(page, ID, '05-restored'); }
else console.log('NO RESTORE BUTTON');
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
