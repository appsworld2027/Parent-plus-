import { open, BASE, shot, texts, log } from './lib.mjs';
async function su(id, step, email, pw) {
  const { browser, page, diag } = await open();
  const auth = []; page.on('response', async r => { if (r.url().includes('/auth/v1/')) { let b = ''; try { b = (await r.text()).slice(0, 120).replace(/eyJ[A-Za-z0-9._-]*/g, '<jwt>'); } catch {} auth.push(`${r.status()} ${r.url().replace(/^.*\/auth\/v1/, '').replace(/\?.*/, '')} ${b}`); } });
  await page.goto(BASE); await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill(email); await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
  const t0 = Date.now(); await page.getByRole('button', { name: 'Create account', exact: true }).click(); await page.waitForTimeout(5000);
  const t = await texts(page);
  console.log('==', id, step, Date.now() - t0, 'ms', JSON.stringify(auth), JSON.stringify(t.split('\n').filter(l => /account|email|registered|already|Check|Opening|could not|Reference/i.test(l)).slice(0, 5)), 'today', await page.getByRole('tab', { name: 'Today' }).count(), 'setup', await page.getByLabel('Your name').count());
  await shot(page, id, step); await browser.close();
}
await su('login-signup-password-rules-X-008', '01-existing-email', 'qa-coach-q14a-a@example.test', 'a different password 2026');
await su('login-signup-password-rules-X-009', '01-existing-email-upper-case', 'QA-COACH-Q14A-A@EXAMPLE.TEST', 'a different password 2026');
await su('login-signup-password-rules-X-014', '01-new-account-b', 'qa-coach-q14b-b@example.test', 'quiet river lamp table');
await su('login-signup-password-rules-X-017', '01-unicode-password', 'qa-coach-q14c-c@example.test', 'नदी दीपक मेज़ शांत');
// prove existing password unchanged
{ const { browser, page } = await open(); await page.goto(BASE); await page.getByRole('textbox', { name: 'Email address' }).fill('qa-coach-q14a-a@example.test'); await page.getByLabel('Password', { exact: true }).fill('abcdefghijklmno'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(6000); console.log('== original password still works', await page.getByRole('tab', { name: 'Today' }).count()); await shot(page, 'login-signup-password-rules-X-008', '02-original-password-still-works'); await browser.close(); }
