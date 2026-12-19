// Q39 (R2 lane RA2) helper. Persistent profiles keep the signed-in session; passwords are generated in-process and never stored.
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
export const BASE = 'https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app';
export const SH = new URL('../screenshots/', import.meta.url).pathname;
export const PROF = '/tmp/claude-0/s/934626150196/scratchpad/q39prof-';
export async function open(profile = 'coach', vp = { width: 390, height: 844 }, extra = {}) {
  const ctx = await chromium.launchPersistentContext(PROF + profile, {
    executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: true, viewport: vp, timezoneId: extra.tz || 'Asia/Kolkata', locale: 'en-IN' });
  const page = ctx.pages()[0] || await ctx.newPage();
  const log = { console: [], failed: [], writes: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  page.on('requestfailed', r => log.failed.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 100) + ' ' + (r.failure()?.errorText || '')));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 100)); });
  page.on('request', r => { if (r.method() !== 'GET' && /rpc|rest\/v1\//.test(r.url()) && !/get_|list_|announcement_audience|student_safety_flags|my_staff|assistant_my/.test(r.url())) log.writes.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 90)); });
  return { ctx, page, log };
}
export const shot = async (page, n) => { await page.screenshot({ path: SH + n + '.png' }); return 'testing/2026-12-06/Q18-R2-A2/screenshots/' + n + '.png'; };
export const text = (page) => page.evaluate(() => document.body.innerText);
export async function home(page) {
  await page.goto(BASE); 
  for (let i = 0; i < 3; i++) {
    await page.getByRole('tab', { name: 'Schedule' }).or(page.getByRole('button', { name: 'Retry', exact: true })).or(page.getByRole('button', { name: 'Sign in', exact: true })).first().waitFor({ timeout: 45000 }).catch(() => {});
    if (await page.getByRole('button', { name: 'Retry', exact: true }).count()) await page.getByRole('button', { name: 'Retry', exact: true }).click(); else break;
  }
  await page.waitForTimeout(1500);
}
export async function toClasses(page) {
  await page.getByRole('tab', { name: 'Schedule' }).click(); await page.waitForTimeout(1200);
  const back = page.getByRole('button', { name: 'Back to classes' });
  if (await back.count()) await back.first().click();
  await page.getByRole('button', { name: 'Add a class' }).waitFor({ timeout: 30000 });
  await page.getByText('Loading…').first().waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1000);
}
export async function jump(page, d) { await toClasses(page); if (!await page.getByLabel('Class date (YYYY-MM-DD)').count()) await page.getByRole('button', { name: 'Jump to a date' }).click(); await page.getByLabel('Class date (YYYY-MM-DD)').fill(d); await page.getByRole('button', { name: 'Show date' }).click(); await page.waitForTimeout(2500); }
export const R = {};
export function rec(id, status, actual, ev = '') { R[id] = { status, actual, ev }; console.log('RESULT', id, status, '|', actual, '|', ev); }
export async function step(page, name, fn) { try { await fn(); } catch (e) { console.log('STEPFAIL', name, String(e).split('\n')[0]); await shot(page, 'Q39-' + name + '--stepfail').catch(() => {}); console.log((await text(page).catch(() => '')).slice(0, 900).replace(/\n/g, ' | ')); } }
export async function buttons(page) { return page.getByRole('button').evaluateAll(es => es.map(e => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean)); }
