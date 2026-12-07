// Sign in as an existing fictional coach and dump the landing screen.
import { open, BASE, shot, texts, controls, log } from './lib.mjs';
const EMAIL = process.env.EMAIL, PW = process.env.PW, TAG = process.env.TAG || 'EXP-landing';
const vp = process.env.DESK ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const { browser, page, diag } = await open(vp);
await page.goto(BASE);
await page.getByRole('textbox', { name: 'Email address' }).fill(EMAIL);
await page.getByLabel('Password', { exact: true }).fill(PW);
const t0 = Date.now();
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForTimeout(6000);
console.log('ms', Date.now() - t0, page.url());
await shot(page, TAG, '01');
console.log(await texts(page)); console.log((await controls(page)).join('\n'));
console.log(JSON.stringify(diag, null, 1));
await browser.close();
