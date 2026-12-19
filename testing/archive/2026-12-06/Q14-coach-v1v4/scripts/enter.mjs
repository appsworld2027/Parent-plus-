import { open, BASE, shot } from './lib.mjs';
const { browser, page } = await open();
let calls = 0; page.on('request', r => { if (r.url().includes('/auth/v1/token')) calls++; });
await page.goto(BASE); await page.getByRole('textbox', { name: 'Email address' }).click();
await page.keyboard.type('qa-coach-q14a-a@example.test', { delay: 20 }); await page.keyboard.press('Tab');
await page.keyboard.type('abcdefghijklmno', { delay: 20 }); await page.waitForTimeout(800);
console.log('focused', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')));
await page.keyboard.press('Enter'); await page.waitForTimeout(8000);
console.log('token calls after Enter in password', calls, 'today', await page.getByRole('tab', { name: 'Today' }).count());
await shot(page, 'login-signin-verification-X-036', '01-enter-in-password');
// Enter in email field
const o = await open(); let c2 = 0; o.page.on('request', r => { if (r.url().includes('/auth/v1/token')) c2++; });
await o.page.goto(BASE); await o.page.getByLabel('Password', { exact: true }).fill('abcdefghijklmno'); await o.page.getByRole('textbox', { name: 'Email address' }).fill('qa-coach-q14a-a@example.test');
await o.page.getByRole('textbox', { name: 'Email address' }).press('Enter'); await o.page.waitForTimeout(6000);
console.log('token calls after Enter in email', c2);
// Space on focused Sign in button
const o3 = await open(); let c3 = 0; o3.page.on('request', r => { if (r.url().includes('/auth/v1/token')) c3++; });
await o3.page.goto(BASE); await o3.page.getByRole('textbox', { name: 'Email address' }).fill('qa-coach-q14a-a@example.test'); await o3.page.getByLabel('Password', { exact: true }).fill('abcdefghijklmno');
await o3.page.getByRole('button', { name: 'Sign in', exact: true }).focus(); await o3.page.keyboard.press('Enter'); await o3.page.waitForTimeout(6000);
console.log('token calls after Enter on Sign in button', c3, 'today', await o3.page.getByRole('tab', { name: 'Today' }).count());
await browser.close(); await o.browser.close(); await o3.browser.close();
