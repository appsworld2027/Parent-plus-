import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
export const BASE = 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
const SH = new URL('../screenshots/', import.meta.url).pathname;
export const PW = process.env.Q26_TEST_PASSWORD; if (!PW) throw new Error('set Q26_TEST_PASSWORD (fictional dev account)');
export async function browser() { return chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: true }); }
export async function session(b, email, vp = { width: 390, height: 844 }) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  const page = await ctx.newPage();
  const log = { console: [], failed: [], writes: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  page.on('requestfailed', r => log.failed.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 90) + ' ' + (r.failure()?.errorText || '')));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 90)); });
  page.on('request', r => { if (r.method() !== 'GET' && /rpc|rest\/v1\/(?!rpc)/.test(r.url()) && !/get_|list_|announcement_audience|student_safety_flags|my_staff|assistant_my/.test(r.url())) log.writes.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').slice(0, 80)); });
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(BASE); await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 30000 });
    await page.getByRole('textbox', { name: 'Email address' }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(PW);
    const t = Date.now(); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await page.getByRole('tab', { name: 'Schedule' }).or(page.getByRole('button', { name: 'Retry', exact: true })).or(page.getByRole('button', { name: 'Create my workspace' })).first().waitFor({ timeout: 45000 }).catch(() => {});
      if (await page.getByRole('button', { name: 'Retry', exact: true }).count()) { log.failed.push('workspace load failed, Retry'); await page.getByRole('button', { name: 'Retry', exact: true }).click(); } else break;
    }
    if (await page.getByRole('tab', { name: 'Schedule' }).count() || await page.getByRole('button', { name: 'Create my workspace' }).count()) { log.signin = Date.now() - t; break; }
  }
  await page.waitForTimeout(1500);
  return { ctx, page, log };
}
export const shot = async (page, n) => { await page.screenshot({ path: SH + n + '.png' }); return n; };
export const text = (page) => page.evaluate(() => document.body.innerText);
export async function toClasses(page) {
  await page.getByRole('tab', { name: 'Schedule' }).click(); await page.waitForTimeout(1200);
  const back = page.getByRole('button', { name: 'Back to classes' });
  if (await back.count()) { await back.first().click(); }
  await page.getByRole('button', { name: 'Add a class' }).waitFor({ timeout: 30000 });
  await page.getByText('Loading…').first().waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1000);
}
export const R = {}; export function rec(id, status, actual, ev) { R[id] = { status, actual, ev }; console.log('RESULT', id, status, '|', actual); }
