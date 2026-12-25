// W7 lane PRIV (a): the real invite flow for a parent, then what reaches that parent and when.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, dump, onboard, PASS, SHOTS, sql, watch } from './real';
const STATE = '/tmp/claude-0/s/088294314898/scratchpad/shots/priv-state.json';
const save = (o: object) => { let was = {}; try { was = JSON.parse(readFileSync(STATE, 'utf8')); } catch { /* first */ } writeFileSync(STATE, JSON.stringify({ ...was, ...o })); };
const d = (p: Page, x: string, w?: number) => dump(p, `priv-${x}`, w);
export const KIDS = ['Mira S', 'Om Patil', 'Joy Fernandes', 'आरव शर्मा', 'Zoë Khan', 'Kabir'];
test('coach sets up, a parent joins through the invitation', async ({ page, browser }) => {
  test.setTimeout(240_000); const id = Date.now().toString(36), coach = `priv-a${id}@example.test`, parent = `priv-p${id}@example.test`, log = watch(page);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await onboard(page, { email: coach, name: 'Ananya Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 9pm Beginners' });
  save({ coach, parent });
  await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill(KIDS.join('\n')); await b(page, 'Add these students').click(); await d(page, 'added', 2000);
  await b(page, /Students$/).last().click(); await page.waitForTimeout(800); await page.getByText('Mira S').first().click(); await page.waitForTimeout(800);
  await b(page, /Connect Mira S/).click(); await page.getByLabel('Parent’s email', { exact: true }).fill(parent); await page.getByRole('checkbox', { name: /I checked this email/ }).click(); await b(page, 'Make the invitation').click(); await b(page, 'Copy the invitation').click(); await page.waitForTimeout(500);
  const text = await page.evaluate(() => navigator.clipboard.readText()); console.log('INVITE', text.replace(/invite=.*/, 'invite=…')); save({ invite: text }); await d(page, 'invite', 200);
  const px = await (await browser.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true })).newPage(), plog = watch(px);
  await px.goto(text.match(/https?:\S+/)![0]); await d(px, 'p-open', 1500);
  await b(px, 'Create an account').click(); await d(px, 'p-signup');
  await px.getByLabel('Email address').first().fill(parent); await px.locator('input[type=password]').nth(0).fill(PASS); await px.locator('input[type=password]').nth(1).fill(PASS);
  await px.getByRole('button', { name: /Create/ }).last().click(); await d(px, 'p-in', 2500); console.log('PE', plog.splice(0).join('|'));
  await page.context().storageState({ path: SHOTS + 'priv-coach.json' }); await px.context().storageState({ path: SHOTS + 'priv-par.json' });
  console.log('E', log.join('|')); console.log(sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${coach}'`));
});
