// Q19 lane A1: sign-out warning with unsent draft (S-46 warning, SS-07/08), Settings: sign out all devices (M19), change password (SO-08..12). Account: b1.
import { open, shot, text, signIn, emailFor, BASE } from './lib.mjs';
const ID = 'login-signout-change-password';
const { browser, ctx, page, log } = await open({ width: 390, height: 1200 });
const auth = []; page.on('request', r => { if (r.url().includes('/auth/v1/')) auth.push(`${r.method()} ${r.url().replace(/\?.*/, '').split('/auth/v1/')[1]}`); });
const PW = process.env.Q19_PW, NEW = process.env.Q19_PW2;
await signIn(page, emailFor('b1'));
const btns = async () => (await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText).replace(/\n/g, ' ') + (e.getAttribute('aria-disabled') === 'true' ? '[disabled]' : '')))).filter(x => !/need you|diagnostics|Go back/.test(x)).join(' ; ');
// make an unsent attendance draft
await page.getByRole('button', { name: 'Open classes and attendance' }).click(); await page.waitForTimeout(2000);
await page.getByRole('button', { name: /^Attendance for Q19 Rain Class/ }).click(); await page.waitForTimeout(2500);
if ((await page.getByRole('radio', { name: 'Vihaan Test: present' }).getAttribute('aria-checked')) !== 'true') await page.getByRole('radio', { name: 'Vihaan Test: present' }).click();
await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Open support and diagnostics' }).click(); await page.waitForTimeout(1500);
console.log('MENU', await btns()); await shot(page, `${ID}-X-011`, '01-menu');
await page.getByRole('button', { name: 'Settings and account' }).click(); await page.waitForTimeout(2000);
console.log('SETTINGS', (await text(page)).replace(/^.*?☰ \| /, '').slice(0, 1500)); console.log('BTN', await btns()); await shot(page, `${ID}-X-011`, '02-settings');
console.log('INPUTS', await page.locator('input').evaluateAll(es => es.map(e => e.getAttribute('aria-label'))));
// sign out (this device) with draft -> warning
let n = auth.length; await page.getByRole('button', { name: /^Sign out$/ }).first().click(); await page.waitForTimeout(1500);
console.log('WARN', (await text(page)).split(' | ').filter(s => /draft|unsent|sign out|Keep editing/i.test(s)).join(' / '), auth.slice(n)); await shot(page, 'login-signout-change-password-V4-S-46', '06-signout-warning');
const keep = page.getByRole('button', { name: /Keep editing/ }); if (await keep.count()) { await keep.click(); await page.waitForTimeout(1000); console.log('after keep editing signed in?', /Settings|Change password/.test(await text(page)), auth.slice(n)); }
await page.getByRole('button', { name: /^Settings$/ }).first().click(); await page.waitForTimeout(2000);
console.log('SETTINGS2', (await text(page)).replace(/^.*?☰ \| /, '').slice(0, 1800)); console.log('BTN2', await btns()); await shot(page, `${ID}-X-011`, '03-settings-inner');
console.log('INPUTS2', await page.locator('input').evaluateAll(es => es.map(e => e.getAttribute('aria-label'))));
// sign out of all devices: M19, cancel
const all = page.getByRole('button', { name: /all devices/i }).first();
if (await all.count()) { await all.click(); await page.waitForTimeout(1200); console.log('M19', (await text(page)).split(' | ').filter(s => /all devices|everywhere/i.test(s)).join(' / ')); await shot(page, `${ID}-X-001`, '01-m19-confirm');
  const cancel = page.getByRole('button', { name: /Cancel|Keep|Not now/ }).last(); if (await cancel.count()) { n = auth.length; await cancel.click(); await page.waitForTimeout(1000); console.log('cancel all-devices auth calls', auth.slice(n)); } }
// change password: wrong current
const cur = page.getByLabel(/Current password/i), nw = page.getByLabel(/^New password/i), cf = page.getByLabel(/Confirm new password|Confirm password/i);
if (await cur.count()) {
  const save = page.getByRole('button', { name: /Change password|Save new password|Save password/i }).last();
  await cur.fill('Wrong-current-pass-q19'); await nw.fill(NEW); await cf.fill(NEW); n = auth.length; await save.click(); await page.waitForTimeout(3500);
  console.log('WRONGCUR', (await text(page)).split(' | ').filter(s => /password|current|Reference/i.test(s)).join(' / '), auth.slice(n)); await shot(page, `${ID}-X-017`, '01-wrong-current');
  await cur.fill(PW); await nw.fill('short-pass-14c'); await cf.fill('short-pass-14c'); n = auth.length; await save.click(); await page.waitForTimeout(1500);
  console.log('SHORT', (await text(page)).split(' | ').filter(s => /15 characters|password/i.test(s)).join(' / '), auth.slice(n)); await shot(page, `${ID}-X-018`, '01-short-new');
  await nw.fill(NEW); await cf.fill(NEW + 'x'); n = auth.length; await save.click(); await page.waitForTimeout(1500);
  console.log('MISMATCH', (await text(page)).split(' | ').filter(s => /match/i.test(s)).join(' / '), auth.slice(n));
  await cf.fill(NEW); n = auth.length; await save.dblclick(); await page.waitForTimeout(5000);
  console.log('CHANGED', (await text(page)).split(' | ').filter(s => /password|changed|updated|Reference/i.test(s)).join(' / '), auth.slice(n)); await shot(page, `${ID}-X-012`, '01-changed');
} else console.log('NO CHANGE PASSWORD FIELDS');
console.log('console', log.console.filter(c => !/lock/.test(c)).slice(0, 5), 'failed', log.failed, 'pageerror', log.pageerror);
await browser.close();
