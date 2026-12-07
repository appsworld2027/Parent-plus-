// Q43 (R2 lane C) shared helpers. Fictional accounts on parentplus-dev only.
// The password is derived in-process from this machine's id and the run id; it is never written or printed.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const BASE = process.env.BASE || 'https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const RUN = 'r2c1';
const seed = fs.readFileSync('/etc/machine-id', 'utf8').trim() + '|q43|' + RUN;
export const PW = 'Qa!' + crypto.createHash('sha256').update(seed).digest('base64url').slice(0, 22) + '9z';
export const EM = who => `qa-q38-${RUN}-${who}@example.test`;
export const ACADEMY = `Q43 Fictional Academy ${RUN}`;
export const ACADEMY2 = `Q43 Second Academy ${RUN}`;
export const BATCH = `Q43 Clay ${RUN}`;
export const SUPA = 'https://zcgcnycnanqkbdlwojln.supabase.co', KEY = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const OUT = path.resolve(new URL('..', import.meta.url).pathname);
export const SHOTS = path.join(OUT, 'screenshots');
const REPO = path.resolve(OUT, '../../..');
fs.mkdirSync(SHOTS, { recursive: true });
export async function open({ width = 390, height = 844, tz, browser: b } = {}) {
  const browser = b || await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: tz });
  ctx.setDefaultTimeout(30000);
  const page = await ctx.newPage();
  const diag = { console: [], failed: [], tokens: [] };
  page.on('console', m => { if (m.type() === 'error') diag.console.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => diag.console.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('requestfailed', r => diag.failed.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')} ${r.failure()?.errorText ?? ''}`));
  page.on('response', r => { if (r.status() >= 400) diag.failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/[?#].*$/, '')}`); });
  page.on('request', r => { const a = r.headers()['authorization']; if (a && r.url().startsWith(SUPA) && !a.includes('sb_publishable')) page.__token = a; });
  return { browser, ctx, page, diag };
}
export async function snap(page, id, step, full = false) {
  const f = path.join(SHOTS, `${id}--${step}.png`);
  await page.screenshot({ path: f, fullPage: full });
  return path.relative(REPO, f);
}
export function save(name, obj) { fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2)); }
export function load(name) { try { return JSON.parse(fs.readFileSync(path.join(OUT, name), 'utf8')); } catch { return null; } }
export async function body(page) { return (await page.locator('body').innerText()).slice(0, 4000); }
export async function signup(page, pth, who) {
  await page.goto(BASE + pth);
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByLabel('Confirm password', { exact: true }).fill(PW);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}
export async function signin(page, pth, who) {
  await page.goto(BASE + pth);
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
export async function login(page, who) {
  const coach = who.startsWith('coach');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await signin(page, coach ? '/' : '/parent', who);
      if (coach) await page.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 45000 });
      else await page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 45000 });
      await page.waitForTimeout(2500); page.__loginAttempts = attempt; return;
    } catch (e) { if (attempt === 3) throw e; }
  }
}
// Direct REST/RPC using a captured user token (or only the public key when auth is null).
export async function api(method, p, bodyObj, auth) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  if (auth) headers.Authorization = auth;
  const r = await fetch(SUPA + p, { method, headers, body: bodyObj ? JSON.stringify(bodyObj) : undefined });
  return { status: r.status, text: (await r.text()).slice(0, +(process.env.APILEN || 600)) };
}
