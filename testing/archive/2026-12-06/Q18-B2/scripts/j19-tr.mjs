import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
await page.getByRole('button', { name: 'Add a trial request' }).click(); await page.waitForTimeout(1500);
console.log(await sect(page, 'Trial requests |', 700)); console.log(await controls(page)); await shot(page, 'Q24-TR', '06-add-form');
const lab = await page.evaluate(() => [...document.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label')).join(';')); console.log(lab);
await page.getByRole('button', { name: 'Edit Pinch pots' }).first().click(); await page.waitForTimeout(2000);
console.log('EDIT', (await page.evaluate(() => [...document.querySelectorAll('input,textarea')].map(e => e.getAttribute('aria-label') + '=' + e.value).join(';')))); await shot(page, 'Q24-TR', '07-edit-batch');
await browser.close();
