// Q15 QA helpers (QA only, not product code). Fictional data; secrets kept outside the repo in /tmp/q15-private.json.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
export const U = 'https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app';
export const DEV = 'https://zcgcnycnanqkbdlwojln.supabase.co';
export const RUN = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const SHOTS = path.join(RUN, 'screenshots');
export const EXPLORE = path.join(RUN, 'explore');
export const PRIV = '/tmp/q15-private.json';
export function priv() { return JSON.parse(fs.readFileSync(PRIV, 'utf8')); }
const redact = s => String(s).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[jwt]').replace(/\b[a-f0-9]{64}\b/gi, '[code]').slice(0, 400);
export async function launch() { return chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); }
export async function page(browser, vp = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ viewport: vp });
  const p = await ctx.newPage();
  p.diag = { console: [], pageErrors: [], failed: [], http4xx5xx: [], requests: 0 };
  p.on('console', m => { if (m.type() === 'error') p.diag.console.push(redact(m.text())); });
  p.on('pageerror', e => p.diag.pageErrors.push(redact(e.message)));
  p.on('requestfailed', r => p.diag.failed.push(r.method() + ' ' + new URL(r.url()).pathname + ' ' + (r.failure()?.errorText || '')));
  p.on('response', r => { p.diag.requests++; if (r.status() >= 400) p.diag.http4xx5xx.push(r.status() + ' ' + r.request().method() + ' ' + new URL(r.url()).pathname); });
  return p;
}
export async function shot(p, id, step, opts = {}) {
  const f = path.join(opts.dir || SHOTS, `${id}--${step}.png`);
  await p.screenshot({ path: f, fullPage: opts.full ?? false, mask: [p.getByLabel('Password', { exact: true }), p.getByLabel('Confirm password', { exact: true })] }).catch(e => console.log('shot fail', id, step, e.message));
  return path.relative(path.resolve(RUN, '../../..'), f);
}
export async function signIn(p, role, extraQuery = '') {
  const { accounts } = priv(); const a = accounts[role];
  await p.goto(U + (role === 'parent' ? '/parent' : '/') + extraQuery, { waitUntil: 'domcontentloaded' });
  await p.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor({ timeout: 30000 });
  await p.getByLabel('Email address', { exact: true }).fill(a.email);
  await p.getByLabel('Password', { exact: true }).fill(a.password);
  const t0 = Date.now();
  const resp = p.waitForResponse(r => r.url().startsWith(DEV + '/auth/v1/token') && r.request().method() === 'POST', { timeout: 30000 });
  await p.getByRole('button', { name: 'Sign in', exact: true }).click();
  const r = await resp; if (!r.ok()) throw new Error('sign-in failed ' + r.status());
  return Date.now() - t0;
}
export async function text(p) { return (await p.locator('body').innerText()).replace(/\s+\n/g, '\n'); }
export function log(obj) { fs.appendFileSync(path.join(RUN, 'diagnostics', 'events.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...obj }) + '\n'); }
