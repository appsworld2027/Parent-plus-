// W7 lane PERA: the independent coach's whole journey in one sitting, on the real local services.
import { test } from '@playwright/test';
import { b, classNow, dump, onboard, signIn, sql, watch } from './real';
test('independent coach, one go', async ({ page }) => {
  test.setTimeout(420_000);
  const log = watch(page), email = `pera1${Date.now().toString(36)}@example.test`; console.log('EMAIL', email);
  const d = (x: string, w?: number) => dump(page, `pera1-${x}`, w);
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 300)); } await d(name); if (log.length) console.log('   E:', [...new Set(log.splice(0))].join(' || ')); };
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', subjects: ['Drawing & Art'], week: 'Mon Wed Fri 9pm Beginners, Tue Thu 9pm Advanced' }, async n => {
    await d(`0-${n}`, 300);
    if (n === 'personalise') { const r = page.getByRole('radio'); console.log('RADIOS', (await r.evaluateAll(x => x.map(e => `${e.getAttribute('aria-label') || e.textContent}:${e.getAttribute('aria-checked')}`))).join(' | ')); }
  });
  await d('1-today');
  await step('2-names', async () => { await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira\nMira\nKabir'); await b(page, 'Add these students').click(); await page.waitForTimeout(1200); });
  await step('3-today5', () => b(page, /Today$/).last().click());
  await step('4-roadmap', () => page.getByText('Pick a course for these classes').click());
  await step('5-course', async () => { await b(page, /Use this course/).click(); await page.waitForTimeout(800); });
});
