// Q19 write journey: S-01 validations + real coach sign-up on parentplus-dev (fictional account).
import { open, BASE, shot, text } from './lib.mjs';
import fs from 'node:fs';
const RUN = process.env.RUN || 'r1';
const email = `qa-q19-${RUN}-coach@example.test`;
const pw = 'Tulip-lantern-orbit-q19';
const { browser, ctx, page, log } = await open();
const out = { email, steps: [] };
const step = async (name) => { out.steps.push({ name, t: Date.now(), text: await text(page) }); };
const authReq = [];
page.on('request', r => { if (r.url().includes('/auth/v1/')) authReq.push(`${r.method()} ${r.url().replace(/\?.*/, '').split('/auth/v1/')[1]}`); });
await page.goto(BASE);
await page.getByRole('button', { name: 'Create an account' }).click();
await page.waitForTimeout(1200);
await shot(page, 'login-signup-password-rules-V4-S-01', '01-signup-form');
await step('signup-form');
const E = page.getByLabel('Email address'), P = page.getByLabel('Password', { exact: true }), C = page.getByLabel('Confirm password');
const submit = () => page.getByRole('button', { name: 'Create account' }).click();
const msg = async () => (await text(page)).match(/(Choose a password[^|]*|The passwords do not match[^|]*|Enter[^|]*email[^|]*|This password[^|]*|Check your email[^|]*|Something[^|]*|could not[^|]*)/gi);
// 1 empty submit
let n0 = authReq.length; await submit(); await page.waitForTimeout(800); console.log('EMPTY', await msg(), authReq.length - n0); await shot(page, 'login-signup-password-rules-V4-S-01', '02-empty');
// 2 invalid email
await E.fill('not-an-email'); await P.fill(pw); await C.fill(pw); n0 = authReq.length; await submit(); await page.waitForTimeout(800); console.log('BADEMAIL', await msg(), authReq.length - n0); await shot(page, 'login-signup-password-rules-V4-S-01', '03-invalid-email');
// 3 14 chars
await E.fill(email); await P.fill('short-pass-14c'); await C.fill('short-pass-14c'); n0 = authReq.length; await submit(); await page.waitForTimeout(800); console.log('14CH', await msg(), authReq.length - n0); await shot(page, 'login-signup-password-rules-V4-S-01', '04-14-chars');
// 4 mismatch
await P.fill(pw); await C.fill(pw + 'x'); n0 = authReq.length; await submit(); await page.waitForTimeout(800); console.log('MISMATCH', await msg(), authReq.length - n0); await shot(page, 'login-signup-password-rules-V4-S-01', '05-mismatch');
// 5 show password keeps value
await page.getByRole('button', { name: /Show password/ }).click(); await page.waitForTimeout(300); console.log('SHOW type', await P.getAttribute('type'), 'value kept', (await P.inputValue()) === pw);
await shot(page, 'login-signup-password-rules-V4-S-01', '06-show-password');
await page.getByRole('button', { name: /Hide password|Show password/ }).click();
// 6 valid, double-click submit
await E.fill('  ' + email.toUpperCase() + ' '); await C.fill(pw); n0 = authReq.length; const t1 = Date.now();
await Promise.all([submit(), page.waitForTimeout(50).then(() => submit().catch(() => {}))]);
await page.waitForTimeout(6000); console.log('VALID', await msg(), authReq.slice(n0), 'ms', Date.now() - t1);
await shot(page, 'login-signup-password-rules-V4-S-01', '07-after-valid-submit');
await step('after-signup');
console.log('AFTER', await text(page));
await ctx.storageState({ path: `../state-${RUN}.json` });
await browser.close();
fs.writeFileSync(`../signup-${RUN}.json`, JSON.stringify({ out, log, authReq }, null, 1));
