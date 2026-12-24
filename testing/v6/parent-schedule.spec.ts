// The parent's inbox is there from the day the coach is connected: the child's classes do not wait for a first update (QA-DEF-13742, review P267).
import { expect, test } from '@playwright/test';
import { parentHome } from './parentHome';

test('connected, no update yet: Schedule shows tomorrow’s class', async ({ page }, info) => {
  await page.addInitScript(() => {
    const later = window.setTimeout.bind(window); later(() => { const w = window as any, inner = w.fetch.bind(window), start = Date.now() + 86_400_000, day = (at: number) => new Date(at + 19_800_000).toISOString().slice(0, 10); // India's day
      w.fetch = async (i: any, o: any) => { if (!String(i?.url ?? i).endsWith('/rpc/get_parent_attendance_sessions')) return inner(i, o); const p = JSON.parse(String(o?.body));
        return new Response(JSON.stringify(p.target_child === 'k1' && p.target_day === day(start) ? [{ session_id: '00000000-0000-4000-8000-000000000001', academy_id: '00000000-0000-4000-8000-000000000002', academy_name: 'Fictional Arts', batch_name: 'Clay', starts_at: new Date(start).toISOString(), ends_at: new Date(start + 3_600_000).toISOString(), session_status: 'scheduled', attendance_status: null }] : []), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; }, 0);
  });
  await page.setViewportSize({ width: 390, height: 812 }); await parentHome(page, { linked: true }); await expect(page.getByText('Your coach is connected', { exact: true })).toBeVisible();
  const tab = page.getByRole('tab', { name: 'Schedule', exact: true }); await tab.click(); await expect(tab).toHaveAttribute('aria-selected', 'true'); await expect(page.getByText('Clay', { exact: true })).toBeVisible(); await expect(page.getByText(/Fictional Arts$/).last()).toBeVisible(); await tab.scrollIntoViewIfNeeded(); await page.screenshot({ path: info.outputPath('schedule.png') });
});
test('no coach yet: no inbox', async ({ page }) => { await parentHome(page); await expect(page.getByText('A place for their little breakthroughs', { exact: true })).toBeVisible(); await expect(page.getByRole('tab', { name: 'Schedule', exact: true })).toHaveCount(0); });
