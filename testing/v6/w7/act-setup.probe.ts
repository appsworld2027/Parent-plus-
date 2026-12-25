// Lane ACT: prepares the coach the crawler uses (classes, students, course, published page, enquiry) and keeps the signed-in state.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { DIR, remember } from './act';
import { b, dump, onboard, sql, watch } from './real';
test('setup', async ({ page }) => {
  const log = watch(page), email = `act-${process.env.ACT ?? 'main'}@example.test`;
  const step = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', n, String(e).slice(0, 300)); } await dump(page, `act-setup-${n}`); if (log.length) console.log('   E:', log.splice(0).join(' || ')); };
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week: 'Mon Wed Fri 4pm Beginners, Tue Thu 5pm Advanced' });
  await step('today1', async () => {});
  await step('added', async () => { await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira S\nKabir\nDiya'); await b(page, 'Add these students').click(); await page.getByTestId('v6-students').waitFor(); });
  await step('course', async () => { await b(page, /Today$/).last().click(); await page.getByText('Growth').first().waitFor(); await dump(page, 'act-setup-today2'); });
  await remember(page, process.env.ACT ?? 'main');
  writeFileSync(`${DIR}email.txt`, email);
  console.log(sql(`select a.id,a.name from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`).join('|'));
});
