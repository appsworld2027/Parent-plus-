import { chromium } from '@playwright/test';
import fs from 'node:fs';
export const BASE = process.env.BASE || 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const OUT = new URL('../', import.meta.url).pathname;
export const SHOTS = OUT + 'screenshots/';
export const log = { console: [], network: [], timings: [] };
export async function launch(size = { width: 390, height: 844 }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  page.on('console', m => { if (m.type() === 'error') log.console.push({ url: page.url(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', e => log.console.push({ url: page.url(), text: 'pageerror ' + String(e).slice(0, 300) }));
  page.on('response', r => { if (r.status() >= 400) log.network.push({ status: r.status(), method: r.request().method(), url: r.url().replace(/\?.*/, '').slice(0, 200) }); });
  page.on('requestfailed', r => log.network.push({ status: 'failed', method: r.method(), url: r.url().replace(/\?.*/, '').slice(0, 200), err: r.failure()?.errorText }));
  return { browser, context, page };
}
export async function shot(page, name) { await page.screenshot({ path: SHOTS + name + '.png' }); return 'testing/2026-12-06/Q18-B/screenshots/' + name + '.png'; }
export async function text(page) { return (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 3000); }
export function save(name, obj) { fs.writeFileSync(OUT + name, JSON.stringify(obj, null, 2)); }
export const PW = 'qa q20 lantern meadow orbit 2026';
export async function signin(page, email) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PW);
  const t = Date.now();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForTimeout(5000);
  log.timings.push({ step: 'signin', ms: Date.now() - t });
}
