import { open, BASE, shot, texts, controls } from './lib.mjs';
const { browser, page, log } = await open();
await page.goto(BASE); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 30000 });
await page.getByText('Sign up as a Coach').click(); await page.waitForTimeout(2500);
console.log(page.url()); console.log(await texts(page)); console.log(await controls(page));
await shot(page, 'Q24-EXP', '01-signup-coach');
console.log(JSON.stringify(log)); await browser.close();
