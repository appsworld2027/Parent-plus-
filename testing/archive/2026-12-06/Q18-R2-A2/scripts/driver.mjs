// Q39 job driver: holds the generated fictional password in memory only (never written or printed),
// runs job modules dropped into JOBS (default export async ({ b, pw, email, signIn })).
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import { BASE } from './lib.mjs';
const JOBS = '/tmp/claude-0/s/934626150196/scratchpad/q39jobs/'; fs.mkdirSync(JOBS, { recursive: true });
const run = process.argv[2]; const email = `qa-q34-${run}-coach@example.test`;
const pw = crypto.randomBytes(18).toString('base64url') + 'aA1!';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], headless: true });
export async function newPage(opts = {}) {
  const ctx = await b.newContext({ viewport: opts.vp || { width: 390, height: 844 }, timezoneId: opts.tz || 'Asia/Kolkata', locale: 'en-IN' });
  ctx.setDefaultTimeout(30000);
  const page = await ctx.newPage();
  const log = { console: [], failed: [], writes: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  page.on('requestfailed', r => log.failed.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 100) + ' ' + (r.failure()?.errorText || '')));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 100)); });
  page.on('request', r => { if (r.method() !== 'GET' && /rpc|rest\/v1\//.test(r.url()) && !/get_|list_|announcement_audience|student_safety_flags|my_staff|assistant_my/.test(r.url())) log.writes.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 90)); });
  return { ctx, page, log };
}
async function signIn(opts = {}) {
  const s = await newPage(opts); const p = s.page;
  for (let a = 0; a < 3; a++) {
    await p.goto(BASE); await p.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
    await p.getByRole('textbox', { name: 'Email address' }).fill(opts.email || email);
    await p.getByLabel('Password', { exact: true }).fill(pw);
    const t = Date.now(); await p.getByRole('button', { name: 'Sign in', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await p.getByRole('tab', { name: 'Schedule' }).or(p.getByRole('button', { name: 'Retry', exact: true })).or(p.getByRole('button', { name: 'Create my workspace' })).or(p.getByRole('tab', { name: 'Home' })).first().waitFor({ timeout: 45000 }).catch(() => {});
      if (await p.getByRole('button', { name: 'Retry', exact: true }).count()) { s.log.failed.push('workspace load failed, Retry'); await p.getByRole('button', { name: 'Retry', exact: true }).click(); } else break;
    }
    if (await p.getByRole('tab', { name: 'Schedule' }).count() || await p.getByRole('button', { name: 'Create my workspace' }).count() || await p.getByRole('tab', { name: 'Home' }).count()) { s.signinMs = Date.now() - t; break; }
  }
  await p.waitForTimeout(1500); return s;
}
async function signUp(em, role = 'Coach') {
  const s = await newPage(); const p = s.page;
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  if (role === 'Parent') await p.getByRole('button', { name: 'Sign up as a Parent' }).click().catch(() => {});
  await p.getByRole('button', { name: 'Create an account', exact: true }).click().catch(() => {});
  await p.getByLabel('Email address', { exact: true }).fill(em);
  await p.getByLabel('Password', { exact: true }).fill(pw);
  await p.getByLabel('Confirm password', { exact: true }).fill(pw);
  await p.getByRole('button', { name: 'Create account', exact: true }).click();
  return s;
}
console.log('DRIVER READY', email);
const ctxObj = { b, pw, email, run, signIn, signUp, newPage };
for (;;) {
  const files = fs.readdirSync(JOBS).filter(f => f.endsWith('.mjs')).sort();
  for (const f of files) {
    const out = JOBS + f.replace(/\.mjs$/, '.out'); const lines = [];
    const orig = console.log; console.log = (...a) => { lines.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); fs.writeFileSync(out, lines.join('\n')); };
    const t = Date.now();
    try { const m = await import(JOBS + f + '?t=' + t); await m.default(ctxObj); } catch (e) { console.log('JOB ERROR', String(e).split('\n').slice(0, 3).join(' ')); }
    console.log('JOB DONE ms', Date.now() - t); console.log = orig;
    fs.renameSync(JOBS + f, JOBS + f + '.done');
  }
  if (fs.existsSync(JOBS + 'STOP')) break;
  await new Promise(r => setTimeout(r, 1000));
}
await b.close();
