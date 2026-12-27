// W7 round 2, lane STA, real local services: the short messages of setup, the empty states of a new coach, and a delayed, failing and lost API.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { PASS, b, onboard, sql, watch } from './real';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const say = (o: object) => { appendFileSync(`${OUT}real.jsonl`, JSON.stringify(o) + '\n'); };
const API = 'https://127.0.0.1:54322/rest/**';
const seen = (p: Page) => p.evaluate(() => ({ ids: [...new Set([...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!))].join(), w: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 400) }));
const toast = async (p: Page, name: string) => { const at = Date.now(), t = p.getByTestId('v6-toast'); await t.waitFor({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(150);
  const o = await p.evaluate(() => { const e = document.querySelector('[data-testid=v6-toast]'); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e), w = getComputedStyle(e.querySelector('[role=status] *,[role=alert] *') ?? e); return { text: (e as HTMLElement).innerText, left: r.left, right: innerWidth - r.right, bottom: innerHeight - r.bottom, bg: c.backgroundColor, radius: c.borderRadius, color: w.color, size: w.fontSize, weight: w.fontWeight }; });
  await p.screenshot({ path: `${OUT}toast-${name}.png` }); await t.waitFor({ state: 'detached', timeout: 6000 }).catch(() => undefined); say({ toast: name, ...o, gone: Date.now() - at }); };
const mail = (x: string) => `sta-${x}-${Date.now().toString(36)}@example.test`;
test('setup messages', async ({ page }) => {
  const log = watch(page); await page.goto('/'); await b(page, /Get started/).click(); await page.getByText('Parent', { exact: true }).click(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}real-parent.png` }); say({ step: 'parent', ...(await seen(page)) });
  await page.goto('/'); await b(page, /Get started/).click(); await page.getByLabel('Email', { exact: true }).fill(mail('msg')); await page.getByLabel('Password', { exact: true }).fill(PASS); await page.getByLabel('Confirm password', { exact: true }).fill('other-pass-1'); await b(page, 'Create account').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}real-auth-error.png`, fullPage: true }); say({ step: 'auth mismatch', ...(await seen(page)) });
  await page.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(page, 'Create account').click(); await page.getByTestId('v6-profile').waitFor(); await b(page, 'Continue').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}real-profile-error.png` }); say({ step: 'profile empty', ...(await seen(page)) });
  await page.getByLabel('Name', { exact: true }).fill('Ananya Rao'); const boxes = page.getByRole('checkbox'); say({ boxes: await boxes.count() }); for (const s of await boxes.all()) { if (await s.getAttribute('aria-checked') !== 'true') await s.click(); if (await page.getByTestId('v6-toast').count()) break; } await toast(page, 'three');
  for (const s of await boxes.all()) if (await s.getAttribute('aria-checked') === 'true' && await s.getAttribute('aria-label') !== 'Drawing & Art' && (await s.textContent())?.trim() !== 'Drawing & Art') await s.click();
  await b(page, 'Continue').click(); await page.getByTestId('v6-academy').waitFor(); await b(page, 'Clear').click().catch(() => undefined); const name = page.getByLabel('Academy name', { exact: true }); await name.fill(''); await b(page, 'Continue').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}real-academy-error.png` }); say({ step: 'academy empty', ...(await seen(page)) });
  await name.fill('Rao Studio'); await b(page, 'Continue').click(); await page.getByTestId('v6-b_schedule').waitFor();
  await b(page, 'Start recording').click(); await toast(page, 'mic');
  await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('hello there'); await b(page, 'Read my schedule').click(); await toast(page, 'unreadable');
  await b(page, /Manual/).click(); await b(page, '+ Add this class').click(); await toast(page, 'no-day'); await b(page, 'Mon').click(); await page.getByLabel('Time', { exact: true }).fill('noonish'); await b(page, '+ Add this class').click(); await toast(page, 'bad-time');
  await page.getByLabel('Time', { exact: true }).fill('4:00 PM'); await page.getByLabel('Class name', { exact: true }).fill('Beginners'); await b(page, '+ Add this class').click(); await toast(page, 'added');
  await b(page, 'Preview my week').click(); await page.getByTestId('v6-b_review').waitFor(); await b(page, /^Remove/).click(); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}real-week-empty.png` }); say({ step: 'week empty', ...(await seen(page)) });
  await b(page, '+ Add a class').click(); await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Mon Wed Fri 4pm Beginners'); await b(page, 'Read my schedule').click();
  await page.route(API, r => (r.request().method() === 'POST' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Fictional outage"}' }) : r.continue()));
  await b(page, 'Confirm my week').click(); await b(page, 'Try again').waitFor({ timeout: 20000 }).catch(() => undefined); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}real-build-error.png` }); say({ step: 'build error', ...(await seen(page)) });
  await page.unroute(API); await b(page, 'Try again').click(); await b(page, /profile is ready/).waitFor({ timeout: 20000 }); await page.waitForTimeout(3000); await page.screenshot({ path: `${OUT}real-build-ok.png` }); say({ step: 'build ok', ...(await seen(page)), log: log.slice(0, 5) });
});
test('empty, new coach', async ({ page }) => {
  await onboard(page, { email: mail('empty'), name: 'Ananya Rao', week: null, gender: 'Female' }); await page.getByTestId('v6-today').waitFor({ timeout: 15000 }); await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}real-today-empty.png` }); say({ step: 'today empty', ...(await seen(page)) });
  await b(page, /Classes$/).last().click(); await page.getByTestId('v6-classes').waitFor(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}real-classes-empty.png` }); say({ step: 'classes empty', ...(await seen(page)) });
  await b(page, 'Add my schedule').click(); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}real-empty-go.png` }); say({ step: 'add my schedule', ...(await seen(page)) });
  await page.goto('/?v6change'); await page.getByTestId('v6-today').waitFor(); await b(page, /Classes$/).last().click(); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}real-change-empty.png` }); say({ step: 'change empty', ...(await seen(page)) });
});
test('today, real API', async ({ page }) => {
  await onboard(page, { email: mail('api'), name: 'Ananya Rao', gender: 'Female' }); 
  await page.route(API, async r => { await new Promise(ok => setTimeout(ok, 1800)); await r.continue().catch(() => undefined); }); await page.goto('/'); for (const ms of [700, 1500, 2500, 3500, 4500]) { await page.waitForTimeout(ms === 700 ? 700 : 900); await page.screenshot({ path: `${OUT}real-slow-${ms}.png` }); say({ step: `slow ${ms}`, ...(await seen(page)) }); }
  await page.unroute(API); await page.waitForTimeout(6000); await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(800);
  await page.route(API, r => (r.request().method() === 'GET' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Fictional outage"}' }) : r.continue()));
  await b(page, /Classes$/).last().click(); await page.getByTestId('v6-error').waitFor({ timeout: 9000 }).catch(() => undefined); await page.screenshot({ path: `${OUT}real-classes-error.png` }); say({ step: 'classes error', ...(await seen(page)) });
  await b(page, /^🏠 ?Today|Today$/).last().click(); await page.waitForTimeout(2500); await page.screenshot({ path: `${OUT}real-today-error.png` }); say({ step: 'today error', ...(await seen(page)) });
  await page.unroute(API); await b(page, 'Try again').click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}real-today-again.png` }); say({ step: 'today again', ...(await seen(page)) });
  await b(page, /Classes$/).last().click(); await page.waitForTimeout(600); await page.goBack({ timeout: 4000 }).catch(() => undefined); await page.waitForTimeout(600); say({ step: 'browser back from Classes', url: page.url(), history: await page.evaluate(() => history.length) });
});

test('build fails, the coach goes on', async ({ page }) => {
  const email = mail('lost'), rows = () => sql(`select count(*) from batches b join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0];
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female' }, async n => { if (n === 'week') await page.route(API, r => (r.request().method() === 'POST' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Fictional outage"}' }) : r.continue())); }).catch(e => say({ step: 'onboard stopped', e: String(e).slice(0, 160) }));
  await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}real-lost-1.png` }); say({ step: 'went on', batches: rows(), ...(await seen(page)) });
  await page.unroute(API); await page.waitForTimeout(4000); await page.goto('/'); await page.waitForTimeout(3000); await page.screenshot({ path: `${OUT}real-lost-2.png` }); say({ step: 'network back, opened again', batches: rows(), ...(await seen(page)) });
});
test('sign up and sign in while the service is down', async ({ page }) => {
  await page.route('https://127.0.0.1:54322/auth/**', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Fictional outage"}' }));
  await page.goto('/'); await b(page, /Get started/).click(); await page.getByLabel('Email', { exact: true }).fill(mail('down')); await page.getByLabel('Password', { exact: true }).fill(PASS); await page.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(page, 'Create account').click(); await page.waitForTimeout(2500); await page.screenshot({ path: `${OUT}real-auth-down.png`, fullPage: true }); say({ step: 'sign-up down', ...(await seen(page)) });
  await page.unroute('https://127.0.0.1:54322/auth/**'); await page.goto('/'); await b(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('sta-nobody@example.test'); await page.getByLabel('Password', { exact: true }).fill(PASS); await b(page, 'Sign in').click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}real-auth-wrong.png` }); say({ step: 'wrong password', ...(await seen(page)) });
});
