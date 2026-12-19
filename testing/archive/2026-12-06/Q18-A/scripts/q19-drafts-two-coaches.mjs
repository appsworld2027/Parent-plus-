// Q19 S-46 / QA-DEF-501 re-check: coach A's unsent attendance draft survives session loss and coach B signing in/out on the same device.
import { open, shot, text, signIn, emailFor, BASE } from './lib.mjs';
const ID = 'login-signout-change-password-V4-S-46';
const { browser, page, log } = await open({ width: 390, height: 1400 });
const A = emailFor('b1'), B = emailFor('c1');
const att = async (cls) => { await page.getByRole('button', { name: 'Open classes and attendance' }).click(); await page.waitForTimeout(2000); await page.getByRole('button', { name: new RegExp('^Attendance for ' + cls) }).click(); await page.waitForTimeout(2500); };
const line = async () => { const b = await text(page); return (b.match(/(Unsent[^|]*|Showing saved[^|]*|Draft[^|]*|restored[^|]*)/gi) || []).join(' / '); };
await signIn(page, A); await att('Q19 Rain Class');
await page.getByRole('radio', { name: 'Mira Test: present' }).click(); await page.waitForTimeout(1500);
console.log('A draft', await line()); await shot(page, ID, '01-A-draft');
console.log('keys', await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) })));
// session ends without sign-out: remove only the auth token
await page.evaluate(() => { for (const k of Object.keys(sessionStorage)) if (/auth-token/.test(k)) sessionStorage.removeItem(k); });
await page.goto(BASE); await page.waitForTimeout(3000);
console.log('after expiry', (await text(page)).slice(0, 200)); await shot(page, ID, '02-session-ended');
console.log('keys after expiry', await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) })));
await signIn(page, B); console.log('B today', (await text(page)).slice(0, 160));
const bText = await text(page); console.log('B sees A child Mira?', /Mira Test/.test(bText) ? 'yes (own roster also has Mira)' : 'no', 'B sees Q19 Rain Class?', /Q19 Rain Class/.test(bText));
await shot(page, ID, '03-B-signed-in');
// B signs out through the app menu
await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(1500);
const so = page.getByRole('button', { name: /^Sign out/ }).first();
if (!(await so.count())) { await page.getByRole('button', { name: 'Settings and account' }).click(); await page.waitForTimeout(1500); }
console.log('signout btns', await page.getByRole('button', { name: /Sign out/ }).allInnerTexts());
await page.getByRole('button', { name: /^Sign out/ }).first().click(); await page.waitForTimeout(1500);
console.log('B signout prompt', (await text(page)).match(/[^|]*(sign out|Sign out|unsent|draft)[^|]*/gi)?.slice(0, 8)); await shot(page, ID, '04-B-signout');
const conf = page.getByRole('button', { name: /Sign out anyway|Confirm sign out|Yes, sign out|Sign out$/ }).last(); if (await conf.count()) { await conf.click(); await page.waitForTimeout(3000); }
console.log('after B signout', (await text(page)).slice(0, 150));
console.log('keys after B', await page.evaluate(() => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) })));
await signIn(page, A); await att('Q19 Rain Class');
console.log('A back', await line()); await shot(page, ID, '05-A-back-draft');
console.log('Mira checked', await page.getByRole('radio', { name: 'Mira Test: present' }).getAttribute('aria-checked'));
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
