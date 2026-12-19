// Q26 exploration helper: persistent profile so the signed-in session survives between steps.
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import fs from 'node:fs';
export const BASE = 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const SHOTS = new URL('../screenshots/', import.meta.url).pathname;
export async function open(profile = 'coach', viewport = { width: 390, height: 844 }) {
  const ctx = await chromium.launchPersistentContext('/tmp/claude-0/s/934626150196/scratchpad/prof-' + profile, {
    executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: true, viewport, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  const page = ctx.pages()[0] || await ctx.newPage();
  const log = { console: [], failed: [], requests: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 300)); });
  page.on('requestfailed', r => log.failed.push(r.method() + ' ' + r.url().slice(0, 160) + ' ' + (r.failure()?.errorText || '')));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.request().method() + ' ' + r.url().slice(0, 160)); });
  page.on('request', r => { if (r.method() !== 'GET' && r.url().includes('supabase.co')) log.requests.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 120)); });
  return { ctx, page, log };
}
export async function shot(page, name) { await page.screenshot({ path: SHOTS + name + '.png', fullPage: false }); return 'testing/2026-12-06/Q18-A2/screenshots/' + name + '.png'; }
export async function dump(page, n = 2500) { const t = await page.evaluate(() => document.body.innerText); console.log('---TEXT---\n' + t.slice(0, n) + '\n---END---'); }
export async function buttons(page) { const b = await page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean)); console.log('BUTTONS:', JSON.stringify(b)); }
