// Q21 shared helpers for live journeys against the preview (real parentplus-dev backend).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
export const BASE = process.env.BASE || 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const OUT = path.resolve(new URL('..', import.meta.url).pathname);
export const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
export async function open({ width = 390, height = 844, storage } = {}) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width, height }, storageState: storage });
  ctx.setDefaultTimeout(30000);
  const page = await ctx.newPage();
  const diag = { console: [], failed: [], requests: [] };
  page.on('console', m => { if (m.type() === 'error') diag.console.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => diag.console.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('requestfailed', r => diag.failed.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')} ${r.failure()?.errorText ?? ''}`));
  page.on('response', async r => {
    const u = r.url();
    if (r.status() >= 400) diag.failed.push(`${r.status()} ${r.request().method()} ${u.replace(/[?#].*$/, '')}`);
    if (u.includes('supabase.co')) diag.requests.push({ m: r.request().method(), u: u.replace(/apikey=[^&]+/, ''), s: r.status() });
  });
  return { browser, ctx, page, diag };
}
export async function snap(page, id, step) {
  const f = path.join(SHOTS, `${id}--${step}.png`);
  await page.screenshot({ path: f, fullPage: false });
  return path.relative(path.resolve(OUT, '../../..'), f);
}
export function save(name, obj) { fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2)); }
