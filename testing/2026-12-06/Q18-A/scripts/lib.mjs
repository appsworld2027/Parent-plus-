// Q19 lane A helper: headless Chrome against the 605aba0f preview (real parentplus-dev).
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
export const BASE = process.env.BASE || 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
export const OUT = '/home/claude/qa-q19/testing/2026-12-06/Q18-A';
export async function open(vp = { width: 390, height: 844 }, storage) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: vp, storageState: storage, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const log = { console: [], failed: [], pageerror: [] };
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.console.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => log.pageerror.push(e.message.slice(0, 300)));
  page.on('response', r => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/\?.*/, '').slice(0, 160)}`); });
  page.on('requestfailed', r => log.failed.push(`FAILED ${r.method()} ${r.url().slice(0, 160)} ${r.failure()?.errorText}`));
  return { browser, ctx, page, log };
}
export const shot = (page, id, step) => page.screenshot({ path: `${OUT}/screenshots/${id}--${step}.png`, fullPage: false });
export async function text(page) { return (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 3000); }
export const PW = process.env.Q19_PW; // run-scoped, never committed (scratchpad)
export const emailFor = (run) => `qa-q19-${run}-coach@example.test`;
export async function signIn(page, email, pw = PW) {
  await page.goto(BASE);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(pw);
  const t = Date.now();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('tab', { name: /Today/ }).first().waitFor({ timeout: 30000 }).catch(() => {});
  const ms = Date.now() - t;
  await page.waitForFunction(() => !/Loading|Checking…/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  return ms;
  return Date.now() - t;
}
