// Sign-up validation and real account creation on parentplus-dev (fictional example.test addresses).
import { open, BASE, shot, texts, log } from './lib.mjs';
import { writeFileSync } from 'node:fs';
const RUN = process.env.RUNID || 'q14' + Date.now().toString(36);
const out = { run: RUN, steps: [] };
const { browser, page, diag } = await open();
const auth = [];
page.on('request', r => { if (r.url().includes('/auth/v1/')) auth.push(`${r.method()} ${r.url().replace(/^.*\/auth\/v1/, '')}`); });
page.on('response', async r => { if (r.url().includes('/auth/v1/')) { let b=''; try { b = (await r.text()).slice(0,200).replace(/eyJ[A-Za-z0-9._-]*/g,"<jwt>");} catch{} auth.push(`<- ${r.status()} ${b.replace(/"access_token":"[^"]+"/,'"access_token":"***"').replace(/"refresh_token":"[^"]+"/,'"refresh_token":"***"')}`); } });
async function goSignup() {
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Confirm password').waitFor();
}
const email = () => page.getByRole('textbox', { name: 'Email address' });
const pw = () => page.getByLabel('Password', { exact: true });
const cpw = () => page.getByLabel('Confirm password');
const create = () => page.getByRole('button', { name: 'Create account', exact: true });
async function step(id, name, fill) {
  await goSignup(); auth.length = 0;
  await fill();
  await create().click();
  await page.waitForTimeout(2500);
  const ev = await shot(page, id, name);
  const body = await texts(page);
  const vals = { email: await email().inputValue().catch(() => null), pw: (await pw().inputValue().catch(() => null))?.length, cpw: (await cpw().inputValue().catch(() => null))?.length };
  out.steps.push({ id, name, body: body.slice(0, 900), vals, auth: [...auth], ev });
  console.log('==', id, name, JSON.stringify(vals), auth.join(' | ').slice(0, 400)); console.log(body.slice(0, 500));
}
await step('login-signup-password-rules-X-013', '01-empty-submit', async () => {});
await step('login-signup-password-rules-X-005', '01-malformed-email', async () => { await email().fill('coach3.example.test'); await pw().fill('river table candle lamp'); await cpw().fill('river table candle lamp'); });
await step('login-signup-password-rules-X-002', '01-14-chars', async () => { await email().fill(`qa-coach-${RUN}-short@example.test`); await pw().fill('abcdefghijklmn'); await cpw().fill('abcdefghijklmn'); });
await step('login-signup-password-rules-X-004', '01-mismatch', async () => { await email().fill(`qa-coach-${RUN}-mm@example.test`); await pw().fill('river table candle lamp'); await cpw().fill('river table candle lamb'); });
const long = 'a'.repeat(73);
await step('login-signup-password-rules-X-006', '01-73-bytes', async () => { await email().fill(`qa-coach-${RUN}-long@example.test`); await pw().fill(long); await cpw().fill(long); });
// SU-07 paste 300 chars: field keeps all
await goSignup();
await pw().fill('b'.repeat(300));
const kept = (await pw().inputValue()).length; out.steps.push({ id: 'login-signup-password-rules-X-007', kept, ev: await shot(page, 'login-signup-password-rules-X-007', '01-300-pasted') });
console.log('== X-007 kept', kept);
// SU-11 show password
await goSignup();
await pw().fill('river table candle lamp');
const t1 = await pw().getAttribute('type');
await page.getByRole('button', { name: 'Show password' }).click();
const t2 = await page.getByLabel('Password', { exact: true }).getAttribute('type');
const ev11 = await shot(page, 'login-signup-password-rules-X-011', '01-shown');
const hideName = await page.getByRole('button', { name: /password/i }).first().innerText();
await page.getByRole('button', { name: /Hide password|Show password/ }).click();
const t3 = await page.getByLabel('Password', { exact: true }).getAttribute('type');
const ac = await page.evaluate(() => [...document.querySelectorAll('input')].map(i => `${i.getAttribute('aria-label')||i.name}:${i.type}:${i.autocomplete}`));
out.steps.push({ id: 'login-signup-password-rules-X-011', types: [t1, t2, t3], hideName, ac, ev: ev11 });
console.log('== X-011', t1, t2, t3, hideName, ac);
await shot(page, 'login-signup-password-rules-X-011', '02-hidden');
// SU-03 + SU-01 success: 15 lowercase, then double tap (X-028)
await step('login-signup-password-rules-X-003', '01-15-lowercase-create', async () => { await email().fill(`qa-coach-${RUN}-a@example.test`); await pw().fill('abcdefghijklmno'); await cpw().fill('abcdefghijklmno'); });
writeFileSync(new URL(`./out-signup-${RUN}.json`, import.meta.url), JSON.stringify({ ...out, diag }, null, 1));
log({ script: 'signup', run: RUN, diag });
await browser.close();
