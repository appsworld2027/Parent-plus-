// Lane RTB: found off and on again with another area; the search from inside setup by a second new coach; the owner lets Arjun in.
import { test } from '@playwright/test';
import { b, onboard, signIn, sql } from './real';
import { academyOf, buttons, keep, makeAccount, menu, phone, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
test('off, on, ask, let in', async ({ browser }) => {
  test.setTimeout(200_000); const c = await phone(browser), o = await phone(browser), s = steps(c, 'ask', 520), w = steps(o, 'aso', 420), mail = `rtb-arjun${Date.now().toString(36)}@example.test`; void onboard;
  await c.goto('/'); await b(c, /Get started/).click(); await makeAccount(c, mail); await c.getByTestId('v6-profile').waitFor(); await c.getByLabel('Name', { exact: true }).fill('Arjun Nair'); await c.getByRole('checkbox', { name: 'Gymnastics', exact: true }).click(); await c.getByRole('radio', { name: 'Male', exact: true }).click(); await b(c, 'Continue').click(); await c.getByTestId('v6-academy').waitFor();
  const box = c.getByLabel(/name, code,? or link/i).first(); await s('twin', () => box.fill('meera'), 1600); await s('twin-asked', () => b(c, 'Link').last().click(), 1500);
  await signIn(o, v.owner); await o.getByTestId('v6-today').waitFor(); await menu(o, /Settings/); await o.waitForTimeout(800); await w('sheet-on', () => b(o, /find my academy/i).click()); await w('off', () => b(o, /Stop|not be found/i).last().click(), 1200); console.log('DISC', sql(`select discoverable,area from academies where id='${ac}'`));
  await b(c, /^Dismiss/).click().catch(() => {}); await box.fill(''); await s('off-search', () => box.fill('Meera’s'), 1600);
  await b(o, /find my academy/i).click(); await o.getByLabel(/area/i).last().fill('Koramangala'); await b(o, 'Let coaches find it').click(); await o.waitForTimeout(1200); console.log('DISC', sql(`select discoverable,area from academies where id='${ac}'`));
  await box.fill(''); await s('on-search', () => box.fill('Meera'), 1600); console.log(await buttons(c)); await s('asked', () => b(c, 'Link').nth(sql(`select 1 from academies where discoverable and name like 'Meera%' and id<>'${ac}'`).length ? 1 : 0).click(), 1200); console.log('REQ', sql(`select r.status from academy_link_requests r where r.academy_id='${ac}'`));
  if (!sql(`select 1 from academy_link_requests r where r.academy_id='${ac}'`).length) { await s('asked2', () => b(c, 'Link').first().click(), 1200); console.log('REQ', sql(`select r.status from academy_link_requests r where r.academy_id='${ac}'`)); }
  await b(c, 'Continue').click(); await c.getByTestId('v6-b_schedule').waitFor(); await b(c, '⌨ Text').click(); await c.getByLabel('Your schedule', { exact: true }).fill('Mon Wed Fri 6pm Tumblers'); await b(c, 'Read my schedule').click(); await c.getByTestId('v6-b_review').waitFor(); await b(c, 'Confirm my week').click(); await b(c, /profile is ready/).click({ timeout: 15000 }); await b(c, /Looks good/).click(); await b(c, 'Continue to Today').click(); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(1200);
  await b(c, /^Add Students/).click(); await c.getByLabel('Student names').fill('Own Child Zed'); await b(c, 'Add these students').click(); await c.waitForTimeout(1500); keep({ arjun: mail });
  await o.goto('/'); await o.getByTestId('v6-today').waitFor(); await o.waitForTimeout(1500); await b(o, /^Notifications/).first().click(); await w('notif', undefined, 1500); await w('academy', () => b(o, /to join/).click(), 1800); await w('approved', () => b(o, /Approve|Accept|Yes/).first().click(), 1800);
  await w('staff', () => b(o, /^Meera Rao/).click(), 1800); await b(o, `Change ${mail}`).click(); await o.getByRole('checkbox', { name: 'Batch Advanced' }).first().click(); await w('saved', () => b(o, 'Save role').click(), 1500);
  console.log('STAFF', sql(`select u.email,s.role,cardinality(s.batch_ids) from academy_staff s join auth.users u on u.id=s.user_id where s.academy_id='${ac}'`)); void tab;
});
