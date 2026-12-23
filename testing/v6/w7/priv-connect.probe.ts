// W7 lane PRIV (a): parent claims the invitation, the coach approves; nothing is visible to the parent before that.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, SHOTS, signIn, PASS, watch } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8'));
test('parent asks, coach approves', async ({ browser }) => {
  test.setTimeout(150_000); const o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true };
  const px = await (await browser.newContext(o)).newPage(), log = watch(px);
  await px.goto(S.invite.match(/https?:\S+/)[0]); await px.getByLabel('Email address').first().fill(S.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click();
  await px.waitForTimeout(1500); if (await px.getByLabel('Your parent name').count()) {
  await px.getByLabel('Your parent name').fill('Farah Test'); await px.getByLabel('Family name').fill('Test family'); await b(px, 'Create my family space').click(); await dump(px, 'priv-p1', 2000);
  await b(px, 'Add a different child').click(); await dump(px, 'priv-p2', 500);
  await px.locator('input:visible').first().waitFor(); await px.getByLabel(/child.*name|name/i).last().fill('Mira'); await b(px, 'Save child and continue').click(); await px.waitForTimeout(1500);
  } else { await px.getByLabel('Child receiving this feedback').first().click(); await px.waitForTimeout(400); await px.getByText('Mira', { exact: true }).last().click(); }
  await b(px, 'Review coach invitation').click(); await dump(px, 'priv-p3', 1200);
  await px.getByRole('checkbox', { name: 'This is the right coach and child' }).click(); await dump(px, 'priv-p4', 200);
  await b(px, /Request|Send|Ask|Connect/).last().click(); await dump(px, 'priv-p5', 2000); console.log('PE', log.join('|'));
  const c = await (await browser.newContext(o)).newPage(); await signIn(c, S.coach); await c.getByTestId('v6-today').waitFor(); await b(c, /Students$/).last().click(); await c.waitForTimeout(800); await c.getByText('Mira S').first().click(); await c.waitForTimeout(800);
  await b(c, /Connect Mira S/).click(); await dump(c, 'priv-c1', 1000); await c.getByRole('checkbox', { name: /I checked that this is/ }).click(); await b(c, 'Yes, connect them').click(); await dump(c, 'priv-c2', 1500);
  await b(px, 'Refresh family records').click(); await dump(px, 'priv-p6', 2000); await px.context().storageState({ path: SHOTS + 'priv-par.json' }); await c.context().storageState({ path: SHOTS + 'priv-coach.json' });
});
