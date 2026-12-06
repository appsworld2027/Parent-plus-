// Q19: after change password, old password fails and new works (SO-10); optional rotate of another account (ROTATE=run).
import { open, text, emailFor, BASE, shot } from './lib.mjs';
async function tryPw(email, pw) { const { browser, page } = await open(); let st = 0; page.on('response', r => { if (r.url().includes('/auth/v1/token')) st = r.status(); });
  await page.goto(BASE); await page.getByLabel('Email address').fill(email); await page.getByLabel('Password', { exact: true }).fill(pw);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(5000); const ok = /Q19 Fictional Studio/.test(await text(page)); await browser.close(); return `${st} signedIn=${ok}`; }
const acct = process.env.ACCT || 'b1';
console.log(acct, 'old pw', await tryPw(emailFor(acct), process.env.Q19_PW));
console.log(acct, 'new pw', await tryPw(emailFor(acct), process.env.Q19_PW2));
