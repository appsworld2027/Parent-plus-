// An academy where coaches teach (QA-DEF-14013 to 14016). Fictional data.
import { expect, test } from '@playwright/test';
import { at, BATCHES, button, calls, openToday, SESSIONS, SUBJECTS } from './w6-support';

const who = SUBJECTS[0], NOTE = { id: 'n1', batch_id: 'b1', note: 'Today the group worked well together.', revision: 1, audience: 'batch', student_ids: ['k0', 'k1'], coach_name: 'Fictional Asha' };
const STAFF = [{ user_id: 'coach-asha', role: 'coach', batch_ids: BATCHES.map(b => b.id), granted_at: at('2026-12-01', '09:00') }];
const coach = { role: 'coach' as const, rpcs: { staff_role: 'coach', staff_batch_list: BATCHES } };

test('a coach’s message waits on the owner’s Today, and goes out from there', async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE], queue_parent_feedback: [{}, {}] } });
  await expect(page.getByText('Ready for your approval', { exact: true })).toBeVisible(); await expect(page.getByText(NOTE.note, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
  await button(page, 'Approve and send all').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'queue_parent_feedback').map(c => [c[1].target_observation, c[1].selected_students])).toEqual([['n1', ['k0', 'k1']]]);
});
test('"Review one by one" opens that message', async ({ page }) => { await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE] } }); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review').getByText(NOTE.note, { exact: true })).toBeVisible(); });
test('while and after a coach teaches, the owner is neither asked to mark the class nor praised for it', async ({ page }) => {
  await openToday(page, who, { now: at('2026-12-21', '16:20'), tables: { academy_staff: STAFF } }); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(page.getByText('Class in progress', { exact: true })).toHaveCount(0); await expect(page.getByText('End class', { exact: true })).toHaveCount(0);
  await page.clock.setFixedTime(new Date(at('2026-12-21', '19:10'))); await page.reload(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(page.getByText(/That’s|That's/)).toHaveCount(0);
});
for (const [joined, says, not] of [['2026-12-01', 'Prepare your next class', 'Meet your students'], ['2026-12-24', 'Meet your students', 'Prepare your next class']]) test(`a coach who joined on ${joined}, the owner has chosen no course: "${says}"`, async ({ page }) => {
  await openToday(page, who, { ...coach, now: at('2026-12-24', '10:00'), tables: { batches: [], batch_teaching_paths: [], academy_staff: [{ user_id: '00000000-0000-0000-0000-000000000001', role: 'coach', batch_ids: ['b1'], granted_at: at(joined, '09:00') }] } }); await expect(page.getByText(says, { exact: true })).toBeVisible(); await expect(page.getByText(not, { exact: true })).toHaveCount(0);
});
test('the owner cancelled a class: its coach reads it under the bell, once with the dot, and the hint offers only what a coach may do', async ({ page }) => {
  const off = { ...SESSIONS[3], status: 'cancelled', notice_state: 'sent' };
  await openToday(page, who, { ...coach, tables: { batches: [], class_sessions: SESSIONS.map(s => (s.id === off.id ? off : s)) } });
  await button(page, 'Notifications').click(); const line = page.getByText(/^Beginners on .*23 Dec.* at 4 PM is cancelled$/); await expect(line).toBeVisible(); await expect(page.getByText('All caught up')).toHaveCount(0); await expect(page.getByTestId('v6-bell-dot')).toHaveCount(0);
  await line.click(); await expect(page.getByText('Tap a class to give feedback or message families.', { exact: true })).toBeVisible(); await expect(page.getByText(/cancel or reschedule/)).toHaveCount(0);
});
