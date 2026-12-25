// W7 lane PERA: what makes each owner persona different, on the real local services (01-PRODUCT-SPEC section 2).
import { test, type Page } from '@playwright/test';
import { b, classNow, dump, onboard, sql, watch } from './real';
const id = Date.now().toString(36);
const male = (page: Page) => async (n: string) => { if (n === 'profile') await page.getByRole('radio', { name: 'Male', exact: true }).or(b(page, 'Male')).first().click(); if (n === 'week') await dump(page, 'week-' + Date.now()); };
const tab = (page: Page, n: string) => b(page, new RegExp(n + '$')).last().click();
const add = async (page: Page, names: string) => { await b(page, /^Add Students/).first().click(); await page.getByLabel('Student names').fill(names); await b(page, 'Add these students').click(); await page.waitForTimeout(1300); };
const course = async (page: Page) => { await tab(page, 'Today'); await page.getByRole('button', { name: /Explore →/ }).last().click(); await b(page, /Use this course/).click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(1300); await tab(page, 'Today'); await page.waitForTimeout(800); };
const days = (email: string) => sql(`select b.name, to_char(s.starts_at at time zone 'Asia/Kolkata','Dy HH24:MI'), count(*), min((s.starts_at at time zone 'Asia/Kolkata')::date), max((s.starts_at at time zone 'Asia/Kolkata')::date) from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}' group by 1,2 order by 1,2`).join('\n     ');
const run = (name: string, f: (page: Page, email: string) => Promise<void>) => test(name, async ({ page }) => { test.setTimeout(240_000); const log = watch(page), email = `pera${name}${id}@example.test`; console.log('EMAIL', email); await f(page, email); console.log('ERR', [...new Set(log)].join(' || ')); });

run('p3', async (page, email) => {
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week: 'Beginners: Mon, Wed, Fri – 4:00 to 5:00 PM\nTue/Thu 5:30-6:30pm Intermediate\nSaturday 10am to 11.30am Sketch club' }, async n => { if (n === 'week') await dump(page, 'p3-week'); });
  await dump(page, 'p3-today'); console.log('DB', days(email));
  await b(page, 'Add a Batch').click(); await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Sun 4 pm Clay, 5 pm Collage, 6 pm Craft'); await b(page, 'Read my schedule').click(); await dump(page, 'p3-one-line');
});
run('p4', async (page, email) => {
  await onboard(page, { email, name: 'Arjun Nair', subjects: ['Gymnastics'], week: 'Mon Thu 9pm Tumblers' }, male(page)); await dump(page, 'p4-today');
  await b(page, 'Next class, open plan').click(); await dump(page, 'p4-plan', 1200); await tab(page, 'Today'); await page.getByRole('button', { name: /Explore →/ }).last().click(); await dump(page, 'p4-roadmap'); await tab(page, 'Today'); await b(page, 'View Your Profile').click(); await dump(page, 'p4-page', 1500);
  await tab(page, 'Feedback').catch(async () => { await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 9000 }); await tab(page, 'Feedback'); }); await dump(page, 'p4-feedback');
});
run('p5', async (page, email) => {
  const week = 'Mon Wed Fri 3pm Little Hands\nMon Wed Fri 4pm Beginners\nMon Wed Fri 5pm Intermediate\nMon Wed Fri 9pm Advanced\nTue Thu 4pm Sketching\nTue Thu 5pm Watercolour\nTue Thu 9pm Portfolio\nSat 10am Clay\nSat Sun 11am Family art\nSun 5pm Exam prep';
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week }, async n => { if (n === 'week') await dump(page, 'p5-week'); }); await dump(page, 'p5-today'); console.log('DB', days(email));
  await tab(page, 'Classes'); await dump(page, 'p5-classes', 1200); await b(page, /^Thu 24/).click(); await dump(page, 'p5-classes-thu'); await b(page, /^Fri 25/).click(); await dump(page, 'p5-classes-fri'); await page.evaluate(() => 0); await b(page, /^Sun 27/).click(); await dump(page, 'p5-classes-sun');
  await tab(page, 'Today'); await add(page, 'Aarav\nMira'); await dump(page, 'p5-students');
});
run('p6', async (page, email) => {
  await onboard(page, { email, name: 'Neha Iyer', gender: 'Female', subjects: ['Phonetics & Reading'], week: null }); await page.getByTestId('v6-today').waitFor(); await page.waitForTimeout(1200);
  await b(page, /Picture your students/).click(); await page.getByLabel('Student names').fill('Tara\nDev'); await b(page, 'Add these students').click(); await page.waitForTimeout(1300); await tab(page, 'Today'); await dump(page, 'p6-turn'); await page.getByText('Turn them into a class').click(); await b(page, '✋ Manual').click(); await dump(page, 'p6-manual');
  await page.getByRole('checkbox', { name: 'Sat', exact: true }).or(b(page, 'Sat')).first().click(); await page.getByLabel('Time', { exact: true }).fill('4:00 PM'); await page.getByLabel('Class name', { exact: true }).fill('Home readers'); await b(page, '+ Add this class').click(); await page.waitForTimeout(400); await b(page, 'Preview my week').click(); await b(page, 'Confirm my week').click(); await b(page, /profile is ready/).click({ timeout: 15000 }); await b(page, /Looks good/).click(); await b(page, 'Continue to Today').click(); await page.waitForTimeout(1500); await dump(page, 'p6-today');
  await tab(page, 'Students'); await dump(page, 'p6-students');
  console.log('ENROL', sql(`select s.name, coalesce(b.name,'none') from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id left join enrolments e on e.student_id=s.id left join batches b on b.id=e.batch_id where u.email='${email}'`).join(' | '));
});
run('p7', async (page, email) => {
  await onboard(page, { email, name: 'Arjun Nair', subjects: ['Gymnastics'], week: 'Sat Sun 9am Weekend gym, Sat 11am Teens' }, male(page)); await course(page); await dump(page, 'p7-today'); console.log('DB', days(email));
  await tab(page, 'Classes'); await dump(page, 'p7-classes', 1000); await b(page, /^Thu 24/).click(); await dump(page, 'p7-thu'); await b(page, /^Sat 26/).click(); await dump(page, 'p7-sat');
});
run('p8', async (page, email) => {
  await onboard(page, { email, name: 'Rahul Menon', subjects: ['Football'], week: 'Mon to Sat 6am Morning squad\nMon to Fri 5pm Juniors\nMon Wed Fri 9pm Seniors' }, male(page)); await course(page); await add(page, 'Kabir\nVivaan'); await tab(page, 'Today'); await dump(page, 'p8-today', 1200);
  await page.getByText('Your coaching business at a glance').click(); await dump(page, 'p8-glance', 1500); await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 9000 }); await page.waitForTimeout(900); await page.getByText('Smart schedule observations').click(); await dump(page, 'p8-observe', 1200);
  await page.goto('/'); await page.getByTestId('v6-today').waitFor({ timeout: 9000 }); await page.waitForTimeout(900); await b(page, /^Growth/).first().click(); await dump(page, 'p8-growth', 1200); console.log('DB', days(email));
});
