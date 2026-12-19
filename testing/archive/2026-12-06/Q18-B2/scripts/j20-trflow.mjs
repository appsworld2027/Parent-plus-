import { shot, controls } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
const add = async (tag, n, p, o) => { await page.getByRole('button', { name: 'Add a trial request' }).click().catch(() => {}); await page.waitForTimeout(800); await page.getByLabel('Trial child name').fill(n); await page.getByLabel('Trial guardian phone').fill(p); await page.getByLabel('Trial note').fill(o); await page.getByRole('button', { name: 'Save trial request' }).click(); await page.waitForTimeout(3000); console.log(tag, await sect(page, 'Trial requests |', 700)); await shot(page, 'Q24-TR', tag); };
await add('10-blank', '', '', '');
await add('11-badphone', 'Ishita Test', '123', '');
await add('12-ishita', 'Ishita Test', '9000000202', 'Age 7');
await add('13-aarav', 'Aarav', '9000000201', 'Age 5, same first name as an enrolled child');
console.log(await controls(page));
await browser.close();
