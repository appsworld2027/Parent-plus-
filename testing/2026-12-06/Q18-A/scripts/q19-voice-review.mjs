// Q19 voice draft review from Needs you (draft made from the Chrome fake-microphone recording).
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const ID = 'coach-w1-voice-feedback-V4-S-24';
const { browser, page, log } = await open();
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc|storage\/v1/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => (await text(page)).replace(/^.*?☰ \| /, '').replace(/ \| Thoughtful teaching.*$/, '').slice(0, 1500);
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : '')))).join(' ; ');
await page.getByText('Review and send to parents').first().click(); await page.waitForTimeout(4000);
console.log('REVIEW', await body()); await shot(page, ID, '01-draft-from-recording');
console.log('BTN', await btns());
await page.locator('select').first().selectOption({ label: 'Q19 Clay Class' }); await page.waitForTimeout(1500);
console.log('BATCH', (await body()).slice(0, 600));
await page.getByRole('button', { name: 'Speak feedback' }).last().click(); await page.waitForTimeout(4000);
console.log('SPEAK', await body()); await shot(page, ID, '02-speak-after-select'); console.log('BTN3', await btns());
console.log('CALLS', calls.filter(c => !/inbox|parent_requests|reactions|families/.test(c)));
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
