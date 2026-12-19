// Q19 lane A1: sign-in negatives, forgot password, session reload / tabs, production SS-12 (read-only).
import { open, shot, text, signIn, emailFor, BASE, PW } from './lib.mjs';
const PART = process.env.PART || 'signin';
const { browser, ctx, page, log } = await open();
const auth = []; page.on('request', r => { if (r.url().includes('/auth/v1/')) auth.push(`${r.method()} ${r.url().replace(/\?.*/, '').split('/auth/v1/')[1]}`); });
page.on('response', r => { if (r.url().includes('/auth/v1/')) auth.push(`  -> ${r.status()}`); });
const msgs = async () => [...new Set(((await text(page)).split(' | ')).filter(s => /(Check|Enter|could not|try again|sent|arrive|link|session|Signed|wait|minute|invalid|reconnect)/i.test(s)))].join(' / ');
const E = () => page.getByLabel('Email address'), P = () => page.getByLabel('Password', { exact: true });
const go = () => page.getByRole('button', { name: 'Sign in', exact: true });
if (PART === 'signin') {
  const ID = 'login-signin-verification';
  await page.goto(BASE); await E().waitFor();
  let n = auth.length; await go().click(); await page.waitForTimeout(800); console.log('EMPTY', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-001`, '01-empty');
  await E().fill('qa-q19-a1-coach'); await P().fill('x'); n = auth.length; await go().click(); await page.waitForTimeout(800); console.log('BADEMAIL', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-013`, '01-invalid-email');
  await E().fill(emailFor('a1')); await P().fill(''); n = auth.length; await go().click(); await page.waitForTimeout(800); console.log('NOPW', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-017`, '01-empty-password');
  await P().fill('Wrong-password-for-q19'); n = auth.length; await go().click(); await page.waitForTimeout(3000); const wrongMsg = await msgs(); console.log('WRONGPW', wrongMsg, auth.slice(n)); await shot(page, `${ID}-X-012`, '01-wrong-password');
  await E().fill('qa-q19-nobody-' + Date.now() + '@example.test'); n = auth.length; await go().click(); await page.waitForTimeout(3000); console.log('UNKNOWN', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-012`, '02-unknown-account');
  console.log('email kept', await E().inputValue(), 'pw kept', (await P().inputValue()).length);
  // case + spaces + Enter key, rapid double Enter
  await E().fill('  ' + emailFor('a1').toUpperCase() + '  '); await P().fill(PW); n = auth.length; const t = Date.now();
  await P().press('Enter'); await P().press('Enter').catch(() => {});
  await page.getByRole('tab', { name: /Today/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  console.log('ENTER sign-in ms', Date.now() - t, auth.slice(n)); await shot(page, `${ID}-X-015`, '01-upper-spaces-enter');
  for (const s of [1, 3, 6, 10]) { await page.waitForTimeout(s === 1 ? 1000 : (s === 3 ? 2000 : s === 6 ? 3000 : 4000)); console.log('toast@' + s + 's', /Signed in/.test(await text(page))); if (s === 3) await shot(page, 'login-session-stability-X-032', '01-toast-3s'); }
  await shot(page, 'coach-v3-nav-today-X-001', '01-today-390');
  // reload keeps session (sessionStorage), no setup screen flash
  const r0 = Date.now(); await page.reload(); const seen = []; for (let i = 0; i < 12; i++) { await page.waitForTimeout(500); seen.push((await text(page)).slice(0, 60)); }
  console.log('RELOAD', Date.now() - r0, [...new Set(seen)]); await shot(page, 'login-session-stability-X-024', '01-after-reload');
  // new tab, same browser
  const p2 = await ctx.newPage(); await p2.goto(BASE); await p2.waitForTimeout(5000); console.log('NEW TAB', (await text(p2)).slice(0, 120)); await p2.screenshot({ path: `${process.cwd()}/../screenshots/login-session-stability-X-027--01-second-tab.png` });
}
if (PART === 'forgot') {
  const ID = 'login-recovery';
  await page.goto(BASE); await page.getByRole('button', { name: 'Forgot password?' }).click(); await page.waitForTimeout(1500);
  console.log('OPEN', (await text(page)).slice(0, 500)); await shot(page, `${ID}-X-011`, '01-open');
  console.log('BTN', await page.getByRole('button').allInnerTexts());
  const send = page.getByRole('button', { name: /Send|recovery|reset/i }).first();
  let n = auth.length; await send.click(); await page.waitForTimeout(800); console.log('EMPTY', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-013`, '01-empty');
  await E().fill('not-an-email'); n = auth.length; await send.click(); await page.waitForTimeout(800); console.log('BAD', await msgs(), auth.slice(n)); await shot(page, `${ID}-X-013`, '02-invalid');
  await E().fill('qa-q19-nobody-' + Date.now() + '@example.test'); n = auth.length; await send.dblclick(); await page.waitForTimeout(3500); const m1 = await msgs(); console.log('UNKNOWN', m1, auth.slice(n)); await shot(page, `${ID}-X-001`, '01-unknown-email');
  const back = page.getByRole('button', { name: /Back|sign in/i }).first(); 
  await page.goto(BASE); await page.getByRole('button', { name: 'Forgot password?' }).click(); await page.waitForTimeout(1000);
  await E().fill(' ' + emailFor('a1') + ' '); n = auth.length; await page.getByRole('button', { name: /Send|recovery|reset/i }).first().click(); await page.waitForTimeout(3500); const m2 = await msgs(); console.log('KNOWN', m2, auth.slice(n)); await shot(page, `${ID}-X-001`, '02-known-email');
  console.log('same neutral message', m1 === m2);
}
if (PART === 'prod') {
  await page.goto('https://parent-plus-varcel.vercel.app'); await page.waitForTimeout(5000);
  console.log('PROD', (await text(page)).slice(0, 400)); await shot(page, 'login-session-stability-X-041', '01-production-signin-readonly');
}
console.log('console', log.console.filter(c => !/lock/.test(c)).slice(0, 5), 'failed', log.failed, 'pageerror', log.pageerror);
await browser.close();
