import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, classNow, dump, signIn, sql, watch } from './real';
test('dev', async ({ page }) => {
  test.setTimeout(300_000);
  const log = watch(page), email = readFileSync('/tmp/claude-0/s/088294314898/scratchpad/pera/em', 'utf8').trim();
  const d = (x: string, w?: number) => dump(page, `dev-${x}`, w);
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 300)); } await d(name); if (log.length) console.log('   E:', [...new Set(log.splice(0))].join(' || ')); };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await d('00-in');
  await step('27-settings', async () => { await b(page, 'Menu').click(); await b(page, /Settings/).click(); });
  await step('28-out', async () => { await b(page, 'Sign out').click(); await page.getByTestId('v6-welcome').waitFor({ timeout: 8000 }); });
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await d('29-back', 1500);
  await step('30-classes', () => b(page, /Classes$/).last().click());
  await step('31-class', () => b(page, /^Open Beginners/).first().click());
  await step('32-prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  console.log('OWN PLAN KEPT', await page.getByRole('textbox').first().inputValue().catch(() => 'no field'));
  await step('33-students', () => b(page, /Students$/).last().click());
  await step('34-roadmap', async () => { await b(page, /Today$/).last().click(); await page.getByRole('button', { name: /(Open|Explore) →/ }).last().click(); });
});
