// V6 off (EXPO_PUBLIC_COACH_V6=off, port 18091): the earlier app must open and work, with nothing of V6 in it.
import { expect, test } from '@playwright/test';
import { backend } from '../../../e2e/support/backend';
const E = 'testing/results/2026-12-23/Q280-v6-w7-whole-journey/evidence/';
for (const flow of ['existing coach', 'new coach'] as const) test(`kill switch, ${flow}`, async ({ page }) => {
  const errs: string[] = []; page.on('pageerror', e => errs.push(e.message));
  await backend(page, flow === 'existing coach' ? { academy: true, readyClass: true } : { academy: false });
  const say = async (n: string) => { await page.waitForTimeout(800); console.log(`## ${flow} ${n}: v6=${await page.locator('[data-testid^=v6-]').count()} |`, (await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 330)); await page.screenshot({ path: `${E}Q280-KILL-0${flow === 'new coach' ? 2 : 1}--${n}.png` }); };
  await page.goto('http://127.0.0.1:18091/'); await say('start');
  await page.getByRole('textbox', { name: /Email/ }).first().fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(2500); await say('signed-in');
  if (flow === 'existing coach') for (const t of [/Schedule|Classes/, /Students/, /Post|Feedback/, /Fees/, /^Today|Home/]) { const x = page.getByRole('button', { name: t }).or(page.getByRole('tab', { name: t })).last(); if (await x.count()) { await x.click(); await say(String(t).replace(/\W+/g, '-')); } else console.log('no tab', t); }
  expect(errs).toEqual([]); expect(await page.locator('[data-testid^=v6-]').count()).toBe(0);
});
