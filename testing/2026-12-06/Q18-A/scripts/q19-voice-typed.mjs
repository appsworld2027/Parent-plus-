// Q19 voice feedback via "Type instead" (real backend splitter): S-20 split, S-23 cross-child, S-22 unknown name.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const SAMPLE = process.env.SAMPLE || 'p1';
const T = {
  p1: ['coach-w1-voice-feedback-V4-S-20', 'Everyone worked hard on pinch pots today. Ria rolled her coil all by herself. Aarav needed a little help but kept trying. Kiara finally touched the clay without hesitation.'],
  p3: ['coach-w1-voice-feedback-V4-S-22', 'Ria rolled a long coil. Chhotu was very patient with the glaze. She also helped tidy up.'],
  p4: ['coach-w1-voice-feedback-V4-S-23', 'Ria made a bowl, unlike Aarav who found it hard. Kiara smiled all class.'],
}[SAMPLE];
const ID = T[0];
const { browser, page, log } = await open();
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => (await text(page)).replace(/^.*?☰ \| /, '').replace(/ \| Thoughtful teaching.*$/, '').slice(0, 1500);
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : '')))).join(' ; ');
console.log((await page.getByRole('button').evaluateAll(es => es.map(e => e.getAttribute('aria-label') || e.innerText))).filter(s => /peak/.test(s))); await page.getByRole('button', { name: /^Speak feedback/ }).first().click(); await page.waitForTimeout(2000);
await page.locator('select').first().selectOption({ label: 'Q19 Clay Class' }); await page.waitForTimeout(1000);
await page.getByRole('button', { name: 'Speak feedback' }).last().click(); await page.waitForTimeout(2000);
console.log('SPEAK', await body());
await page.getByRole('button', { name: 'Type instead' }).click(); await page.waitForTimeout(1500);
console.log('TYPE', await body()); console.log('INPUTS', await page.locator('textarea,input').evaluateAll(es => es.map(e => e.getAttribute('aria-label'))));
await page.locator('textarea').first().fill(T[1]);
await shot(page, ID, '01-typed');
console.log('BTN', await btns());
const go = page.getByRole('button', { name: /Make draft|Split|Continue|Make a draft|Create draft/i }).first();
if (await go.count()) { const t = Date.now(); await go.click(); await page.waitForFunction(() => !/Making a draft/.test(document.body.innerText), null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(2000); console.log('draft ms', Date.now() - t); }
console.log('REVIEW', await body()); await shot(page, ID, '02-review');
console.log('BTN2', await btns());
console.log('CALLS', calls.filter(c => !/inbox|parent_requests|reactions|families/.test(c)));
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
