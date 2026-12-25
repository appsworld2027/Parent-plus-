// V6-R-02: the bell carries a red dot when something waits. Stage 10 on the fixture: two updates wait for approval.
import { test } from '@playwright/test';
import { at, openToday, SUBJECTS } from '../w6-support';
test('bell', async ({ page }) => {
  const drafts = [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: null, text: 'Today the group worked well together.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }, { id: 'i2', student_id: 'k1', text: 'Showed real focus today.', status: 'pending', scope: 'student', name_unclear: false, flag_category: null }] }];
  await openToday(page, SUBJECTS[0], { tables: { voice_drafts: drafts, voice_draft_items: drafts[0].voice_draft_items } });
  for (const [n, ms] of [['1s', 1000], ['6s', 5000]] as const) { await page.waitForTimeout(ms); const bell = page.getByRole('button', { name: /Notifications/ }); console.log(n, await bell.getAttribute('aria-label'), (await bell.innerHTML()).length); await page.screenshot({ path: `testing/results/2026-12-23/Q280-v6-w7-whole-journey/evidence/Q280-LOOK-01--bell-${n}.png` }); }
  await page.getByRole('button', { name: /Notifications/ }).click(); await page.waitForTimeout(1000); console.log((await page.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 400));
  await page.screenshot({ path: 'testing/results/2026-12-23/Q280-v6-w7-whole-journey/evidence/Q280-LOOK-01--notif.png' });
});
