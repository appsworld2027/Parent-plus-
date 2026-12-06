// Q19 cleanup: rotate the run password of a fictional account to a value never committed (Settings > Change password).
import { open, text, signIn, emailFor } from './lib.mjs';
const acct = process.env.ACCT;
const { browser, page } = await open();
await signIn(page, emailFor(acct));
await page.getByRole('button', { name: 'Open support and diagnostics' }).click({ timeout: 60000 }); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Settings and account' }).click(); await page.waitForTimeout(1500);
await page.getByRole('button', { name: /^Settings$/ }).first().click(); await page.waitForTimeout(1500);
await page.getByLabel('Current password').fill(process.env.Q19_PW); await page.getByLabel('New password').fill(process.env.Q19_PW2); await page.getByLabel('Confirm password').fill(process.env.Q19_PW2);
await page.getByRole('button', { name: 'Save password' }).click(); await page.waitForTimeout(6000);
console.log(acct, (await text(page)).match(/Your new password was saved[^|]*|not accepted[^|]*/)?.[0] || 'unknown result');
await browser.close();
