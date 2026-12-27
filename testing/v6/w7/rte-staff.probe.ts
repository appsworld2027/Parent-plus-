// Lane RTE: 13413 (invited coach and administrator after the owner approved the course), 13503 (which month belongs to which class after approval), and the parent's month.
import { test } from '@playwright/test';
import { b, onboard, PASS, signIn, sql } from './real';
import { academyOf, makeAccount, menu, phone, tab } from './rtc';
const D = '/tmp/claude-0/s/088294314898/scratchpad/shots/rte/staff-', id = Date.now().toString(36), own = `rte-own${id}@example.test`; let links: Record<string, string> = {}, ac = '';
const words = async (p: import('@playwright/test').Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
test.describe.configure({ mode: 'serial' });
test('owner', async ({ browser }) => {
  test.setTimeout(200_000); const p = await phone(browser, { permissions: ['clipboard-read', 'clipboard-write'] });
  await onboard(p, { email: own, name: 'Meera Rao', gender: 'Female', subjects: ['Gymnastics'], week: 'Mon Tue Wed Thu Fri Sat Sun 6pm Toddlers, Mon Tue Wed Thu Fri Sat Sun 7pm Ages 9-12, Mon Wed 8pm Teens 14+' }); ac = academyOf(own); console.log(sql(`select name from batches where academy_id='${ac}'`));
  await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await p.waitForTimeout(900); console.log('## before', (await words(p)).slice(0, 600)); await b(p, /^Use this course/).first().click(); await p.waitForTimeout(600); console.log('## sheet', (await p.getByTestId('v6-sheet').last().innerText()).replace(/\s*\n\s*/g, ' | ')); await p.screenshot({ path: `${D}sheet.png` }); await b(p, /^Approve/).last().click(); await p.waitForTimeout(1500);
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await p.waitForTimeout(1200); console.log('## after approval', await words(p)); await p.screenshot({ path: `${D}after.png`, fullPage: true });
  console.log(sql(`select b.name, (select string_agg(x->>'name',' > ') from jsonb_array_elements(p.stages) x) from batch_teaching_paths p join batches b on b.id=p.batch_id where b.academy_id='${ac}'`));
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await menu(p, /Academy/); await p.waitForTimeout(1200); await b(p, /Meera Rao/).click(); await p.waitForTimeout(1000);
  for (const [n, c] of [['Neha Iyer', 'Toddlers'], ['Rahul Das', 'Toddlers']]) { await p.getByLabel('Coach name').fill(n); await p.getByRole('checkbox', { name: `Class ${c}` }).click(); await b(p, 'Create invite link').first().click(); const f = p.getByLabel('Invite link', { exact: true }).first(); await f.waitFor(); links[n] = await f.inputValue(); await b(p, 'Hide link').first().click(); }
});
for (const [n, role] of [['Neha Iyer', 'coach'], ['Rahul Das', 'admin']]) test(role, async ({ browser }) => {
  test.setTimeout(200_000); const p = await phone(browser), mail = `rte-${role}${id}@example.test`; await p.goto(links[n]); await b(p, /Open my invitation|Get started/).first().click(); await makeAccount(p, mail); await b(p, 'Accept and verify my number').click(); await b(p, 'Looks right').click(); await p.getByTestId('v6-profile').waitFor(); await p.waitForTimeout(500);
  await p.getByRole('checkbox', { name: /Gymnastics/ }).click(); await p.getByRole('radio', { name: 'Female' }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-assigned').waitFor(); await b(p, 'Set up my space').click(); await b(p, /profile is ready/).click({ timeout: 15000 }); await p.waitForTimeout(700); if (await b(p, /Looks good/).count()) await b(p, /Looks good/).click(); await b(p, 'Continue to Today').click(); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500);
  if (role === 'admin') sql(`update academy_staff set role='admin' where academy_id='${ac}' and user_id=(select id from auth.users where email='${mail}')`);
  for (const visit of [1, 2]) { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1800); console.log(`## ${role} today ${visit}`, (await words(p)).slice(0, 700)); await p.screenshot({ path: `${D}${role}-today.png`, fullPage: true }); }
  await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await p.waitForTimeout(1200); console.log(`## ${role} road`, await words(p), 'buttons:', await b(p, /Use this course/).count()); await p.screenshot({ path: `${D}${role}-road.png` });
  sql(`delete from batch_teaching_paths where false`);
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); await p.getByRole('button', { name: /open plan/i }).first().click(); await p.waitForTimeout(1000); console.log(`## ${role} plan`, (await words(p)).slice(0, 300));
});
