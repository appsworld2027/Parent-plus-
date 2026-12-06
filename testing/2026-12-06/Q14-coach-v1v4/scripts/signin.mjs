import { open, BASE, shot, texts, log } from './lib.mjs';
const { browser, context, page, diag } = await open();
const auth = []; page.on('response', r => { if (r.url().includes('/auth/v1/')) auth.push(`${r.status()} ${r.url().replace(/^.*\/auth\/v1/, '').replace(/\?.*/, '')}`); });
const E = () => page.getByRole('textbox', { name: 'Email address' }), P = () => page.getByLabel('Password', { exact: true }), S = () => page.getByRole('button', { name: 'Sign in', exact: true });
async function attempt(id, step, email, pw) {
  await page.goto(BASE); await E().waitFor(); auth.length = 0;
  await E().fill(email); await P().fill(pw); const t0 = Date.now(); await S().click(); await page.waitForTimeout(3500);
  const t = await texts(page); const ev = await shot(page, id, step);
  const msgs = t.split('\n').filter(l => /Check|Enter|Open|Too many|could not|ref|Reference|invalid|error/i.test(l)).slice(0, 6);
  console.log('==', id, step, Date.now() - t0, 'ms', auth.join(','), JSON.stringify(msgs), 'today?', await page.getByRole('tab', { name: 'Today' }).count(), 'email kept', await E().inputValue().catch(() => '-'), 'pw len', (await P().inputValue().catch(() => '')).length);
}
if (!process.env.SKIP) await attempt('login-signin-verification-X-002', '01-wrong-password', 'qa-coach-q14a-a@example.test', 'wrong-password-123456');
if (!process.env.SKIP) await attempt('login-signin-verification-X-002', '02-unknown-email', 'qa-coach-q14-nobody-zz@example.test', 'wrong-password-123456');
if (!process.env.SKIP) await attempt('login-signin-verification-X-005', '01-empty-password', 'qa-coach-q14a-a@example.test', '');
if (!process.env.SKIP) await attempt('login-signin-verification-X-015', '01-malformed-email', 'not-an-email', 'abcdefghijklmno');
if (!process.env.SKIP) await attempt('login-signin-verification-X-015', '02-email-with-spaces', '  QA-COACH-Q14A-A@example.test  ', 'abcdefghijklmno');
// X-006 offline (fresh context)
{ const o = await open(); const pg = o.page;
await pg.goto(BASE); await pg.getByRole('textbox', { name: 'Email address' }).fill('qa-coach-q14a-a@example.test'); await pg.getByLabel('Password', { exact: true }).fill('abcdefghijklmno');
await o.context.setOffline(true); await pg.getByRole('button', { name: 'Sign in', exact: true }).click(); await pg.waitForTimeout(5000);
console.log('== X-006 offline', JSON.stringify((await texts(pg)).split('\n').filter(l => /connection|could not|try again|offline/i.test(l))), 'email kept', await pg.getByRole('textbox', { name: 'Email address' }).inputValue(), 'pw', (await pg.getByLabel('Password', { exact: true }).inputValue()).length);
await shot(pg, 'login-signin-verification-X-006', '01-offline');
await o.context.setOffline(false); await pg.getByRole('button', { name: 'Sign in', exact: true }).click(); await pg.waitForTimeout(6000);
console.log('== X-006 online retry today?', await pg.getByRole('tab', { name: 'Today' }).count());
await shot(pg, 'login-signin-verification-X-006', '02-retry-online'); await o.browser.close(); }
// keyboard only sign-in + session persistence on reload
const o2 = await open(); const p2 = o2.page;
await p2.goto(BASE); await p2.getByRole('textbox', { name: 'Email address' }).waitFor();
await p2.keyboard.press('Tab'); const order = [];
for (let i = 0; i < 8; i++) { order.push(await p2.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.innerText || document.activeElement?.tagName || '').slice(0, 30))); await p2.keyboard.press('Tab'); }
console.log('== tab order', order);
await p2.getByRole('textbox', { name: 'Email address' }).focus(); await p2.keyboard.type('qa-coach-q14a-a@example.test'); await p2.keyboard.press('Tab'); await p2.keyboard.type('abcdefghijklmno'); await p2.keyboard.press('Enter');
await p2.getByRole('tab', { name: 'Today' }).first().waitFor({ timeout: 20000 }).catch(() => {});
console.log('== keyboard enter signed in', await p2.getByRole('tab', { name: 'Today' }).count());
await shot(p2, 'login-signin-verification-X-001', '01-signed-in-keyboard');
await p2.reload(); await p2.waitForTimeout(6000);
console.log('== after reload still signed in', await p2.getByRole('tab', { name: 'Today' }).count());
await shot(p2, 'login-signin-verification-X-026', '01-reload-keeps-session');
const ls = await p2.evaluate(() => Object.keys(localStorage)); console.log('localStorage keys', ls, 'url', p2.url());
log({ script: 'signin', diag, diag2: o2.diag });
await o2.browser.close(); await browser.close();
