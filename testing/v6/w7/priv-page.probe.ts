// W7 lane PRIV (b),(e): publish on the real database with children's names in class names; read the page as a guest; cancel a class whose name holds a child's name.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, dump, SHOTS, signIn, sql, watch } from './real';
import { publishPage } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8')), HOST = 'coach.example.test', o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
test.use({ launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessRespectPreflightResults,BlockInsecurePrivateNetworkRequests'] } });
const https = (p: Page) => p.route(`https://${HOST}/**`, async r => { const h = { ...r.request().headers() }; delete h.origin; delete h.referer; await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(`https://${HOST}`, 'http://127.0.0.1:18092'), headers: h }) }); });
const RE = /mira|\bom\b|patil|joy\b|fernandes|आरव|zo[eë]|kabir/i;
test('page', async ({ browser }) => {
  test.setTimeout(200_000); const mine = `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${S.coach}')`;
  if (!sql(`select 1 from batches where academy_id=${mine} and name='Mira and Kabir'`).length) {
    sql(`with b as (insert into batches(id,academy_id,name) values(gen_random_uuid(),${mine},'Mira and Kabir') returning id,academy_id) insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) select gen_random_uuid(),academy_id,id,date_trunc('hour',now())+interval '3 hours',date_trunc('hour',now())+interval '4 hours','scheduled' from b`);
    sql(`insert into enrolments(id,academy_id,batch_id,student_id,starts_on) select gen_random_uuid(),b.academy_id,b.id,s.id,current_date from batches b join students s on s.academy_id=b.academy_id where b.academy_id=${mine} and b.name='Mira and Kabir' and s.name in ('Mira S','Kabir')`); }
  sql(`update class_sessions set starts_at=starts_at+interval '5 hours', ends_at=ends_at+interval '5 hours' where academy_id=${mine} and starts_at<now() and ends_at>now()`);
  const ctx = await browser.newContext(o), c = await ctx.newPage(), log = watch(c); await https(c); await c.goto(`https://${HOST}/`);
  await b(c, 'I already have an account').click(); await c.getByLabel('Email', { exact: true }).fill(S.coach); await c.getByLabel('Password', { exact: true }).fill('fictional-pass-9'); await b(c, 'Sign in').click(); await c.waitForTimeout(4000); console.log('E', log.splice(0).join('|')); await c.getByTestId('v6-today').waitFor();
  await b(c, /View Your Profile/).first().click(); await dump(c, 'priv-g1-page', 1500);
  await publishPage(c).catch(e => console.log(String(e).slice(0, 200))); await dump(c, 'priv-g2-publish', 2500); console.log('E', log.join('|')); await ctx.storageState({ path: SHOTS + 'priv-coach.json' });
  console.log(sql(`select status,slug,token from coach_pages p join auth.users u on u.id=p.user_id where u.email='${S.coach}'`));
});
