// Long-lived driver: signs up fictional accounts with in-memory passwords (never written or printed),
// keeps their browser contexts, and runs job modules dropped in scripts/queue/ (export default async (ctx) => result).
import { chromium } from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as L from './lib.mjs';
const Q = L.OUT + 'scripts/queue/', D = L.OUT + 'scripts/done/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const accounts = {}; // role -> { email, pw, context, page }
function hook(page) {
  page.on('console', m => { if (m.type() === 'error') L.log.console.push({ url: page.url(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', e => L.log.console.push({ url: page.url(), text: 'pageerror ' + String(e).slice(0, 300) }));
  page.on('response', r => { if (r.status() >= 400) L.log.network.push({ t: new Date().toISOString(), status: r.status(), method: r.request().method(), url: r.url().replace(/\?.*/, '').slice(0, 200) }); });
}
async function newCtx(size = { width: 390, height: 844 }) { const context = await browser.newContext({ viewport: size }); const page = await context.newPage(); hook(page); return { context, page }; }
async function signup(role, email, parent = false) {
  const pw = crypto.randomBytes(18).toString('base64url') + 'Aa9!';
  const { context, page } = await newCtx();
  await page.goto(L.BASE, { waitUntil: 'networkidle' });
  await page.getByText(parent ? 'Sign up as a Parent' : 'Sign up as a Coach').first().click();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pw);
  await page.getByLabel('Confirm password').fill(pw);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForTimeout(9000);
  accounts[role] = { email, pw, context, page };
  return L.text(page);
}
async function signin(role, size) {
  const a = accounts[role]; const { context, page } = await newCtx(size);
  await page.goto(L.BASE + (a.parent ? '/parent' : ''), { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(a.email);
  await page.getByLabel('Password', { exact: true }).fill(a.pw);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForTimeout(8000);
  return { context, page };
}
const ctx = { L, browser, accounts, signup, signin, newCtx, fs };
fs.writeFileSync(L.OUT + 'logs/driver.ready', new Date().toISOString());
for (;;) {
  const jobs = fs.readdirSync(Q).filter(f => f.endsWith('.mjs')).sort();
  for (const j of jobs) {
    const src = Q + j, dst = D + j; fs.renameSync(src, dst);
    let out;
    try { const m = await import(dst + '?' + Date.now()); out = { ok: true, result: await m.default(ctx) }; }
    catch (e) { out = { ok: false, err: String(e).slice(0, 1500) }; }
    fs.writeFileSync(L.OUT + 'logs/' + j.replace('.mjs', '.out.json'), JSON.stringify(out, null, 2));
    fs.writeFileSync(L.OUT + 'logs/net-console.json', JSON.stringify(L.log, null, 1));
  }
  if (fs.existsSync(Q + 'STOP')) break;
  await new Promise(r => setTimeout(r, 1000));
}
await browser.close();
