// Lane DOR (round 2): behind the doors (fee screens, page editor, assistant's attendance, no connection, resend, link requests), then Publish with a class left off.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, PASS, SHOTS, signIn, sql, watch } from './real';
import { door } from './dor';
import { publishPage } from './real';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const go = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 120)); } };
const names = async (p: Page) => console.log('   C', (await p.locator('[role=button],button,input,textarea').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ').slice(0, 700));
const owner = async (p: Page) => { await signIn(p, st.owner); await p.getByTestId('v6-today').waitFor(); };
const menu = async (p: Page, x: RegExp) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, 'Menu').click(); await b(p, x).click(); await p.waitForTimeout(900); };
const batches = () => sql(`select b.name,b.show_on_page,b.page_left_off from batches b join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.owner}' order by 1`).join(' ; ');
test('fees doors', async ({ browser }) => {
  const p = await (await browser.newContext(o)).newPage(); await owner(p); const open = async () => { await menu(p, /Fees/); await p.getByRole('button', { name: /records/i }).first().click(); await p.waitForTimeout(700); };
  for (const [x, n] of [[/^Review all overdue/, 'fee-overdue'], [/^Create monthly/, 'fee-create'], [/^Fee plan/, 'fee-plan'], [/^Reconciliation/, 'fee-reconcile']] as const) { await open(); await go(n, () => b(p, x).click()); await p.mouse.wheel(0, 900); await door(p, n); }
  await names(p); await open(); await go('bell', () => b(p, /Notifications|needs you|Checking/).first().click()); await door(p, 'fee-bell'); await open(); await go('bar', () => b(p, /Schedule$/).last().click()); await door(p, 'fee-bar-schedule'); await open(); await go('collect', () => p.getByText(/Collect/).first().click()); await door(p, 'fee-bar-collect'); await open(); await go('fee-menu', () => b(p, 'Menu').click()); await door(p, 'fee-menu');
});
test('page editor and publish', async ({ browser }) => {
  test.setTimeout(150_000); const p = await (await browser.newContext(o)).newPage(), log = watch(p); await owner(p); await menu(p, /Your page/); console.log('before', batches()); await go('publish', () => publishPage(p)); await go('details', () => b(p, 'Add these details').click()); await door(p, 'listing', 2500); await names(p);
  await go('fill', async () => { await p.getByLabel(/age group/i).first().fill('5 to 9 years'); await p.getByLabel(/^area|area/i).first().fill('Indiranagar'); }); await go('save', () => b(p, /^Save/).first().click()); await door(p, 'listing-saved', 1800);
  await menu(p, /Your page/); await go('publish2', () => publishPage(p)); await door(p, 'page-live', 2500); console.log('after publish', batches());
  // the coach takes Advanced off in the earlier editor (the only control for it), then unpublishes and publishes again
  sql(`update batches set show_on_page=false where name='Advanced' and academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st.owner}')`); console.log('left off', batches());
  await menu(p, /Your page/); await door(p, 'page-leftoff', 300); await go('unpublish', () => b(p, 'Unpublish').click()); await p.waitForTimeout(1500); await door(p, 'page-draft-leftoff', 300); await go('publish3', () => publishPage(p)); await door(p, 'page-republished', 2500); console.log('republished', batches());
  const url = sql(`select slug from coach_pages where user_id=(select id from auth.users where email='${st.owner}')`)[0]; console.log('slug', url, log.join('|').slice(0, 400));
  const v = await (await browser.newContext(o)).newPage(); await v.goto('/c/' + url); await door(v, 'visitor', 3000);
});
test('no connection, resend, link request, assistant', async ({ browser }) => {
  test.setTimeout(150_000); const l = await (await browser.newContext(o)).newPage(); await l.route(/\/rest\/v1\//, r => r.abort()); await l.goto('/'); await b(l, 'I already have an account').click(); await l.getByLabel('Email', { exact: true }).fill(st.owner); await l.getByLabel('Password', { exact: true }).fill(PASS); await b(l, 'Sign in').click(); await door(l, 'noconnect2', 16_000);
  const r = await (await browser.newContext(o)).newPage(); await r.route(/token\?grant_type/, x => x.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' }, body: JSON.stringify({ code: 'email_not_confirmed', message: 'Email not confirmed' }) })); await r.goto('/'); await b(r, 'I already have an account').click(); await r.getByLabel('Email', { exact: true }).fill(st.owner); await r.getByLabel('Password', { exact: true }).fill(PASS); await b(r, 'Sign in').click(); await door(r, 'resend', 1500);
  const a = await (await browser.newContext(o)).newPage(); const mail = sql(`select u.email from academy_assistants s join auth.users u on u.id=s.user_id where u.email like 'dor-as%' limit 1`)[0]; console.log('asst', mail); await signIn(a, mail); await a.waitForTimeout(2000); await go('open class', () => b(a, /^Open /).first().click()); await door(a, 'asst-class', 1500); await go('mark', () => b(a, /present/i).first().click()); await names(a); await go('save', () => b(a, /save/i).first().click()); await door(a, 'asst-saved', 1500);
});
