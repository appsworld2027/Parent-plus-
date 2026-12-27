// W7 lane PERA: which Today appears for which facts, on the real local services (01-PRODUCT-SPEC section 3), two facts at once included.
import { test, type Page } from '@playwright/test';
import { b, classNow, dump, onboard, sql, watch } from './real';
/** real.ts picks a gender by part of the name, so "Male" would press Female: pressed here by its exact name. */
const male = (page: Page) => async (n: string) => { if (n === 'profile') await page.getByRole('radio', { name: 'Male', exact: true }).or(b(page, 'Male')).first().click(); };
const id = Date.now().toString(36);
/** Cards with the blue next-step outline, found by the main colour of the border. */
const outlined = (page: Page) => page.evaluate(() => [...document.querySelectorAll('div')].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return parseFloat(s.borderTopWidth) >= 1.5 && r.width > 280 && r.height > 50; }).map(e => `${getComputedStyle(e).borderTopColor} ${(e.textContent || '').slice(0, 40)}`));
const at = async (page: Page, name: string) => { await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 15000 }); await page.waitForTimeout(1500); await dump(page, name); console.log('   OUTLINED:', JSON.stringify(await outlined(page))); };
const own = (email: string) => sql(`select a.id, u.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0].split('\t');
const away = (user: string, days: number) => sql(`update coach_persona set prefs=jsonb_set(prefs,'{lastSeenAt}',to_jsonb((now()-interval '${days} days')::text)) where user_id='${user}' returning prefs->>'lastSeenAt'`);
const draft = (ac: string, user: string, batch: string, kid: string, text: string, scope = 'student') => sql(`with n as (insert into voice_notes(academy_id,batch_id,created_by,storage_path,state,duration_seconds) values ('${ac}','${batch}','${user}','fictional/x','drafted',5) returning id), d as (insert into voice_drafts(voice_note_id,academy_id,transcript) select id,'${ac}','fictional' from n returning id) insert into voice_draft_items(draft_id,academy_id,student_id,text,scope) select id,'${ac}',${scope === 'batch' ? 'null' : `'${kid}'`},'${text}','${scope}' from d returning id`);

test('stage 2, 4 and 5: later, students first', async ({ page }) => {
  test.setTimeout(240_000); const email = `perast${id}@example.test`, log = watch(page); console.log('EMAIL', email);
  await onboard(page, { email, name: 'Neha Iyer', gender: 'Female', subjects: ['Phonetics & Reading'], week: null }); await page.waitForTimeout(1500); await dump(page, 'st2-first');
  await at(page, 'st2'); await b(page, /Picture your students/).click(); await page.getByLabel('Student names').fill('Tara\nDev\nIsha'); await b(page, 'Add these students').click(); await page.waitForTimeout(1200);
  await at(page, 'st4'); await page.getByText('Turn them into a class').click(); await dump(page, 'st4-schedule');
  await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Sat Sun 10am Little readers'); await b(page, 'Read my schedule').click(); await b(page, 'Confirm my week').click(); await b(page, /profile is ready/).click({ timeout: 15000 }); await dump(page, 'st4-snapshot'); await b(page, 'Skip to Today').click(); await dump(page, 'st4-today', 2000);
  await at(page, 'st5'); console.log('ERR', [...new Set(log)].join(' || '));
});
test('stage 6 and the order of checks', async ({ page }) => {
  test.setTimeout(300_000); const email = `peraord${id}@example.test`, log = watch(page); console.log('EMAIL', email);
  await onboard(page, { email, name: 'Arjun Nair', subjects: ['Gymnastics'], week: 'Mon Tue Wed Thu Fri Sat Sun 9pm Tumblers' }, male(page));
  await page.getByRole('button', { name: /Explore →/ }).last().click(); await b(page, /Use this course/).click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(1200);
  await at(page, 'st6');
  await page.getByText('Add your first students').click(); await page.getByLabel('Student names').fill('Rohan\nDiya'); await b(page, 'Add these students').click(); await page.waitForTimeout(1200);
  await at(page, 'st7');
  const [ac, user] = own(email), batch = sql(`select id from batches where academy_id='${ac}'`)[0], kids = sql(`select id,name from students where academy_id='${ac}' order by name`).map(x => x.split('\t')); console.log('KIDS', JSON.stringify(kids), sql(`select count(*) from enrolments where academy_id='${ac}'`).join());
  draft(ac, user, batch, kids[0][0], 'Diya held a steady balance today.'); draft(ac, user, batch, kids[1][0], 'Rohan landed his first forward roll.');
  await at(page, 'ord-10');
  away(user, 8); await at(page, 'ord-11over10'); await at(page, 'ord-11-reloaded');
  away(user, 31); await at(page, 'ord-12over10');
  away(user, 31); classNow(email, 10); await at(page, 'ord-8over12and10');
  await b(page, 'End class').click(); await page.waitForTimeout(1500); await dump(page, 'ord-9-ended');
  away(user, 31); await at(page, 'ord-9over12and10');
  sql(`update class_runs set started_at=now()-interval '5 hours', ended_at=now()-interval '4 hours' where academy_id='${ac}'`); sql(`update class_sessions set starts_at=starts_at-interval '5 hours', ends_at=ends_at-interval '5 hours' where academy_id='${ac}' and id in (select session_id from class_runs where academy_id='${ac}')`);
  await at(page, 'ord-10again'); await b(page, 'Approve and send all').click(); await page.waitForTimeout(2500); await dump(page, 'ord-sent');
  console.log('RECIP', sql(`select o.note,o.status,o.audience,s.name from observations o left join observation_recipients r on r.observation_id=o.id left join students s on s.id=r.student_id where o.academy_id='${ac}'`).join(' ## '));
  await at(page, 'ord-after'); console.log('ERR', [...new Set(log)].join(' || '));
});
