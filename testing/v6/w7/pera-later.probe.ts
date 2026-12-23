// W7 lane PERA: a class added on 25 December, and what is left after the weeks that were made have passed. Uses the coaches made by pera-personas.
import { test } from '@playwright/test';
import { b, dump, signIn, sql, watch } from './real';
const last = (p: string) => sql(`select email from auth.users where email like 'pera${p}%' order by created_at desc limit 1`)[0];
const tab = (page: import('@playwright/test').Page, n: string) => b(page, new RegExp(n + '$')).last().click();
const n = (e: string, w = '') => sql(`select count(*) from class_sessions s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${e}' ${w}`)[0];
test('add a class on the empty Friday 25 December', async ({ page }) => {
  const email = last(process.env.PERA_FRI ?? 'p7'), log = watch(page); await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await tab(page, 'Classes'); await b(page, /^Fri 25/).click(); await b(page, '+ Add a class').click(); await dump(page, 'l-add');
  await b(page, '✋ Manual').click().catch(() => {}); await page.getByLabel('Time', { exact: true }).fill('5:00 PM'); await page.getByLabel('Class name', { exact: true }).fill('Friday gym'); const x = b(page, /Add this class|Add a class|Add to/).last(); await x.click(); await page.waitForTimeout(2500); await dump(page, 'l-added');
  console.log('DB', sql(`select b.name, min(s.starts_at), count(*) from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}' group by 1`).join(' | '), 'ERR', log.join('|'));
});
test('nine weeks later', async ({ page }) => {
  const email = last(process.env.PERA_LATE ?? 'p8'); console.log('BEFORE', n(email, 'and s.starts_at>now()'), sql(`update class_sessions s set starts_at=starts_at-interval '63 days', ends_at=ends_at-interval '63 days' from academies a, auth.users u where a.id=s.academy_id and u.id=a.owner_id and u.email='${email}' returning 1`).length, 'AFTER', n(email, 'and s.starts_at>now()'));
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await dump(page, 'l-9w-today', 1500); await tab(page, 'Classes'); await dump(page, 'l-9w-classes', 1200); console.log('STILL', n(email, 'and s.starts_at>now()'));
  await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1000); await b(page, /^Growth/).first().click(); await dump(page, 'l-9w-growth', 1200);
});

test('quick note in a class started early', async ({ page }) => {
  test.setTimeout(150_000); const email = last('p5'); const [ac] = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`);
  const batch = (x: string) => sql(`select id from batches where academy_id='${ac}' and name='${x}'`)[0], kid = sql(`select id from students where academy_id='${ac}' order by name`);
  for (const [k, x] of [[0, 'Beginners'], [1, 'Advanced']] as const) sql(`insert into enrolments(academy_id,student_id,batch_id,starts_on) values ('${ac}','${kid[k]}','${batch(x)}',current_date - 1) on conflict do nothing`);
  const put = (x: string, from: number) => sql(`update class_sessions set starts_at=date_trunc('minute',now())+interval '${from} min', ends_at=date_trunc('minute',now())+interval '${from + 60} min' where id=(select id from class_sessions where batch_id='${batch(x)}' and ends_at>now()-interval '3 hours' order by starts_at limit 1) returning id`)[0];
  put('Beginners', -65); put('Advanced', 5);
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await dump(page, 'q-ended', 1200); await page.getByText('Share how it went').click(); await dump(page, 'q-feedback-ended');
  await tab(page, 'Classes'); await page.waitForTimeout(600); await b(page, /^Open Advanced/).first().click(); await b(page, /Start class/).first().click(); await page.waitForTimeout(1200); await dump(page, 'q-running'); await b(page, /Quick note/).click(); await dump(page, 'q-note');
});
