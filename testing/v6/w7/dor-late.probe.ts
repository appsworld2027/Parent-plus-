// Lane DOR (round 2): remaining doors, ideas that learn, sign-out, change messages from two phones, an answer given twice.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, PASS, SHOTS, signIn, sql, watch } from './real';
import { door } from './dor';
const st = JSON.parse(readFileSync(SHOTS + 'dor-state.json', 'utf8')), o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const go = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 120)); } };
const owner = async (p: Page) => { await signIn(p, st.owner); await p.getByTestId('v6-today').waitFor(); };
const A = `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${st.owner}')`;
test('ideas', async ({ browser }) => {
  const p = await (await browser.newContext(o)).newPage(); await owner(p); const uid = sql(`select id from auth.users where email='${st.owner}'`)[0], idea = async (n: string) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, 'Personalize your Profile').count(); await b(p, /Ideas/).first().click({ timeout: 1500 }).catch(() => undefined); await door(p, n, 1200); };
  sql(`update class_sessions set starts_at=starts_at+interval '3 hours', ends_at=ends_at+interval '3 hours' where academy_id=${A} and starts_at::date=now()::date and starts_at<now()`);
  await idea('ideas-1'); const card = async () => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').match(/TRY THIS TODAY \| ([^|]+)/i)?.[1]; console.log('idea', await card()); await go('open try', () => p.getByText(/Try this today/i).first().click()); await door(p, 'try', 1200); console.log('controls', (await p.locator('[role=button]').allInnerTexts()).join(' · '));
  await b(p, 'Back').click(); await go('save a row', () => b(p, /^Rainy-day/).click()); await door(p, 'ideas-saved', 300); console.log('rows', sql(`select item_id,state,state_on from coach_saved_items where user_id='${uid}'`));
  // put aside in the earlier app or on another device: is it offered again?
  sql(`insert into coach_saved_items(user_id,item_id,state,state_on) values ('${uid}','dr-a-zoom','not_relevant',current_date)`); await idea('ideas-2'); console.log('after put aside', await card()); await go('ideas rows', async () => { await b(p, 'Back').first().click(); }); 
});
test('two answers, sign out', async ({ browser }) => {
  const id = '11111111-2222-4333-8444-' + Date.now().toString().slice(-12); sql(`insert into observations select (jsonb_populate_record(x,jsonb_build_object('id','${id}','note','Kept trying until the sky was blended.','revision',1))).* from observations x where x.academy_id=${A} order by created_at limit 1`); sql(`insert into observation_recipients select (jsonb_populate_record(r,jsonb_build_object('observation_id','${id}'))).* from observation_recipients r join observations x on x.id=r.observation_id where x.academy_id=${A} and x.id<>'${id}' limit 1`); sql(`insert into feedback_for_owner(observation_id,academy_id,asked_by) select '${id}',academy_id,author_id from observations where id='${id}'`);
  const cx = await browser.newContext(o), p = await cx.newPage(); await owner(p); const q = await (await browser.newContext(o)).newPage(); await owner(q); const open = async (x: Page) => { await x.getByTestId('v6-today').waitFor(); await x.waitForTimeout(800); await b(x, /^Notifications/).first().click(); await b(x, /to approve/).click(); await b(x, 'Approve and send').waitFor(); };
  await open(p); await open(q); await b(p, /Give it back/).click(); await p.waitForTimeout(900); await b(q, 'Approve and send').click(); await door(q, 'late-send', 1500); console.log('after give back, other tab sends:', sql(`select f.state,(select string_agg(h.state,',') from parent_feedback_handoffs h where h.observation_id=f.observation_id) from feedback_for_owner f where observation_id='${id}'`));
  await q.close(); console.log('storage before', await p.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)].join(' / '))); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await b(p, 'Menu').click(); await b(p, /Settings/).click(); await b(p, 'Sign out').click(); await door(p, 'signed-out', 2000); console.log('storage after', await p.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).slice(0, 700)));
});
test('other doors', async ({ browser }) => {
  const r = await (await browser.newContext(o)).newPage(); await r.route(/token\?grant_type/, x => x.request().method() === 'OPTIONS' ? x.continue() : x.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify({ error_code: 'email_not_confirmed', code: 400, msg: 'Email not confirmed' }) })); await r.goto('/'); await b(r, 'I already have an account').click(); await r.getByLabel('Email', { exact: true }).fill(st.owner); await r.getByLabel('Password', { exact: true }).fill(PASS); await b(r, 'Sign in').click(); await door(r, 'resend', 1500);
  const cx = await browser.newContext(o), p = await cx.newPage(), log = watch(p); await owner(p); const other = sql(`select id from auth.users where email like 'dor-ax%' limit 1`)[0]; try { sql(`insert into academy_link_requests(academy_id,coach_user_id) values (${A},'${other}')`); } catch (e) { console.log(String(e).slice(0, 300)); }
  await p.reload(); await p.getByTestId('v6-today').waitFor(); await b(p, 'Menu').click(); await b(p, /Academy/).click(); await door(p, 'link-request', 1800);
  // a parent writes: the thread opens from Notifications
  const px = await (await browser.newContext(o)).newPage(); await px.goto('/parent'); await px.getByLabel('Email address').first().fill(st.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor(); console.log('P', (await px.locator('[role=button],button').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ').slice(0, 500));
  // two phones: moved on A and families told; cancelled on B; A must still offer the new message
  console.log('E', log.join('|').slice(0, 300));
});
