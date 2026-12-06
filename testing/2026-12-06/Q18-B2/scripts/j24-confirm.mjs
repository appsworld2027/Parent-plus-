import { shot } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
await page.getByText('Yes, confirmed').first().click(); await page.waitForTimeout(800);
await page.getByRole('button', { name: 'Enrol Aarav' }).click(); await page.waitForTimeout(5000);
console.log('44', await sect(page, 'Trial requests |', 600)); console.log('ROSTER', await sect(page, 'Students in this batch', 400)); await shot(page, 'Q24-TR', '44-enrol-aarav-confirmed');
await browser.close();
