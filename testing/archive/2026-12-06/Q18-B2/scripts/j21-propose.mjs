import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
const prop = async (who, nth, val, tag) => { await page.getByLabel('Proposed day and time for ' + who).nth(nth).fill(val); await page.getByRole('button', { name: 'Propose a time for ' + who }).nth(nth).click(); await page.waitForTimeout(3500); console.log(tag, await sect(page, 'Trial requests |', 1100)); await shot(page, 'Q24-TR', tag); };
await page.getByRole('button', { name: 'Propose a time for Aarav' }).click(); await page.waitForTimeout(2000); console.log('20-blank-propose', await sect(page, 'Trial requests |', 600)); await shot(page, 'Q24-TR', '20-blank-propose');
await prop('Aarav', 0, 'Sat 12 Dec 5 pm', '21-propose-aarav');
await prop('Ishita Test', 1, 'Sat 12 Dec 5 pm', '22-propose-ishita');
console.log(await controls(page));
await browser.close();
