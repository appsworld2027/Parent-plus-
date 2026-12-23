import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, classNow, dump, signIn, sql, watch } from './real';
test('dev', async ({ page }) => {
  test.setTimeout(300_000);
  const log = watch(page), email = readFileSync('/tmp/claude-0/s/088294314898/scratchpad/pera/em', 'utf8').trim();
  const d = (x: string, w?: number) => dump(page, `dev-${x}`, w);
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 300)); } await d(name); if (log.length) console.log('   E:', [...new Set(log.splice(0))].join(' || ')); };
  await signIn(page, email); await page.getByTestId('v6-today').waitFor({ timeout: 10000 }); await d('00-in');
  for (const [i, n, c] of [[0, 'Aarav', 'Beginners'], [0, 'Mira', 'Beginners'], [1, 'Mira', 'Beginners'], [0, 'Kabir', 'Advanced']] as const) { await b(page, /Students$/).last().click(); await page.getByText(n, { exact: true }).nth(i).click(); await b(page, 'Add to a class').click(); await b(page, new RegExp('^' + c)).click(); await page.waitForTimeout(700); }
  await step('08-students', () => b(page, /Students$/).last().click());
  await step('09-course', async () => { await b(page, /Today$/).last().click(); await page.getByText('Pick a course for these classes').click(); await b(page, /Use this course/).click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(700); });
  await step('10-today7', () => b(page, /Today$/).last().click());
  await step('11-plan', () => b(page, 'Next class, open plan').click());
  await step('12-prep', () => page.getByText('Make it your own', { exact: true }).last().click());
  await step('13-prep-saved', async () => { await page.getByRole('textbox').first().fill('Draw your own kite, then colour it.'); await b(page, 'Save my plan').click(); await page.waitForTimeout(600); });
  console.log('NOW', classNow(email, 0).join());
  await b(page, /Classes$/).last().click(); await page.reload(); await page.waitForTimeout(2500);
  await step('14-today-auto', async () => {});
  await step('15-classes', () => b(page, /Classes$/).last().click());
  await step('16-class', () => b(page, /^Open Beginners/).first().click());
  await step('17-start', () => b(page, /Start class|Back to the class/).first().click());
  await step('18-att', () => b(page, 'Mark attendance').click());
  await step('19-marked', async () => { const p = b(page, 'Present'), a = b(page, 'Absent'); await p.nth(0).click(); await p.nth(1).click(); await a.nth(2).click(); });
  await step('20-done', async () => { await b(page, 'Done').click(); await page.waitForTimeout(700); });
  await step('21-end', async () => { await b(page, 'End class').click(); await page.waitForTimeout(700); });
  await step('22-feedback', () => page.getByText('Share how it went').click());
});
