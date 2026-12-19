import { launch, shot, text, log, signin, save, stepper, btn } from './lib.mjs';
const { browser, page } = await launch();
await signin(page, 'qa-q20-r1-coach@example.test');
const R = {}; const step = stepper(page, R);
const clip = s => (s || '').replace(/^.*?☰ \| /, '').slice(0, 900);
await step('fees tab', () => page.getByRole('tab', { name: /Fees/ }).click(), 'core-fees-Q20--fees-tab');
await step('fee plan open', () => btn(page, 'Fee plan').click(), 'coach-w3-money-SC-028--feeplan-before');
await page.screenshot({ path: '../screenshots/coach-w3-money-SC-028--feeplan-full.png', fullPage: true });
for (const [i, v] of ['', 'no-at-sign', 'qa q20@okfictional', 'a@b', 'qa-q20@okfictional&am=1'].entries()) {
  await step('upi bad ' + JSON.stringify(v), async () => { await page.getByLabel('UPI id').fill(v); await page.getByLabel('Name families see').fill('QA Q20 Studio'); await btn(page, 'Save payment details').click(); }, `coach-w3-money-SC-027--invalid-upi-${i}`);
}
await step('upi valid', async () => { await page.getByLabel('UPI id').fill('qa-q20@okfictional'); await page.getByLabel('Name families see').fill('QA Q20 Studio'); await btn(page, 'Save payment details').click(); await page.waitForTimeout(2000); }, 'coach-w3-money-SC-028--after-save');
for (const [i, v] of ['-500', '0', '99999999999', 'abc', '1500.555'].entries()) {
  await step('fee bad ' + v, async () => { await page.getByLabel('New monthly fee in rupees').fill(v); await btn(page, 'Save new fee').click(); }, `coach-w3-money-Q20--feeplan-invalid-${i}`);
}
await step('fee valid 1500', async () => { await page.getByLabel('New monthly fee in rupees').fill('1500'); await btn(page, 'Save new fee').click(); await page.waitForTimeout(2000); }, 'coach-w3-money-Q20--feeplan-saved');
await page.screenshot({ path: '../screenshots/coach-w3-money-Q20--feeplan-saved-full.png', fullPage: true });
save('fees1.json', { R, log });
for (const [k, v] of Object.entries(R)) console.log('>> ' + k + ': ' + clip(v.text).slice(0, 700));
await browser.close();
