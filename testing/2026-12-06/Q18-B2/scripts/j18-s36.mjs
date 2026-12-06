import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
const d = n => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
for (const [tag, n] of [['01-44d', 44], ['02-45d', 45], ['03-46d', 46], ['04-past', -3]]) {
  const f = page.getByLabel('Rental end date'); await f.fill(d(n)); await page.getByRole('button', { name: 'Save rental end' }).click(); await page.waitForTimeout(3000);
  console.log(tag, d(n), await sect(page, 'Venue and rent', 400)); await page.getByLabel('Rental end date').scrollIntoViewIfNeeded(); await shot(page, 'Q24-S36', tag);
}
await page.getByLabel('Rental end date').fill('2026-02-30'); await page.getByRole('button', { name: 'Save rental end' }).click(); await page.waitForTimeout(2500); console.log('05-invalid', await sect(page, 'Venue and rent', 400)); await shot(page, 'Q24-S36', '05-invalid-date');
await page.getByRole('button', { name: 'Clear rental end' }).click(); await page.waitForTimeout(2500); console.log('06-clear', await sect(page, 'Venue and rent', 400)); await shot(page, 'Q24-S36', '06-cleared');
await browser.close();
