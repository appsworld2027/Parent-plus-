// Which read decides the bell's dot on Today (QA-DEF-13307): the same fixture as bell.probe.ts, with every answer noted.
import { test } from '@playwright/test';
import { openToday, SUBJECTS } from '../w6-support';
for (const drafts of [true, false]) test(`bell reads, ${drafts ? 'something' : 'nothing'} waits`, async ({ page }) => {
  await page.addInitScript(() => { const w = window as any; w.__log = []; const keep = () => { const f = w.fetch; if (f.__seen) return; const g = async (i: any, o: any) => { const u = String(i?.url ?? i); const r = await f(i, o); if (/voice_drafts|visitor_requests|link_requests|support|inbox|cases|notices/.test(u)) w.__log.push(`${r.status} ${u.replace(/^.*?\/v1\//, '').slice(0, 90)}`); return r; }; (g as any).__seen = true; w.fetch = g; }; document.addEventListener('DOMContentLoaded', keep); });
  const items = [{ id: 'i1', student_id: null, text: 'Today the group worked well together.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }];
  await openToday(page, SUBJECTS[0], { tables: { voice_drafts: drafts ? [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: items }] : [] } });
  await page.waitForTimeout(2500); const bell = page.getByRole('button', { name: /Notifications/ });
  await page.screenshot({ path: `${process.env.W7_SHOTS ?? 'test-results/'}bell-${drafts}.png`, clip: { x: 270, y: 30, width: 120, height: 60 } }); console.log(drafts, 'today: children', await bell.locator('*').count(), await bell.getAttribute('aria-label')); console.log((await page.evaluate(() => (window as any).__log)).join('\n'));
  await page.evaluate(() => { (window as any).__log.length = 0; }); await bell.click(); await page.waitForTimeout(1500); console.log('notif:\n' + (await page.evaluate(() => (window as any).__log)).join('\n'));
  await page.getByRole('button', { name: /Today$/ }).last().click(); await page.waitForTimeout(1500); console.log('back on today: children', await bell.locator('*').count());
});
