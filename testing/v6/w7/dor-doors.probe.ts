// Lane DOR (round 2): every place where an earlier-looking screen still opens while V6 is on. One picture per door.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, PASS, SHOTS, signIn, watch } from './real';
import { door } from './dor';
import { publishPage } from './real';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const go = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).split('\n').slice(0, 1).join('').slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 120)); } };
const owner = async (p: Page) => { await signIn(p, st.owner); await p.getByTestId('v6-today').waitFor(); };
test('signed out and opening', async ({ browser }) => {
  const p = await (await browser.newContext(o)).newPage();
  for (const [n, u] of [['open', '/open?to=/coach'], ['signup', '/signup'], ['coach-signup', '/coach/signup'], ['auth-recovery', '/auth/recovery'], ['auth-callback', '/auth/callback?error_description=Email+link+is+invalid&error=access_denied&error_code=otp_expired'], ['auth-parent', '/auth/callback?module=parent'], ['public-wrong', '/c/no-such-page'], ['unknown', '/zzz'], ['parent-signup', '/parent/signup'], ['parent', '/parent']] as const) { await p.goto(u); await door(p, n, 1800); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); }
  await p.goto('/'); await b(p, /Get started/).click(); await go('parent chip', () => b(p, 'Sign up as a Parent').click()); await door(p, 'parent-chip', 2000);
  // slow and lost connection around sign-in
  const q = await (await browser.newContext(o)).newPage(); let slow = true; await q.route(/\/rest\/v1\//, async r => { if (slow) await new Promise(x => setTimeout(x, 2500)); await r.continue().catch(() => undefined); });
  await q.goto('/'); await b(q, 'I already have an account').click(); await q.getByLabel('Email', { exact: true }).fill(st.owner); await q.getByLabel('Password', { exact: true }).fill(PASS); await b(q, 'Sign in').click();
  await door(q, 'opening', 900); await door(q, 'opening2', 3000); await door(q, 'opening3', 3000); slow = false; await q.close();
  const l = await (await browser.newContext(o)).newPage(); let lost = true; await l.route(/\/rest\/v1\//, r => lost ? r.abort() : r.continue()); await l.goto('/'); await b(l, 'I already have an account').click(); await l.getByLabel('Email', { exact: true }).fill(st.owner); await l.getByLabel('Password', { exact: true }).fill(PASS); await b(l, 'Sign in').click(); await door(l, 'noconnect', 6000); lost = false;
  await go('retry', () => b(l, /Try again|Retry/).first().click()); await door(l, 'noconnect-retried', 3000);
});
test('owner', async ({ browser }) => {
  test.setTimeout(180_000); const p = await (await browser.newContext(o)).newPage(), log = watch(p); await owner(p); const menu = async (x: RegExp) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, 'Menu').click(); await b(p, x).click(); await p.waitForTimeout(900); };
  await menu(/Fees/); await door(p, 'v6-fees'); await go('records', () => p.getByRole('button', { name: /Parents pay you|fee records|records/i }).first().click()); await door(p, 'fees-records'); console.log('C', (await p.locator('[role=button],button').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ').slice(0, 900));
  await menu(/Your page/); await door(p, 'v6-page'); await go('publish', () => publishPage(p)); await door(p, 'v6-page-needs'); await go('details', () => b(p, 'Add details').click()); await door(p, 'listing'); console.log('C', (await p.locator('[role=button],button,input,textarea').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ').slice(0, 900));
  await go('listing menu', () => b(p, /menu|more/i).first().click()); await door(p, 'listing-menu');
  await menu(/Academy/); await go('staff', () => b(p, /Meera Rao/).click()); await door(p, 'staff', 1800); await p.screenshot({ path: SHOTS + 'door-staff-full.png' });
  for (const [x, n] of [[/reminder/i, 'set-reminders'], [/Support/i, 'set-support'], [/Privacy/i, 'set-privacy']] as const) { await menu(/Settings/); await go(n, () => b(p, x).first().click()); await door(p, n); }
  await go('delete', () => b(p, /sign out of all|all devices/i).first().click()); await door(p, 'set-privacy-ask', 500);
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, /Students$/).last().click(); await p.getByText('Mira S').first().click(); await go('thread', () => b(p, /Messages with/).click()); await door(p, 'student-thread', 1500);
  await go('crash', async () => { await p.evaluate(() => { Intl.DateTimeFormat.prototype.formatToParts = () => { throw new Error('test'); }; Intl.DateTimeFormat.prototype.format = () => { throw new Error('test'); }; Date.prototype.toLocaleDateString = () => { throw new Error('t'); }; }); await b(p, /Today$/).last().click(); }); await door(p, 'crash', 1500); console.log('E', log.join('|').slice(0, 500));
});
test('assistant', async ({ browser }) => {
  const p = await (await browser.newContext(o)).newPage(); await p.goto(st.asst); await p.waitForTimeout(1200); await door(p, 'asst-open'); if (await b(p, /Get started/).count()) await b(p, /Get started/).click(); else if (!await p.getByLabel('Confirm password').count()) await b(p, 'Create account').click();
  await p.getByLabel('Email', { exact: true }).fill(`dor-as${Date.now().toString(36)}@example.test`); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await p.route(/assistant/, async r => { await new Promise(x => setTimeout(x, 1500)); await r.continue().catch(() => undefined); }); await b(p, 'Create account').click(); await door(p, 'asst-checking', 1300); await door(p, 'asst-home', 5000);
  await p.unroute(/assistant/); await p.route(/assistant/, r => r.abort()); await p.reload(); await door(p, 'asst-error', 5000);
  const q = await (await browser.newContext(o)).newPage(); await q.goto('/?assistant_invite=' + 'b'.repeat(64)); await q.waitForTimeout(1500); if (await b(q, /Get started/).count()) await b(q, /Get started/).click(); else if (!await q.getByLabel('Confirm password').count()) await b(q, 'Create account').click(); await q.getByLabel('Email', { exact: true }).fill(`dor-ax${Date.now().toString(36)}@example.test`); await q.getByLabel('Password', { exact: true }).fill(PASS); await q.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(q, 'Create account').click(); await door(q, 'asst-badlink', 4000);
});
