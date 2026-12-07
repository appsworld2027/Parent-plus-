// Q19 voice feedback exploration (real backend, Chrome fake microphone): record, stop, transcribe/split, review.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const ID = 'coach-w1-voice-feedback-V4-S-20';
const { browser, page, log } = await open();
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc|storage\/v1/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => (await text(page)).replace(/^.*?☰ \| /, '').slice(0, 900);
await page.getByRole('button', { name: 'Speak feedback' }).click(); await page.waitForTimeout(2500);
console.log('OPEN', await body()); await shot(page, ID, '01-open');
console.log('BTN', (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ')))).join(' ; '));
await page.locator('select').first().selectOption({ label: 'Q19 Clay Class' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'Speak feedback' }).last().click(); await page.waitForTimeout(2500);
console.log('SPEAK', await body()); await shot(page, ID, '01b-speak');
console.log('BTNs', (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ')))).join(' ; '));
const start = page.getByRole('button', { name: /Start recording|Record|Tap to speak/i }).first();
if (await start.count()) {
  await start.click(); await page.waitForTimeout(5000);
  console.log('REC', await body()); await shot(page, ID, '02-recording');
  const stop = page.getByRole('button', { name: /Stop/i }).first();
  if (await stop.count()) { const t=Date.now(); await stop.click(); for (let i = 0; i < 12; i++) { await page.waitForTimeout(5000); const b = await body(); console.log('t+' + (i + 1) * 5, b.slice(b.indexOf('180 seconds'), b.indexOf('180 seconds') + 220)); if (!/Making a draft|Saving your recording/.test(b)) break; } console.log('draft ms', Date.now()-t); await page.waitForTimeout(1500); }
  console.log('AFTER', await body()); await shot(page, ID, '03-after-stop');
  console.log('BTN2', (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ')))).join(' ; '));
}
const send = page.getByRole('button', { name: /Send|Approve/ });
console.log('send buttons', await send.evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText) + ':' + e.getAttribute('aria-disabled'))));
await page.setViewportSize({ width: 390, height: 2400 }); await shot(page, ID, '04-review-full');
if (process.env.ACTION === 'approve') {
  await page.getByRole('button', { name: 'Assign note 1 to Ria Test' }).click(); await page.waitForTimeout(2500);
  console.log('ASSIGNED', (await body()).slice(0, 900)); await shot(page, ID, '05-assigned');
  const sb = page.getByRole('button', { name: 'Send to parents' }); console.log('send disabled', await sb.getAttribute('aria-disabled'));
  const n = calls.length; await sb.dblclick(); await page.waitForTimeout(5000);
  console.log('SENT', (await body()).slice(0, 900), calls.slice(n)); await shot(page, ID, '06-after-approve');
}
if (process.env.ACTION === 'discard') {
  await page.getByRole('button', { name: 'Discard recording and draft' }).click(); await page.waitForTimeout(2000);
  console.log('DISCARD1', (await body()).slice(0, 700)); await shot(page, 'coach-w1-voice-feedback-V4-S-24', '02-discard');
  const c = page.getByRole('button', { name: /Discard/ }).last(); if (await c.count()) { await c.click(); await page.waitForTimeout(3000); }
  console.log('DISCARD2', (await body()).slice(0, 700)); await shot(page, 'coach-w1-voice-feedback-V4-S-24', '03-discarded');
}
console.log('CALLS', calls); console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror), log.console.filter(c => !c.includes('lock')).slice(0, 5));
await browser.close();
