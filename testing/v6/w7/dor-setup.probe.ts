// Lane DOR (round 2): an owner with a class and three children, an invited coach given that class, and a parent connected to Mira. State is kept for the other dor-* probes.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, dump, onboard, PASS, SHOTS, signIn, sql, watch } from './real';
const F = SHOTS + 'dor-state.json', o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
const load = () => JSON.parse(readFileSync(F, 'utf8')), save = (x: object) => { let was = {}; try { was = load(); } catch { /* first */ } writeFileSync(F, JSON.stringify({ ...was, ...x }, null, 1)); };
test('1 owner', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); const id = Date.now().toString(36), owner = `dor-own${id}@example.test`, parent = `dor-par${id}@example.test`, log = watch(page);
  await onboard(page, { email: owner, name: 'Meera Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 8pm Beginners, Tue Thu 9pm Advanced' });
  await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira S\nKabir'); await b(page, 'Add these students').click(); await page.waitForTimeout(1500);
  sql(`insert into enrolments(academy_id,student_id,batch_id) select a.id,s.id,b.id from academies a join auth.users u on u.id=a.owner_id join students s on s.academy_id=a.id join batches b on b.academy_id=a.id and b.name='Beginners' where u.email='${owner}' on conflict do nothing`);
  await page.reload(); await page.getByTestId('v6-today').waitFor(); await b(page, /Students$/).last().click(); await page.getByText('Mira S').first().click();
  await b(page, /Connect Mira S/).click(); await page.getByLabel('Parent’s email', { exact: true }).fill(parent); await page.getByRole('checkbox', { name: /I checked this email/ }).click(); await b(page, 'Make the invitation').click(); await b(page, 'Copy the invitation').click(); await page.waitForTimeout(500);
  save({ id, owner, parent, parentInvite: (await page.evaluate(() => navigator.clipboard.readText())).match(/https?:\S+/)![0] });
  await page.reload(); await page.getByTestId('v6-today').waitFor(); await b(page, 'Menu').click(); await b(page, /Academy/).click(); await b(page, /Meera Rao/).click(); await b(page, 'Create invite link').first().waitFor();
  await page.getByLabel('Coach name').fill('Neha Iyer'); await page.getByRole('checkbox', { name: 'Class Beginners' }).click(); await b(page, 'Create invite link').first().click(); const f = page.getByLabel('Invite link', { exact: true }).first(); await f.waitFor(); save({ link: await f.inputValue() }); await b(page, 'Hide link').first().click();
  await page.getByRole('checkbox', { name: 'Batch Beginners' }).click(); await b(page, 'Create invite link').last().click(); await page.waitForTimeout(1200);
  save({ asst: (await page.locator('input').evaluateAll(xs => xs.map(x => (x as HTMLInputElement).value))).find(v => v.includes('assistant_invite')) }); console.log(JSON.stringify(load()).slice(0, 500), log.join('|').slice(0, 300));
});
test('2 coach joins', async ({ browser }) => {
  const st = load(), c = await (await browser.newContext(o)).newPage(), log = watch(c), coach = `dor-neha${st.id}@example.test`; await c.goto(st.link);
  const m = c.getByLabel('Confirm password', { exact: true }); await c.waitForTimeout(1500); if (!await m.count()) await b(c, /^(Sign up|Create account|Create an account|New here.*)$/).first().click();
  await c.getByLabel('Email', { exact: true }).fill(coach); await c.getByLabel('Password', { exact: true }).fill(PASS); if (process.env.AGAIN) { if (await m.count()) await b(c, 'Sign in').first().click(); await c.getByLabel('Password', { exact: true }).fill(PASS); await b(c, 'Sign in').first().click(); await c.waitForTimeout(2500); } else { await m.fill(PASS); await b(c, 'Create account').click(); await c.getByTestId('v6-invite').waitFor();
  await b(c, 'Accept and verify my number').click(); await b(c, 'Looks right').click(); } await c.waitForTimeout(1200); await dump(c, 'dor-prefill', 100);
  console.log('PREFILL name =', await c.getByLabel('Name', { exact: true }).inputValue());
  if (!await c.getByLabel('Name', { exact: true }).inputValue()) { await c.reload(); await c.waitForTimeout(2500); await dump(c, 'dor-prefill-resumed', 100); console.log('AFTER RELOAD name =', await c.getByLabel('Name', { exact: true }).inputValue()); if (!await c.getByLabel('Name', { exact: true }).inputValue()) await c.getByLabel('Name', { exact: true }).fill('Neha Iyer'); }
  await c.getByRole('checkbox', { name: /Drawing/ }).click(); await c.getByRole('radio', { name: 'Female' }).click(); await b(c, 'Continue').click(); await b(c, 'Set up my space').click(); await b(c, /profile is ready/).click({ timeout: 15000 }); await c.waitForTimeout(900);
  for (const x of [/Looks good/, /Continue to Today|Skip to Today/]) if (await b(c, x).count()) { await b(c, x).first().click(); await c.waitForTimeout(700); }
  await c.getByTestId('v6-today').waitFor(); await dump(c, 'dor-coach-today', 1500); save({ coach }); console.log(log.join('|').slice(0, 300));
});
test('3 parent', async ({ browser }) => {
  const st = load(), px = await (await browser.newContext(o)).newPage(); await px.goto(st.parentInvite); await b(px, 'Create an account').click();
  await px.getByLabel('Email address').first().fill(st.parent); await px.locator('input[type=password]').nth(0).fill(PASS); await px.locator('input[type=password]').nth(1).fill(PASS); await px.getByRole('button', { name: /Create/ }).last().click();
  await px.getByLabel('Your parent name').fill('Farah Test'); await px.getByLabel('Family name').fill('Test family'); await b(px, 'Create my family space').click(); await b(px, 'Add a different child').click();
  await px.getByLabel(/child.*name|name/i).last().fill('Mira'); await b(px, 'Save child and continue').click(); await b(px, 'Review coach invitation').click({ timeout: 8000 });
  await px.getByRole('checkbox', { name: 'This is the right coach and child' }).click(); await b(px, /Request|Send|Ask|Connect/).last().click(); await px.waitForTimeout(1500);
  const c = await (await browser.newContext(o)).newPage(); await signIn(c, st.owner); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(1500); await b(c, /^Notifications/).first().click(); await dump(c, 'dor-own-asked', 1200);
  await b(c, /asks to connect to Mira/).click(); await b(c, /Connect Mira S/).click(); await c.getByRole('checkbox', { name: /I checked that this is/ }).click(); await b(c, 'Yes, connect them').click(); await dump(c, 'dor-connected', 1500);
});
