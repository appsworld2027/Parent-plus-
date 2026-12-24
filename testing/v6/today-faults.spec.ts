// Faults found by testing Today (P280 on 65be3257, sent by P125). Fictional data.
import { expect, test } from '@playwright/test';
import { at, BATCHES, button, calls, KIDS, openToday, SUBJECTS } from './w6-support';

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

test('one student is “1 student”', async ({ page }) => {
  await openToday(page, who, { tables: { students: [{ id: 'k0', name: 'Aarav', archived_at: null }], enrolments: [{ id: 'e0', batch_id: 'b1', student_id: 'k0', ends_on: null }] } });
  await expect(page.getByText('1 student · course confirmed', { exact: true })).toBeVisible();
});

test('“Remind me later” is kept: not again now, again at the next opening', async ({ page }) => {
  const long = at('2026-11-01', '09:00');
  await openToday(page, who, { tables: { coach_persona: [{ prefs: { lastSeenAt: long } }] } });
  await button(page, /Remind me later/).click();
  await expect(page.getByTestId('v6-notif')).toBeVisible();
  const saved = (await calls(page)).filter(([n]) => n === 'coach_persona_save').map(([, b]) => b.patch.lastSeenAt);
  expect(saved.at(-1)).toBe(long);
  await page.getByRole('button', { name: 'Today', exact: true }).first().click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await expect(page.getByText('We kept it all safe.', { exact: false })).toHaveCount(0);
});

test('a welcome back is still there after one of its choices and Back; half an hour later Today is Today again (QA-DEF-13350)', async ({ page }) => {
  await openToday(page, who, { tables: { coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] } });
  await page.evaluate(() => { (window as any).__data.tables.coach_persona = [{ prefs: { lastSeenAt: new Date().toISOString() } }]; }); // as the database has it once this visit is written down
  const welcome = page.getByText('We kept it all safe.', { exact: false }), back = async () => { await button(page, 'Back').click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
  const changed = async () => { await button(page, /My schedule changed/).click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible(); };
  await changed(); await back(); await expect(welcome).toBeVisible();
  await changed(); await page.clock.setFixedTime(new Date(at('2026-12-21', '10:20'))); await back();
  await expect(page.getByText('Next class', { exact: true })).toBeVisible(); await expect(welcome).toHaveCount(0);
  expect((await calls(page)).filter(([n]) => n === 'coach_persona_save')).toHaveLength(2); // this visit, and the first look at Today half an hour later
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
