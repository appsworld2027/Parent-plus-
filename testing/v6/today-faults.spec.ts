// Faults found by testing Today (P280 on 65be3257, sent by P125). Fictional data.
import { expect, test } from '@playwright/test';
import { at, BATCHES, button, calls, KIDS, openToday, SESSIONS, SUBJECTS } from './w6-support';

const item = (id: string) => ({ id, student_id: 'k1', name_unclear: false, text: 'Showed real focus today.', status: 'pending', scope: 'student', flag_category: null });
const DRAFTS = [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [item('i1'), item('i2')] }];
const who = SUBJECTS[0];

test('the bell has its red dot on Today when updates wait, without opening Notifications', async ({ page }) => {
  await openToday(page, who, { tables: { voice_drafts: DRAFTS } });
  await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
  await page.waitForTimeout(6000);
  await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
});

test('one other read failing does not leave the bell dark over updates that are already on the screen', async ({ page }) => {
  await openToday(page, who, { tables: { voice_drafts: DRAFTS, visitor_requests: { fail: 500 } } });
  await expect(page.getByTestId('v6-bell-dot')).toBeVisible();
});

test('an invited coach sees the classes they were given, though they may not read the academy’s batch table', async ({ page }) => {
  await openToday(page, who, { role: 'coach', tables: { batches: [] }, rpcs: { staff_role: 'coach', staff_batch_list: BATCHES } });
  await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await expect(page.getByText('Tell us when you teach.', { exact: true })).toHaveCount(0);
});

const marks = (session: string) => [['k0', 'present'], ['k1', 'late'], ['k2', 'absent']].map(([student_id, status]) => ({ session_id: session, student_id, status }));
test('an absent child is not counted as present', async ({ page }) => {
  const kids = KIDS[who.id].slice(0, 3).map((name, i) => ({ id: `k${i}`, name, archived_at: null }));
  await openToday(page, who, { now: at('2026-12-21', '16:20'), tables: { students: kids, enrolments: kids.map((k, i) => ({ id: `e${i}`, batch_id: 'b1', student_id: k.id, ends_on: null })), attendance: marks('s0210') } });
  await expect(page.getByText('2 of 3 marked present', { exact: true })).toBeVisible();
});

const RUNNING = at('2026-12-21', '16:20');
for (const role of [undefined, 'coach'] as const) test(`QA-DEF-14009: a running class without children says so, and offers no marks, ${role ?? 'owner'}`, async ({ page }) => {
  await openToday(page, who, { now: RUNNING, role, tables: { enrolments: [] }, rpcs: role ? { staff_role: role, staff_batch_list: BATCHES } : {} }); const today = page.getByTestId('v6-today');
  await expect(today.getByText('● Class in progress', { exact: true })).toBeVisible(); await expect(today.getByText('No students yet', { exact: true })).toBeVisible(); await expect(today.getByText(/marked present/)).toHaveCount(0); await expect(button(page, /Mark attendance/)).toHaveCount(0);
  const add = button(page, 'Add Students'); if (role) { await expect(add).toHaveCount(0); return; } await add.first().click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible();
});
test('QA-DEF-14009: a running class where everyone is paused says that', async ({ page }) => {
  await openToday(page, who, { now: RUNNING, tables: { enrolment_pauses: KIDS[who.id].map((_, i) => ({ id: `p${i}`, enrolment_id: `e${i}`, paused_from: '2026-12-01', paused_until: null, cancelled_at: null })) } });
  await expect(page.getByText('Everyone in this class is paused', { exact: true })).toBeVisible(); await expect(page.getByText(/marked present/)).toHaveCount(0);
});
test('one student is “1 student”', async ({ page }) => {
  await openToday(page, who, { tables: { students: [{ id: 'k0', name: 'Aarav', archived_at: null }], enrolments: [{ id: 'e0', batch_id: 'b1', student_id: 'k0', ends_on: null }] } });
  await expect(page.getByText('1 student · course confirmed', { exact: true })).toBeVisible();
});

test('any other choice on the welcome back notes the visit once, and Back shows the usual Today', async ({ page }) => {
  await openToday(page, who, { tables: { coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] } }); const noted = async () => (await calls(page)).filter(([n, b]) => n === 'coach_persona_save' && b.patch.lastSeenAt).length;
  expect(await noted()).toBe(0); await button(page, /Pick up with your next class/).click(); await expect(page.getByTestId('v6-plan')).toBeVisible(); await expect.poll(noted).toBe(1);
  await button(page, 'Back').first().click(); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(button(page, /Remind me later/)).toHaveCount(0);
});
test('“Remind me later” is kept: not again now, again at the next opening', async ({ page }) => {
  const long = at('2026-11-01', '09:00');
  await openToday(page, who, { tables: { coach_persona: [{ prefs: { lastSeenAt: long } }] } });
  await button(page, /Remind me later/).click();
  await expect(page.getByTestId('v6-notif')).toBeVisible();
  const saved = (await calls(page)).filter(([n]) => n === 'coach_persona_save').map(([, b]) => b.patch.lastSeenAt).filter(Boolean);
  expect(saved).toEqual([]); // the last visit stays the old one without any request, so it holds without a connection too (QA-DEF-13579)
  await page.getByRole('button', { name: 'Today', exact: true }).first().click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await expect(page.getByText('We kept it all safe.', { exact: false })).toHaveCount(0);
});

for (const role of ['admin', 'coach'] as const) test(`${role === 'admin' ? 'an admin' : 'a staff coach'} is not offered what only the owner may do`, async ({ page }) => {
  // Students and no classes: V6 offers "Turn them into a class", Add Students and Add a Batch, all of which the database refuses to anyone but the owner.
  await openToday(page, who, { role, tables: { batches: [], class_sessions: [], enrolments: [] }, rpcs: { staff_role: role, staff_batch_list: [] } });
  await expect(page.getByText('Your students', { exact: true })).toBeVisible();
  for (const name of ['Add Students', 'Add a Batch']) await expect(button(page, name)).toHaveCount(0);
  await expect(page.getByText('Turn them into a class', { exact: true })).toHaveCount(0);
});


// QA-DEF-13435: V6's growth doors are the owner's; the growth screens refuse an invited coach (an admin may look).
const OWNER_DOORS = ['View Your Profile', 'Expand your classes', 'Your coaching business at a glance', 'Business growth simulator', 'Marketing kit'];
for (const role of ['admin', 'coach'] as const) test(`${role === 'admin' ? 'an admin keeps' : 'a staff coach is not shown'} the growth doors`, async ({ page }) => {
  await openToday(page, who, { role, rpcs: { staff_role: role, staff_batch_list: BATCHES } });
  await expect(page.getByText('Smart schedule observations', { exact: false })).toBeVisible();
  for (const name of OWNER_DOORS) {
    const door = page.getByText(name, { exact: false });
    if (role === 'admin') await expect(door.first()).toBeVisible(); else await expect(door).toHaveCount(0);
  }
});
test('a welcome back that was answered with another choice is over', async ({ page }) => {
  const long = at('2026-11-01', '09:00'), seen = async () => (await calls(page)).filter(([n]) => n === 'coach_persona_save').map(([, b]) => b.patch.lastSeenAt).filter(Boolean);
  await openToday(page, who, { tables: { coach_persona: [{ prefs: { lastSeenAt: long } }] } }); await expect(button(page, /Remind me later/)).toBeVisible(); expect(await seen()).toEqual([]);
  await button(page, /Pick up with your next class/).click(); await expect(page.getByTestId('v6-plan')).toBeVisible(); await expect.poll(async () => (await seen()).filter(x => x > long).length).toBe(1);
});
test('back after weeks away, a class of today just over: the welcome comes, and after it no praise for the days away; the phone remembers them (QA-DEF-13618, 13619)', async ({ page }) => {
  await openToday(page, who, { now: at('2026-12-21', '17:20'), tables: { class_sessions: SESSIONS.filter(s => s.batch_id === 'b1'), coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] } }); const praise = page.getByText(/^Nice class/); await expect(button(page, /Remind me later/)).toBeVisible(); await expect(praise).toHaveCount(0);
  await button(page, /Pick up with your next class/).click(); await expect(page.getByTestId('v6-plan')).toBeVisible(); await button(page, 'Back').first().click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(praise).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('parentplus.absence.v1') ?? 'null'))).toMatchObject({ from: at('2026-11-01', '09:00') });
});
