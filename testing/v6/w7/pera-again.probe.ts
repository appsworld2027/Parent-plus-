// W7 lane PERA: second reproductions.
import { test } from '@playwright/test';
import { b, dump, signIn, sql } from './real';
test('again', async ({ page }) => {
  const email = sql(`select email from auth.users where email like 'perap5%' order by created_at desc limit 1`)[0];
  sql(`update class_sessions set starts_at=date_trunc('minute',now())+interval '4 min', ends_at=date_trunc('minute',now())+interval '64 min' where id in (select r.session_id from class_runs r join academies a on a.id=r.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}')`);
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await dump(page, 'g-running', 1200); await b(page, /Quick note/).click(); await dump(page, 'g-note', 1200);
  await b(page, /Classes$/).last().click(); await page.waitForTimeout(600); await b(page, /^Thu 24/).click(); await b(page, /^Open Sketching/).click(); await dump(page, 'g-class'); await page.getByText('Attendance', { exact: true }).first().click(); await page.getByLabel('Student names').fill('Zoya'); await b(page, 'Add these students').click(); await dump(page, 'g-added', 1500);
  console.log('ENROL', sql(`select s.name, coalesce(b.name,'none') from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id left join enrolments e on e.student_id=s.id left join batches b on b.id=e.batch_id where u.email='${email}'`).join(' | '));
});
test('updates waiting and no course', async ({ page }) => {
  const [email, ac, user, batch, kid] = sql(`select u.email,a.id,u.id,b.id,(select id from students where academy_id=a.id and name='Tara') from academies a join auth.users u on u.id=a.owner_id join batches b on b.academy_id=a.id where u.email like 'perast%' order by u.created_at desc limit 1`)[0].split('\t');
  console.log('COURSES', sql(`select count(*) from batch_teaching_paths where academy_id='${ac}'`)[0]);
  sql(`insert into enrolments(academy_id,student_id,batch_id,starts_on) values ('${ac}','${kid}','${batch}',current_date - 1) on conflict do nothing`);
  sql(`with n as (insert into voice_notes(academy_id,batch_id,created_by,storage_path,state,duration_seconds) values ('${ac}','${batch}','${user}','fictional/x','drafted',5) returning id), d as (insert into voice_drafts(voice_note_id,academy_id,transcript) select id,'${ac}','fictional' from n returning id) insert into voice_draft_items(draft_id,academy_id,student_id,text,scope) select id,'${ac}','${kid}','Tara read five new words today.','student' from d`);
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await page.waitForTimeout(4000); await dump(page, 'g-10over5');
});
