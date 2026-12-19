import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
export const BASE = 'https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const SHOTS = '/home/claude/qa-q36/testing/2026-12-06/Q18-R2-B2/screenshots';
export const STATE = '/tmp/claude-0/s/934626150196/scratchpad/state'; // session storage only (never committed); no passwords
export async function open(opts = {}) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctxOpts = { viewport: opts.vp || { width: 390, height: 844 } };
  if (opts.tz) ctxOpts.timezoneId = opts.tz;
  if (opts.state) ctxOpts.storageState = `${STATE}/${opts.state}.json`;
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const log = { console: [], failed: [], pageerrors: [], writes: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => log.pageerrors.push(e.message.slice(0, 200)));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.request().method()} ${r.url().slice(0, 140)}`); const u = r.url(); if ((u.includes('/rest/v1/') || u.includes('/functions/v1/')) && r.request().method() !== 'GET' && !/sweep/.test(u)) log.writes.push(`${r.status()} ${r.request().method()} ${u.split(/\/(rest|functions)\/v1\//)[2]?.slice(0, 80)}`); });
  page.on('requestfailed', r => log.failed.push(`FAILED ${r.method()} ${r.url().slice(0, 140)} ${r.failure()?.errorText}`));
  return { browser, ctx, page, log };
}
export const shot = (page, id, step) => page.screenshot({ path: `${SHOTS}/${id}--${step}.png`, fullPage: true });
export const texts = async page => (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 4000);
export const controls = page => page.evaluate(() => [...document.querySelectorAll('[role=button],button,a,input,textarea,[role=tab],[role=checkbox],[role=switch]')].filter(e => e.offsetParent !== null).map(e => `${e.getAttribute('role') || e.tagName}:${(e.getAttribute('aria-label') || e.innerText || e.placeholder || '').slice(0, 50).replace(/\n/g, ' ')}`).join(' ; '));
export const save = async (ctx, name) => ctx.storageState({ path: `${STATE}/${name}.json` });
export async function signUpCoach(page, run, academy, name) {
  const pw = crypto.randomBytes(18).toString('base64url') + 'Aa1!'; // in-process only, never printed or written
  const email = `qa-q36-${run}-coach@example.test`;
  await page.goto(BASE + '/coach/signup'); await page.getByRole('button', { name: 'Create account' }).waitFor({ timeout: 40000 });
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pw); await page.getByLabel('Confirm password').fill(pw);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('button', { name: 'Create my workspace' }).waitFor({ timeout: 40000 });
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await page.getByRole('textbox', { name: 'Academy name' }).fill(academy);
  return email;
}
export async function goMenu(page, item) {
  await page.getByText('☰').first().click(); await page.waitForTimeout(800);
  await page.getByRole('button', { name: item, exact: true }).click(); await page.waitForTimeout(3000);
}
export const sect = async (page, from, n = 900) => { const t = await texts(page); const i = t.indexOf(from); return i >= 0 ? t.slice(i, i + n) : 'NOTFOUND ' + from + ' :: ' + t.slice(0, 300); };
export const dump = (log) => console.log('LOG', JSON.stringify(log));
