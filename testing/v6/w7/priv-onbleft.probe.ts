// W7 lane PRIV (c): the set-up draft of a coach who signed up in this tab, after signing out; then the same tab for another coach.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { b, onboard, SHOTS } from './real';
test('left over', async ({ page }) => {
  test.setTimeout(120_000); const email = `priv-l${Date.now().toString(36)}@example.test`, OUT: string[] = [], say = (x: string) => { OUT.push(x); console.log(x); };
  await onboard(page, { email, name: 'Bela Iyer', call: 'Bela Ma’am', gender: 'Female', week: 'Mon Wed Fri 4pm Mira one to one, Tue 5pm Juniors' });
  const keys = () => page.evaluate(() => Object.keys(sessionStorage).filter(k => /onb|pp\./.test(k)).sort().map(k => `${k} = ${decodeURIComponent(sessionStorage.getItem(k)!)}`));
  say('signed in as ' + email); await b(page, 'Menu').click(); await b(page, /Settings/).last().click(); await b(page, 'Sign out').click(); await page.waitForTimeout(2500);
  say('signed out: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 80)); for (const k of await keys()) say('  ' + k); await page.screenshot({ path: SHOTS + 'priv-c-left.png' });
  await page.reload(); await page.waitForTimeout(1500); say('after a reload: ' + (await keys()).length + ' keys');
  const next = `priv-n${Date.now().toString(36)}@example.test`; await b(page, /Get started/).click(); await page.getByLabel('Email', { exact: true }).fill(next); await page.getByLabel('Password', { exact: true }).fill('fictional-pass-9'); await page.getByLabel('Confirm password', { exact: true }).fill('fictional-pass-9'); await b(page, 'Create account').click(); await page.getByTestId('v6-profile').waitFor(); await page.waitForTimeout(800);
  say('next coach, profile form: name=' + JSON.stringify(await page.getByLabel('Name', { exact: true }).inputValue()) + ' picked=' + await page.locator('[role=checkbox][aria-checked=true]').count()); for (const k of await keys()) say('  ' + k.slice(0, 300)); await page.screenshot({ path: SHOTS + 'priv-c-next.png' });
  writeFileSync(SHOTS + '../priv-onbleft.txt', OUT.join('\n'));
});
