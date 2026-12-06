import { open, BASE, shot, texts, controls } from './lib.mjs';
const { browser, page, log } = await open();
const t0 = Date.now(); await page.goto(BASE); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 30000 });
console.log('load ms', Date.now() - t0);
console.log(await texts(page)); console.log(await controls(page));
await shot(page, 'Q24-EXP', '00-landing');
console.log(JSON.stringify(log)); await browser.close();
