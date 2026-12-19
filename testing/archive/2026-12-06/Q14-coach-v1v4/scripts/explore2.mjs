import { open, BASE, shot, texts, controls } from './lib.mjs';
const { browser, page, diag } = await open();
await page.goto(BASE);
await page.getByRole('button', { name: 'Create an account', exact: true }).click();
await page.waitForTimeout(1500);
await shot(page, 'EXP-signup', '01');
console.log(page.url()); console.log(await texts(page)); console.log((await controls(page)).join('\n'));
// empty submit
const btns = await controls(page);
console.log(JSON.stringify(diag, null, 1));
await browser.close();
