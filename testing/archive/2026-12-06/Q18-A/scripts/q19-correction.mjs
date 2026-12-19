// Q19 write journey: attendance correction needs a reason (3-300), history keeps original (S-17 / attendance-correction).
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'a1';
const ID = 'core-classes-attendance-V4-S-17';
const { browser, page, log } = await open();
const rpc = []; page.on('request', r => { if (/rest\/v1\/rpc/.test(r.url())) rpc.push(r.url().split('/').pop().replace(/\?.*/, '')); });
await signIn(page, emailFor(RUN));
await page.getByRole('button', { name: 'Open classes and attendance' }).click(); await page.waitForTimeout(2000);
await page.getByRole('button', { name: /^Attendance for Q19 Clay Class/ }).click(); await page.waitForTimeout(2500);
const body = async () => (await text(page)).replace(/^.*?Asia\/Kolkata\. \| /, '').slice(0, 700);
await page.getByRole('radio', { name: 'Kiara Test: present' }).click(); await page.waitForTimeout(1200);
console.log('TAP', await body()); await shot(page, ID, '05-correction-open');
console.log('INPUTS', await page.locator('input,textarea').evaluateAll(es => es.map(e => `${e.getAttribute('aria-label')}|${e.placeholder}`)));
const btns = (await page.getByRole('button').allInnerTexts()).map(s => s.replace(/\n/g, ' ')); console.log('BTN', btns.join(' ; '));
const save = page.getByRole('button', { name: /Save correction/ });
const reason = page.locator('input,textarea').filter({ hasNot: page.locator('xx') }).and(page.locator('[aria-label*="eason" i], [placeholder*="eason" i]')).first();
if (await save.count()) {
  console.log('BLANK disabled', await save.isDisabled()); await shot(page, 'attendance-correction-SC-001', '01-blank-reason');
  await reason.fill('ab'); await page.waitForTimeout(400); console.log('2CH disabled', await save.isDisabled()); await shot(page, 'attendance-correction-SC-001', '02-two-chars');
  await reason.fill('abc'); await page.waitForTimeout(400); console.log('3CH disabled', await save.isDisabled()); await reason.fill('Arrived after register'); let n = rpc.length; await save.click(); await page.waitForTimeout(3000); console.log('OK', await body(), rpc.slice(n)); await shot(page, 'attendance-correction-SC-001', '03-saved');
}
const hist = page.getByRole('button', { name: 'View attendance history' });
if (await hist.count()) { await hist.click(); await page.waitForTimeout(2500); console.log('HIST', await body()); await shot(page, 'attendance-correction-SC-001', '04-history'); }
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
