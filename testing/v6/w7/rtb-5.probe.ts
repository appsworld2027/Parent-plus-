// Lane RTB: a coach with an own academy finds another by name, is let in, and goes from one to the other; nothing of one shows in the other.
import { test } from '@playwright/test';
import { b, onboard, signIn, sql } from './real';
import { academyOf, buttons, keep, makeAccount, menu, phone, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
test('finds and joins', async ({ browser }) => {
  test.setTimeout(200_000); const c = await phone(browser), o = await phone(browser), s = steps(c, 'two', 520), w = steps(o, 'twoo', 420), mail = `rtb-arjun${Date.now().toString(36)}@example.test`; keep({ arjun: mail });
  await c.goto('/'); await b(c, /Get started/).click(); await makeAccount(c, mail); await c.getByTestId('v6-profile').waitFor(); await c.getByLabel('Name', { exact: true }).fill('Arjun Nair'); await c.getByRole('checkbox', { name: 'Gymnastics', exact: true }).click(); await c.getByRole('radio', { name: 'Male', exact: true }).click(); await b(c, 'Continue').click(); await c.getByTestId('v6-academy').waitFor();
  const box = c.getByLabel(/name, code,? or link/i).first(); await s('search', () => box.fill('Meera'), 1600); console.log((await buttons(c)).slice(-250)); await s('asked', () => b(c, 'Link').first().click(), 1500);
  await b(c, 'Continue').click(); await c.getByTestId('v6-b_schedule').waitFor(); await b(c, '⌨ Text').click(); await c.getByLabel('Your schedule', { exact: true }).fill('Mon Wed Fri 6pm Tumblers'); await b(c, 'Read my schedule').click(); await c.getByTestId('v6-b_review').waitFor(); await b(c, 'Confirm my week').click(); await b(c, /profile is ready/).click({ timeout: 15000 }); await b(c, /Looks good/).click(); await b(c, 'Continue to Today').click(); await c.getByTestId('v6-today').waitFor(); await s('own-today', undefined, 1500);
  await b(c, /^Add Students/).click(); await c.getByLabel('Student names').fill('Own Child Zed'); await b(c, 'Add these students').click(); await c.waitForTimeout(1500);
  await signIn(o, v.owner); await o.getByTestId('v6-today').waitFor(); await o.waitForTimeout(1500); await b(o, /^Notifications/).first().click(); await w('notif', undefined, 1500); await w('academy', () => b(o, /ask.* to join/).click(), 1800); await w('approved', () => b(o, /Approve|Accept/).first().click(), 1800);
  await w('staff', () => b(o, /^Meera Rao/).click(), 1800); await b(o, `Change ${mail}`).click(); await o.getByRole('checkbox', { name: 'Batch Advanced' }).first().click(); await w('saved', () => b(o, 'Save role').click(), 1500);
  console.log('STAFF', sql(`select u.email,s.role,cardinality(s.batch_ids) from academy_staff s join auth.users u on u.id=s.user_id where s.academy_id='${ac}'`));
});
test('goes between', async ({ browser }) => {
  test.setTimeout(200_000); const c = await phone(browser), s = steps(c, 'sw', 640), mail = st().arjun; await signIn(c, mail); await c.getByTestId('v6-today').waitFor(); await s('own-today', undefined, 2000); await s('academy', () => menu(c, /Academy/), 1800); console.log((await buttons(c)).slice(0, 400));
  await s('opened', () => b(c, /^Open /).first().click(), 2500); await s('students', () => tab(c, 'Students')); await s('classes', () => tab(c, 'Classes')); await s('tue', () => b(c, /^Tue /).first().click()); await s('class', () => b(c, /^Open Advanced/).first().click()); await s('menu', async () => { await b(c, 'Back').first().click(); await b(c, 'Menu').first().click(); }); await s('settings', () => b(c, /Settings/).last().click());
  await s('feedback', () => tab(c, 'Feedback')); 
  await s('reload', () => c.reload(), 3000); await s('academy2', () => menu(c, /Academy/), 1800); await s('back-own', () => b(c, /^Open /).first().click(), 2500); await s('own-students', () => tab(c, 'Students')); await s('own-classes', () => tab(c, 'Classes')); await s('own-reload', () => c.reload(), 3000);
});
