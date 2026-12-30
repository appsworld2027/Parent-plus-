// What Today, Menu and the bell say to an owner, a coach, a returning coach and a home tutor (QA-DEF-14013 to 14016, 14420, 14424). Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { at, BATCHES, button, calls, openToday, SESSIONS, SUBJECTS } from './w6-support';

const who = SUBJECTS[0], NOTE = { id: 'n1', batch_id: 'b1', note: 'Today the group worked well together.', revision: 1, audience: 'batch', student_ids: ['k0', 'k1'], coach_name: 'Fictional Asha' };
const STAFF = [{ user_id: 'coach-asha', role: 'coach', batch_ids: BATCHES.map(b => b.id), granted_at: at('2026-12-01', '09:00') }];
const coach = { role: 'coach' as const, rpcs: { staff_role: 'coach', staff_batch_list: BATCHES } };

test('a coach’s message waits on the owner’s Today, and goes out from there', async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE], queue_parent_feedback: [{}, {}] } });
  await expect(page.getByText('Ready for your approval', { exact: true })).toBeVisible(); await expect(page.getByText(NOTE.note, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
  await button(page, 'Approve and send all').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'queue_parent_feedback').map(c => [c[1].target_observation, c[1].selected_students])).toEqual([['n1', ['k0', 'k1']]]);
});
// How the children's names are written is read before one tap may send. Not known, for whatever reason, opens Review, which says so (QA-DEF-13780, P125, 25 Dec).
for (const [what, answer, sends] of [['is slow', 'never', false], ['fails', { fail: 500, code: '57014', message: 'Fictional failure' }, false], ['is not on this server', { fail: 404, code: 'PGRST202', message: 'Could not find the function' }, false], ['is there', { scripts: ['devanagari'], said: [['k0', 'आरव'], ['k1', 'मीरा'], ['k2', 'मीरा'], ['k3', 'कबीर'], ['k4', 'दिया'], ['k5', 'रोहन']].map(([student, written]) => ({ student, script: 'devanagari', written })) }, true]] as [string, unknown, boolean][]) test(`"Approve and send all" while the list of spellings ${what}: ${sends ? 'sent' : 'Review opens and nothing is sent'}`, async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [{ ...NOTE, note: 'आज सबने अच्छा गाया' }], queue_parent_feedback: [{}, {}], v6_child_spellings: answer } });
  await expect(button(page, 'Approve and send all')).toBeVisible(); await page.waitForTimeout(1500); await button(page, 'Approve and send all').click();
  await expect(page.getByTestId(sends ? 'v6-sent' : 'v6-review')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'queue_parent_feedback')).toHaveLength(sends ? 1 : 0);
  if (!sends) { await expect(page.getByText('We could not check the children’s names in your language just now. Please read once more.', { exact: true })).toBeVisible(); await expect(page.getByText(/No child is named/)).toHaveCount(0); await expect(page.getByText(/^Group message\./)).toBeVisible(); }
});
for (const [what, answer] of [['is slow', 'never'], ['fails', { fail: 500, code: '57014', message: 'Fictional failure' }], ['is not on this server', { fail: 404, code: 'PGRST202', message: 'Could not find the function' }]] as [string, unknown][]) test(`"Approve and send all" while the list of spellings ${what}, names and message in the same letters: nothing to say, so it is sent (P284)`, async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE], queue_parent_feedback: [{}, {}], v6_child_spellings: answer } }); await button(page, 'Approve and send all').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await calls(page)).filter(c => c[0] === 'queue_parent_feedback')).toHaveLength(1);
});
test('a tap before the spellings are there waits a moment for them and then sends', async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE], queue_parent_feedback: [{}, {}], v6_child_spellings: 'never' } }); await expect(button(page, 'Approve and send all')).toBeVisible(); await page.waitForTimeout(1200);
  await button(page, 'Approve and send all').click(); await page.waitForTimeout(300); await expect(page.getByTestId('v6-today')).toBeVisible(); await page.evaluate(() => { (window as any).__late({ scripts: [], said: [] }); }); await expect(page.getByTestId('v6-sent')).toBeVisible();
});
test('"Review one by one" while "Approve and send all" still reads the names: the review stays open and nothing is sent (P267 on #889)', async ({ page }) => {
  await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE], queue_parent_feedback: [{}, {}], v6_child_spellings: 'never' } }); await expect(button(page, 'Approve and send all')).toBeVisible(); await page.waitForTimeout(1200);
  await button(page, 'Approve and send all').click(); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review')).toBeVisible();
  await page.evaluate(() => { (window as any).__late({ scripts: [], said: [] }); }); await page.waitForTimeout(1500); expect((await calls(page)).filter(c => c[0] === 'queue_parent_feedback')).toHaveLength(0); await expect(page.getByTestId('v6-review')).toBeVisible(); await expect(page.getByTestId('v6-sent')).toHaveCount(0);
});
test('"Review one by one" opens that message', async ({ page }) => { await openToday(page, who, { rpcs: { v6_waiting_for_owner: [NOTE] } }); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review').getByText(NOTE.note, { exact: true })).toBeVisible(); });
test('while and after a coach teaches, the owner is neither asked to mark the class nor praised for it', async ({ page }) => {
  await openToday(page, who, { now: at('2026-12-21', '16:20'), tables: { academy_staff: STAFF } }); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(page.getByText(/Class in progress/)).toHaveCount(0); await expect(page.getByText('End class', { exact: true })).toHaveCount(0);
  await page.clock.setFixedTime(new Date(at('2026-12-21', '19:10'))); await page.reload(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(page.getByText(/That’s|That's/)).toHaveCount(0);
});
// P413, B1 on #967: a staff list that cannot be read is not "nobody else teaches here". The class of 4 PM may be another coach's.
const setStaff = (page: Page, to: unknown) => page.evaluate(x => { (window as any).__data.tables.academy_staff = x; }, to);
test('it is not known who else teaches: Home offers no running class and no Quick note into it, but "Try again", which brings it', async ({ page }) => {
  await openToday(page, who, { now: at('2026-12-21', '16:20'), tables: { academy_staff: { fail: 500 } } }); const again = page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true });
  await expect(again).toBeVisible(); await expect(page.getByText(/Class in progress/)).toHaveCount(0); await expect(button(page, /Quick note/)).toHaveCount(0); await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await setStaff(page, []); await again.click(); await expect(page.getByText(/Class in progress/)).toBeVisible(); await expect(again).toHaveCount(0); await button(page, /Quick note/).click(); await expect(page.getByTestId('v6-check').getByText(/^Beginners, .*21 Dec/)).toBeVisible();
});
test('the staff list was read and then fails: the last one counts, so another coach’s class is not offered', async ({ page }) => {
  await openToday(page, who, { now: at('2026-12-21', '16:20'), tables: { academy_staff: STAFF } }); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await setStaff(page, { fail: 500 }); const bar = page.getByTestId('v6-bottombar');
  await bar.getByRole('button', { name: 'Classes', exact: true }).click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await bar.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByTestId('v6-today')).toBeVisible(); await page.waitForTimeout(1500); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(page.getByText(/Class in progress/)).toHaveCount(0); await expect(page.getByTestId('v6-error')).toHaveCount(0);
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
const AWAY = { coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] };
for (const [what, tables] of [['children and no class', { batches: [], class_sessions: [], enrolments: [], batch_teaching_paths: [] }], ['a class without a date to come', { class_sessions: SESSIONS.slice(0, 1).map(s => ({ ...s, starts_at: at('2026-11-02', '16:00'), ends_at: at('2026-11-02', '17:00') })) }]] as [string, Record<string, unknown[]>][]) test(`welcome back after a long time, ${what}: no next class and no plan is promised, also after "Remind me later" (QA-DEF-14420)`, async ({ page }) => {
  await openToday(page, who, { tables: { ...AWAY, ...tables } }); await expect(page.getByText('Not yet. Remind me later', { exact: true })).toBeVisible(); const card = page.getByText('Tell us when you teach.', { exact: true }), promise = page.getByText('Pick up with your next class', { exact: true });
  await expect(card).toBeVisible(); await expect(promise).toHaveCount(0); await expect(page.getByText('My schedule changed', { exact: true })).toHaveCount(0); await page.getByText('Not yet. Remind me later', { exact: true }).click(); await expect(page.getByTestId('v6-notif')).toBeVisible(); await expect(promise).toHaveCount(0); await card.last().click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
test('welcome back with a class to come: as V6 has it', async ({ page }) => { await openToday(page, who, { tables: AWAY }); await expect(page.getByText('Pick up with your next class', { exact: true })).toBeVisible(); await expect(page.getByText('My schedule changed', { exact: true })).toBeVisible(); });
test('a week "at my home" from setup: Menu says Home tutor (QA-DEF-14424)', async ({ page }) => { await openToday(page, who, { tables: { class_sessions: SESSIONS.map(s => ({ ...s, room: 'My home' })) }, rpcs: { v6_academy_members: [{ name: 'Ananya', role: 'owner', subject: 'drawing' }] } }); await button(page, 'Menu').click(); await expect(page.getByText(/Home tutor/).first()).toBeVisible(); });
for (const [notice, what] of [['sent', 'told parents'], ['not_sent', 'has not told parents yet']]) test(`the owner moved a class and ${what}: its coach reads the new time under the bell, once with the dot`, async ({ page }) => {
  await openToday(page, who, { ...coach, tables: { batches: [], class_sessions: SESSIONS.map(s => (s.id === SESSIONS[3].id ? { ...s, starts_at: at('2026-12-24', '17:30'), ends_at: at('2026-12-24', '18:30'), notice_state: notice } : s)) } }); await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
  await button(page, 'Notifications').click(); const line = page.getByText(/^Beginners is now on .*24 Dec.* at 5:30 PM$/); await expect(line).toBeVisible(); await expect(page.getByTestId('v6-bell-dot')).toHaveCount(0); await line.click(); await expect(page.getByTestId('v6-classes')).toBeVisible();
});
