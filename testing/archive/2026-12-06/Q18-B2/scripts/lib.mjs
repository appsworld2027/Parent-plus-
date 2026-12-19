import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
export const BASE = 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const SHOTS = '/home/claude/qa-q24/testing/2026-12-06/Q18-B2/screenshots';
export async function open(vp = { width: 390, height: 844 }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const log = { console: [], failed: [], pageerrors: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => log.pageerrors.push(e.message.slice(0, 300)));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.request().method()} ${r.url().slice(0, 160)}`); });
  page.on('requestfailed', r => log.failed.push(`FAILED ${r.method()} ${r.url().slice(0, 160)} ${r.failure()?.errorText}`));
  return { browser, ctx, page, log };
}
export const shot = (page, id, step) => page.screenshot({ path: `${SHOTS}/${id}--${step}.png`, fullPage: true });
export async function texts(page) {
  return (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 3000);
}
export async function controls(page) {
  return page.evaluate(() => [...document.querySelectorAll('[role=button],button,a,input,textarea,[role=tab],[role=checkbox],[role=switch]')].filter(e => e.offsetParent !== null).map(e => `${e.getAttribute('role') || e.tagName}:${(e.getAttribute('aria-label') || e.innerText || e.placeholder || '').slice(0, 50).replace(/\n/g, ' ')}`).join(' ; '));
}
export const PW = process.env.Q24_PW;  // fictional test-account password, from env only
export async function signIn(page, email, pw = PW, attempt = 1) {
  const authLog = r => { if (r.url().includes('/auth/v1/token')) console.log('AUTH', r.status(), r.headers()['retry-after'] || ''); }; page.on('response', authLog); page.on('requestfailed', r => { if (r.url().includes('/auth/v1/')) console.log('AUTH-FAILED', r.failure()?.errorText); });
  await page.goto(BASE); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 30000 });
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pw);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  try { await page.getByRole('tab', { name: 'Today' }).or(page.getByRole('button', { name: 'Create my workspace' })).first().waitFor({ timeout: 40000 }); } catch (e) { console.log('SIGNIN-STUCK', (await texts(page)).slice(0, 400)); await shot(page, 'Q24-ERR', 'signin-stuck-' + attempt); if (attempt < 3) { await page.waitForTimeout(5000); return signIn(page, email, pw, attempt + 1); } }
  await page.waitForTimeout(2500);
}
export function rpcLog(page, log) {
  log.rpc = [];
  page.on('response', r => { const u = r.url(); if (u.includes('/rest/v1/') && r.request().method() !== 'GET') log.rpc.push(`${r.status()} ${r.request().method()} ${u.split('/rest/v1/')[1].slice(0, 90)}`); });
}
export async function newCoach(page, run, academy = 'Q24 Fictional Studio ' + run, name = 'Q24 Coach ' + run) {
  const email = `qa-q24-${run}-coach@example.test`;
  await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 30000 });
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PW); await page.getByLabel('Confirm password').fill(PW);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('button', { name: 'Create my workspace' }).waitFor({ timeout: 30000 });
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await page.getByRole('textbox', { name: 'Academy name' }).fill(academy);
  await page.getByRole('button', { name: 'Create my workspace' }).click();
  await page.getByRole('tab', { name: 'Today' }).waitFor({ timeout: 30000 });
  return email;
}
