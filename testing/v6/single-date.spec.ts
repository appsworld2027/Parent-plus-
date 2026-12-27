// A coach whose only class is one single date has a schedule, but no weekly rhythm: no growth page says "no schedule" (QA-DEF-13620).
import { expect, test } from '@playwright/test';
import { at, button, fits, openToday, SUBJECTS } from './w6-support';

test('one single date: At a glance, Observations and Opportunities say what is missing', async ({ page }, info) => {
  await openToday(page, SUBJECTS[0], { tables: { class_sessions: [{ id: 'only', batch_id: 'b1', starts_at: at('2026-12-26', '10:00'), ends_at: at('2026-12-26', '11:00'), status: 'scheduled', attendance_revision: 0 }] } });
  await button(page, /^Growth/).click(); await expect(page.getByTestId('v6-growth')).toContainText('1');
  for (const [door, id] of [[/at a glance/i, 'glance'], [/schedule observations/i, 'observe'], [/expansion opportunities/i, 'opps']] as const) {
    await button(page, door).click(); const screen = page.getByTestId(`v6-${id}`); await expect(screen).toContainText('No weekly rhythm yet'); await expect(screen).toContainText('Only single dates are planned.'); await expect(screen).not.toContainText(/No schedule yet|Add my schedule/);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 812 }); await fits(page, id); } await page.screenshot({ path: info.outputPath(`${id}.png`) }); await button(page, 'Back').click(); await expect(page.getByTestId('v6-growth')).toBeVisible();
  }
});
