// Lane RULE: whole-app rules on the real stack.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { b, dump, onboard, watch } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/';
test('rule a', async ({ page }) => {
  const log = watch(page), id = Date.now().toString(36), email = `rule-a${id}@example.test`;
  const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).slice(0, 250)); } await dump(page, `rule-${name}`); if (log.length) console.log('   E:', log.splice(0).join(' || ')); };
  await page.goto('/'); await b(page, /Get started/).click();
  await onboard(page, { email, name: 'Rhea Nair', subjects: ['Drawing & Art', 'Football'], gender: 'Female' }, async n => { if (['profile', 'schedule', 'week', 'snapshot', 'personalise'].includes(n)) await dump(page, `rule-ob-${n}`); });
  writeFileSync(D + 'a.txt', email); writeFileSync(D + 'a.json', JSON.stringify(await page.context().storageState()));
  await dump(page, 'rule-today');
  await step('classes', () => b(page, /Classes$/).last().click());
  await step('fri', () => b(page, /^Fri/).first().click());
  await step('fri-sel', () => page.getByRole('button', { name: /4.*Beginners/ }).first().click());
  await step('fri-unsel', () => page.getByRole('button', { name: /4.*Beginners/ }).first().click());
  await step('sat', () => b(page, /^Sat/).first().click());
  await step('add', () => b(page, /Add a class/).first().click());
});
