// Q19 lane A1: sign-up existing email, over-long password, offline sign-in/sign-up, offline reopen with session, sign out then Back/reload, academy name boundaries (new account d1).
import { open, shot, text, signIn, emailFor, BASE, PW } from './lib.mjs';
const msgs = async (page) => [...new Set(((await text(page)).split(' | ')).filter(s => /(Check|Enter|could not|try again|offline|connect|characters|long|exists|email|Reference|reconnect|name)/i.test(s) && !/Development preview/.test(s)))].join(' / ');
{ // sign-up: existing email, 73-byte password, offline
  const { browser, ctx, page } = await open(); const auth = []; page.on('response', r => { if (r.url().includes('/auth/v1/')) auth.push(`${r.status()} ${r.url().replace(/\?.*/, '').split('/auth/v1/')[1]}`); });
  await page.goto(BASE); await page.getByRole('button', { name: 'Create an account' }).click();
  const E = page.getByLabel('Email address'), P = page.getByLabel('Password', { exact: true }), C = page.getByLabel('Confirm password'), go = page.getByRole('button', { name: 'Create account' });
  const long = 'Tulip-lantern-orbit-'.repeat(4) + 'abcdefg'; // 87 chars
  await E.fill('qa-q19-long-' + Date.now() + '@example.test'); await P.fill(long); await C.fill(long); let n = auth.length; await go.click(); await page.waitForTimeout(3000);
  console.log('LONG', long.length, 'field kept', (await P.inputValue()).length, await msgs(page), auth.slice(n)); await shot(page, 'login-signup-password-rules-X-006', '01-87-char-password');
  await E.fill(emailFor('a1')); await P.fill(PW); await C.fill(PW); n = auth.length; await go.click(); await page.waitForTimeout(4000);
  console.log('EXISTING', (await text(page)).slice(0, 220), '|', await msgs(page), auth.slice(n)); await shot(page, 'login-signup-password-rules-X-008', '01-existing-email');
  await page.goto(BASE); await page.getByRole('button', { name: 'Create an account' }).click();
  await ctx.setOffline(true); await E.fill('qa-q19-off-' + Date.now() + '@example.test'); await P.fill(PW); await C.fill(PW); n = auth.length; await go.click(); await page.waitForTimeout(3000);
  console.log('OFFLINE SIGNUP', await msgs(page), 'kept', (await E.inputValue()).length > 0, auth.slice(n)); await shot(page, 'login-signup-password-rules-X-030', '01-offline');
  await ctx.setOffline(false); await browser.close();
}
{ // sign-in offline, then retry online
  const { browser, ctx, page } = await open();
  await page.goto(BASE); await page.getByLabel('Email address').fill(emailFor('a1')); await page.getByLabel('Password', { exact: true }).fill(PW);
  await ctx.setOffline(true); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(3000);
  console.log('OFFLINE SIGNIN', await msgs(page), 'email kept', await page.getByLabel('Email address').inputValue()); await shot(page, 'login-signin-verification-X-006', '01-offline');
  await ctx.setOffline(false); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.getByRole('tab', { name: /Today/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  console.log('RETRY ONLINE', ((await text(page)).match(/Q19 Fictional Studio \w+/) || ['not signed in'])[0]); await shot(page, 'login-signin-verification-X-006', '02-retry-online');
  // SS-09: reopen offline with a stored session
  await ctx.setOffline(true); await page.reload().catch(() => {}); await page.waitForTimeout(6000);
  console.log('SS-09 OFFLINE REOPEN', (await text(page)).slice(0, 300)); await shot(page, 'login-session-stability-X-009', '01-offline-reopen');
  await ctx.setOffline(false); await page.reload(); await page.waitForTimeout(6000);
  // SO-01 sign out, then Back and reload
  await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Settings and account' }).click(); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /^Sign out$/ }).first().click(); await page.waitForTimeout(1500);
  const rm = page.getByRole('button', { name: /Remove drafts and sign out|Sign out$/ }).last(); if (await rm.count() && /Remove/.test(await text(page))) { await rm.click(); }
  await page.waitForTimeout(3000); console.log('SIGNED OUT', (await text(page)).slice(0, 160));
  await page.goBack().catch(() => {}); await page.waitForTimeout(2500); console.log('BACK', /Q19 Fictional Studio|Aarav Test/.test(await text(page)) ? 'PRIVATE DATA VISIBLE' : 'no private data', (await text(page)).slice(0, 80));
  await page.reload(); await page.waitForTimeout(3000); console.log('RELOAD', /Q19 Fictional Studio|Aarav Test/.test(await text(page)) ? 'PRIVATE DATA VISIBLE' : 'no private data');
  console.log('storage', await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) })).catch(e => 'n/a after Back: ' + e.message.slice(0, 60)));
  await shot(page, 'login-signout-change-password-X-001', '01-after-signout-back-reload');
  await browser.close();
}
{ // academy name boundaries on a fresh account d1
  const { browser, page } = await open(); const rest = []; page.on('response', r => { if (/rest\/v1/.test(r.url()) && r.request().method() !== 'GET') rest.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
  await page.goto(BASE); await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Email address').fill(emailFor('d1')); await page.getByLabel('Password', { exact: true }).fill(PW); await page.getByLabel('Confirm password').fill(PW);
  await page.getByRole('button', { name: 'Create account' }).click(); await page.getByLabel('Your name').waitFor({ timeout: 30000 });
  await shot(page, 'login-academy-isolation-X-001', '01-your-academy-your-way');
  const N = page.getByLabel('Your name'), A = page.getByLabel('Academy name'), go = page.getByRole('button', { name: 'Create my workspace' });
  await N.fill('Coach d1 Test');
  for (const [lab, v] of [['spaces', '   '], ['101', 'Q'.repeat(101)]]) { await A.fill(v); const n = rest.length; await go.click(); await page.waitForTimeout(2500); console.log('AC NAME', lab, 'field len', (await A.inputValue()).length, await msgs(page), rest.slice(n)); await shot(page, 'login-academy-isolation-X-015', `0${lab === 'spaces' ? 1 : 2}-${lab}`); if (!(await A.count())) break; }
  if (await A.count()) { const v = 'Q19 ' + 'Q'.repeat(96); await A.fill(v); const n = rest.length; await go.dblclick(); await page.waitForTimeout(5000); console.log('AC NAME 100', (await text(page)).slice(0, 200), rest.slice(n)); await shot(page, 'login-academy-isolation-X-015', '03-100-chars'); }
  await browser.close();
}
