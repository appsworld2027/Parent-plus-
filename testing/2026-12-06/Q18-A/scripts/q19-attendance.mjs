// Q19 write journey S-17 (real parentplus-dev): nobody pre-marked, partial save refused, full save,
// second save refused, correction with reason. Also double-tap and history.
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const ID = 'core-classes-attendance-V4-S-17';
const { browser, page, log } = await open();
const rpc = []; page.on('request', r => { if (/rest\/v1\/rpc|functions\/v1/.test(r.url())) rpc.push(r.url().split('/').pop().replace(/\?.*/, '')); });
await signIn(page, emailFor(RUN));
await page.getByRole('button', { name: 'Open classes and attendance' }).click(); await page.waitForTimeout(2000);
await page.getByRole('button', { name: /^Attendance for Q19 Clay Class/ }).click(); await page.waitForTimeout(2500);
const say = async (l) => console.log(l, (await text(page)).replace(/^.*?Asia\/Kolkata\. \| /, '').slice(0, 900));
await say('OPEN'); await shot(page, ID, '01-open-none-marked');
console.log('checked at open', await page.locator('[role=radio][aria-checked=true]').count());
await page.getByRole('radio', { name: 'Ria Test: present' }).click();
let n = rpc.length; await page.getByRole('button', { name: 'Save attendance to class' }).click(); await page.waitForTimeout(2500);
await say('PARTIAL'); console.log('rpc on partial', rpc.slice(n)); await shot(page, ID, '02-partial-save-refused');
await page.getByRole('radio', { name: 'Aarav Test: late' }).click();
await page.getByRole('radio', { name: 'Kiara Test: absent' }).click();
n = rpc.length; const t = Date.now();
await page.getByRole('button', { name: 'Save attendance to class' }).dblclick(); await page.waitForTimeout(4000);
await say('FULL'); console.log('rpc on full (dblclick)', rpc.slice(n), Date.now() - t, 'ms'); await shot(page, ID, '03-full-save');
n = rpc.length;
const again = page.getByRole('button', { name: 'Save attendance to class' });
if (await again.count()) { await again.click().catch(e => console.log('again err', e.message.slice(0, 80))); await page.waitForTimeout(2500); }
await say('AGAIN'); console.log('rpc on second save', rpc.slice(n)); await shot(page, ID, '04-second-save');
console.log('BUTTONS', (await page.getByRole('button').allInnerTexts()).map(s => s.replace(/\n/g, ' ')).join(' ; '));
console.log(JSON.stringify(log));
await browser.close();
