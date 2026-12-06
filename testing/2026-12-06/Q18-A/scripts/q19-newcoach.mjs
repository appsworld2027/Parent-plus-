// Q19 write journey: sign up a fresh fictional coach, create academy, quick-start one class (real parentplus-dev).
import { open, BASE, shot, text, signIn, emailFor, PW } from './lib.mjs';
const RUN = process.env.RUN; const CLASS = process.env.CLASS || 'Q19 Rain Class'; const HH = process.env.HH || '20:00';
const { browser, page, log } = await open();
await page.goto(BASE);
await page.getByRole('button', { name: 'Create an account' }).click();
await page.getByLabel('Email address').fill(emailFor(RUN));
await page.getByLabel('Password', { exact: true }).fill(PW); await page.getByLabel('Confirm password').fill(PW);
let t = Date.now(); await page.getByRole('button', { name: 'Create account' }).click();
await page.getByLabel('Your name').waitFor({ timeout: 30000 }); console.log('signup ms', Date.now() - t);
await page.getByLabel('Your name').fill(`Coach ${RUN} Test`); await page.getByLabel('Academy name').fill(`Q19 Fictional Studio ${RUN}`);
t = Date.now(); await page.getByRole('button', { name: 'Create my workspace' }).click();
await page.getByLabel('Class name').waitFor({ timeout: 30000 }); console.log('workspace ms', Date.now() - t);
await page.getByLabel('Class name').fill(CLASS); await page.getByLabel('Start time today').fill(HH);
await page.getByLabel('Children names').fill('Vihaan Test\nMira Test');
t = Date.now(); await page.getByRole('button', { name: 'Create my class' }).click(); await page.waitForTimeout(5000); console.log('quickstart ms', Date.now() - t);
console.log((await text(page)).slice(0, 400));
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
