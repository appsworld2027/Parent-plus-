// QA-DEF-13303, V6-R-33: attendance marked without a connection is saved by itself, once, and V6's promise shows only while it is true.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, open, press, sent, toClass, toClasses, week } from './classesFixture';

const SAVE = 'save_class_attendance_checked', SHARED = process.env.V6_SHARED_SIGN_IN === '1';
/** Where the outbox outlives the page, V6's own sentence; else to keep the page open. */
const PROMISE = SHARED ? '📡 You’re offline. Changes are saved on this phone and sync later.' : '📡 You’re offline. Keep this page open: your changes are saved when you’re online again.', KEPT = SHARED ? 'Kept on this phone. It saves by itself when you’re online' : 'Not saved yet. Keep this page open: it saves by itself when you’re online';
const WAITS = SHARED ? '⏳ Not saved yet. It’s kept on this phone and tried again by itself.' : '⏳ Not saved yet. Keep this page open: it’s tried again by itself.';
const chip = (page: Page, child: string, mark: string) => page.getByRole('group', { name: child, exact: true }).getByRole('button', { name: mark, exact: true });
const toAttendance = async (page: Page) => { await toClass(page); await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Aarav', 'Present')).toBeVisible(); };
const markAll = async (page: Page) => { for (const k of KIDS.drawing) await chip(page, k, k === 'Kabir' ? 'Absent' : 'Present').click(); };
const onPhone = (page: Page) => page.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k]) => k.startsWith('parentplus.outbox') || k.startsWith('parentplus.coach.attendance-draft')).map(([, v]) => v).join());
/** Every answer to this function is lost on the way. */
const lose = (page: Page, name: string) => page.evaluate(n => { const w = window as any, inner = window.fetch.bind(window); w.__lost = true; window.fetch = async (i: any, o?: any) => { if (w.__lost && String(i?.url ?? i).endsWith(`/rpc/${n}`)) throw new TypeError('Failed to fetch'); return inner(i, o); }; }, name);

test('marked offline: kept, promised, and saved once by itself when the connection returns', async ({ page, context }) => {
  await open(page); await toAttendance(page); await context.setOffline(true);
  await expect(page.getByText('📡 You’re offline.', { exact: true })).toBeVisible(); await expect(page.getByText(PROMISE)).toHaveCount(0); // nothing waits yet, so nothing is promised
  await markAll(page); await press(page, 'Done', 'class');
  await expect(page.getByText(KEPT)).toBeVisible(); await expect(page.getByText(PROMISE)).toBeVisible(); expect(await sent(page, SAVE)).toEqual([]);
  expect(await onPhone(page)).not.toMatch(new RegExp([...KIDS.drawing, 'Indiranagar'].join('|')));
  await context.setOffline(false); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-offline')).toHaveCount(0);
  const saves = await sent(page, SAVE); expect(saves).toHaveLength(1); expect(saves[0].marks.map((m: any) => m.status).sort()).toEqual(['absent', 'present', 'present', 'present', 'present', 'present']); expect(await onPhone(page)).toBe('');
  await expect(page.getByText('6 of 6 marked', { exact: true })).toBeVisible();
});
test('QA-DEF-13522: Today counts the marks once they have arrived, without opening it again', async ({ page, context }) => {
  const data = week(); data.class_runs = [{ session_id: 'mon1', started_at: new Date(Date.parse(data.class_sessions.find(s => s.id === 'mon1')!.starts_at)).toISOString(), ended_at: null }]; await open(page, { data }); await toAttendance(page); await page.clock.setFixedTime(new Date(Date.parse(data.class_sessions.find(s => s.id === 'mon1')!.starts_at) + 600_000));
  await page.evaluate(n => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith(`/rpc/${n}`)) await new Promise(r => { setTimeout(r, 1500); }); return inner(i, o); }; }, SAVE); // Today reads again before the marks have arrived
  await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class'); await page.getByTestId('v6-bottombar').getByRole('button', { name: /Today/ }).click(); await expect(page.getByTestId('v6-today')).toBeVisible();
  await expect(page.getByText('5 of 6 marked present', { exact: true })).toBeVisible(); await expect(page.getByText(PROMISE)).toBeVisible(); // while they wait on the phone too, under the line that says so (QA-DEF-14005)
  await context.setOffline(false); await expect(page.getByText(PROMISE)).toHaveCount(0); await expect(page.getByText('5 of 6 marked present', { exact: true })).toBeVisible();
});
test('a register opened without a connection can be marked', async ({ page, context }) => {
  await open(page); await toClass(page); await lose(page, SAVE); await context.setOffline(true); await page.evaluate(() => { (window as any).__failTables = ['class_sessions', 'attendance']; });
  await page.getByText('Attendance', { exact: true }).click(); await markAll(page); await press(page, 'Done', 'class'); await expect(page.getByText(PROMISE)).toBeVisible();
});
test('the answer is lost, the app is opened again: it is saved then', async ({ page }) => {
  await open(page); await toAttendance(page); await lose(page, SAVE); await markAll(page); await press(page, 'Done', 'class'); await expect(page.getByText(WAITS)).toBeVisible(); await expect(page.getByText(/offline/i)).toHaveCount(0);
  await page.reload(); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible(); expect(await sent(page, SAVE)).toHaveLength(1); expect(await onPhone(page)).toBe('');
});
test('QA-DEF-13506: the server breaks while the coach is online: not saved yet, never "offline"; saved once when it works again', async ({ page }) => {
  await open(page); await toAttendance(page); await page.evaluate(n => { const w = window as any, inner = window.fetch.bind(window); w.__broken = true; window.fetch = async (i: any, o?: any) => w.__broken && String(i?.url ?? i).endsWith(`/rpc/${n}`) ? new Response(JSON.stringify({ message: 'Fictional failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : inner(i, o); }, SAVE);
  await markAll(page); await press(page, 'Done', 'class'); await expect(page.getByText(WAITS)).toBeVisible(); await expect(page.getByText(/offline|online/i)).toHaveCount(0);
  await page.evaluate(() => { (window as any).__broken = false; }); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible({ timeout: 20_000 }); await expect(page.getByTestId('v6-offline')).toHaveCount(0); expect(await sent(page, SAVE)).toHaveLength(1);
});
test('the server says no later: the coach is told, and finds the marks again', async ({ page, context }) => {
  await open(page, { refuse: { [SAVE]: '40001' } }); await toAttendance(page); await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class'); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toContainText('Attendance was not saved'); await expect(page.getByTestId('v6-refused')).toContainText('This class changed meanwhile. Open it again and check.'); expect(await sent(page, SAVE)).toHaveLength(1);
  await page.evaluate(() => { (window as any).__refuse = {}; }); await press(page, 'Open attendance', 'attendance'); await expect(page.getByTestId('v6-refused')).toHaveCount(0); await expect(chip(page, 'Kabir', 'Absent')).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Done', 'class'); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible(); expect(await onPhone(page)).toBe('');
});
/** Another coach saved this class on another phone: everybody absent but the first. */
const other = (page: Page) => page.evaluate(kids => { const w = window as any; w.__data.attendance = kids.map((_: string, i: number) => ({ student_id: `k${i}`, status: i ? 'absent' : 'present', session_id: 'mon1' })); w.__data.class_sessions.find((s: any) => s.id === 'mon1').attendance_revision = 1; }, KIDS.drawing);
const theirs = (page: Page) => page.evaluate(() => (window as any).__data.attendance.map((m: any) => m.status).join());
test('somebody else saved other marks: theirs stay, the coach sees which children differ, and Done with nothing different ends it', async ({ page, context }) => {
  await open(page); await toAttendance(page); await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class'); await other(page); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toBeVisible(); expect(await theirs(page)).toBe('present,absent,absent,absent,absent,absent');
  await press(page, 'Open attendance', 'attendance'); await expect(page.getByText(/The saved mark is different for Mira S, Mira K, Diya, Rohan\./)).toBeVisible();
  for (const k of ['Mira S', 'Mira K', 'Diya', 'Rohan']) await chip(page, k, 'Absent').click(); await expect(page.getByText(/The saved mark is different/)).toHaveCount(0); await press(page, 'Done', 'class'); await expect.poll(() => onPhone(page)).toBe(''); expect(await sent(page, 'correct_class_attendance')).toEqual([]);
});
test('the class was removed meanwhile: the notice never opens another class’s register', async ({ page, context }) => {
  await open(page, { refuse: { [SAVE]: '42501' } }); await toAttendance(page); await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class'); await page.evaluate(() => { const D = (window as any).__data; D.class_sessions = D.class_sessions.filter((s: any) => s.id !== 'mon1'); }); await context.setOffline(false);
  await expect(page.getByTestId('v6-refused')).toBeVisible(); await press(page, 'Open attendance', 'attendance'); await expect(page.getByText('This class is not here any more', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Present', exact: true })).toHaveCount(0); expect(await onPhone(page)).not.toBe('');
  await page.getByTestId('v6-empty').getByRole('button', { name: 'Classes', exact: true }).click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByTestId('v6-refused')).toHaveCount(0); await expect.poll(() => onPhone(page)).toBe('');
});
test('half-marked taps never undo a newer correction by another coach', async ({ page }) => {
  await open(page); await toAttendance(page); await chip(page, 'Mira S', 'Present').click(); await press(page, 'Done', 'class'); await other(page); await toClass(page); await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Mira S', 'Absent')).toHaveAttribute('aria-pressed', 'true');
});
test('signing out while marks wait asks first; then nothing is left and nothing is sent', async ({ page, context }) => {
  await open(page); await toAttendance(page); await lose(page, SAVE); await markAll(page); await press(page, 'Done', 'class'); await expect(page.getByText(WAITS)).toBeVisible();
  await toClasses(page); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: /Settings/ }).click(); await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByText(/Drafts kept only on this phone are removed when you sign out/)).toBeVisible(); expect(await onPhone(page)).not.toBe('');
  const before = (await sent(page, SAVE)).length; await press(page, 'Remove drafts and sign out'); await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible(); expect(await sent(page, SAVE)).toHaveLength(before); expect(await onPhone(page)).toBe('');
});
// Where sign-in is per tab, each tab has its own outbox. Where it is shared (as on the preview), the outbox is shared too: V6_SHARED_SIGN_IN=1 builds the app that way (playwright.v6.config.ts), and GitHub runs both.
test('a correction arrives late, after the coach took it back: the server ends with what the coach sees', async ({ page }) => {
  const data = week(); data.class_sessions.find(s => s.id === 'mon1')!.attendance_revision = 1; data.attendance = KIDS.drawing.map((_, i) => ({ student_id: `k${i}`, status: 'present', session_id: 'mon1' })); await open(page, { data }); await toAttendance(page);
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); w.__cut = true; window.fetch = async (i: any, o?: any) => { if (w.__cut && String(i?.url ?? i).endsWith('/rpc/correct_class_attendance')) throw new TypeError('Failed to fetch'); return inner(i, o); }; });
  const change = async (mark: string) => { await chip(page, 'Kabir', mark).click(); await press(page, 'Done'); await page.getByLabel('Why is it changing?', { exact: true }).fill('Came late'); await press(page, 'Save the change', 'class'); };
  await change('Absent'); await expect(page.getByText(WAITS)).toBeVisible(); await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Kabir', 'Absent')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { const w = window as any; w.__data.attendance.find((m: any) => m.student_id === 'k3').status = 'absent'; w.__data.class_sessions.find((s: any) => s.id === 'mon1').attendance_revision = 2; }); // it reaches the server only now
  await chip(page, 'Kabir', 'Present').click(); await press(page, 'Done', 'class'); // back to what the coach still sees as saved: no reason to give
  await page.evaluate(() => { (window as any).__cut = false; window.dispatchEvent(new Event('online')); });
  await expect.poll(() => onPhone(page)).toBe(''); expect(await page.evaluate(() => (window as any).__data.attendance.find((m: any) => m.student_id === 'k3').status)).toBe('present');
});
test('what waited is saved while the coach is tapping: the new tap stays, and is saved with its reason', async ({ page }) => {
  await open(page); await toAttendance(page); await lose(page, SAVE); await markAll(page); await press(page, 'Done', 'class'); await page.getByText('Attendance', { exact: true }).click(); await expect(chip(page, 'Kabir', 'Absent')).toHaveAttribute('aria-pressed', 'true');
  await chip(page, 'Diya', 'Absent').click(); await page.evaluate(() => { (window as any).__lost = false; window.dispatchEvent(new Event('online')); }); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible();
  await page.waitForTimeout(500); await expect(chip(page, 'Diya', 'Absent')).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Done'); await page.getByLabel('Why is it changing?', { exact: true }).fill('Left early'); await press(page, 'Save the change', 'class'); expect((await sent(page, 'correct_class_attendance')).map(c => c.changes)).toEqual([[{ student_id: 'k4', status: 'absent' }]]);
});
test('a half-marked register: signing out asks, then removes it', async ({ page }) => {
  await open(page); await toAttendance(page); await chip(page, 'Aarav', 'Present').click(); await press(page, 'Done', 'class'); expect(await onPhone(page)).not.toBe('');
  await toClasses(page); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: /Settings/ }).click(); await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await press(page, 'Remove drafts and sign out'); await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible(); expect(await onPhone(page)).toBe('');
});
test('opened again while it waits: nothing to ask on leaving, and a new tap replaces what waits', async ({ page, context }) => {
  await open(page); await toAttendance(page); await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class'); await page.getByText('Attendance', { exact: true }).click();
  await expect(chip(page, 'Kabir', 'Absent')).toHaveAttribute('aria-pressed', 'true'); await press(page, 'Back', 'class');
  await page.getByText('Attendance', { exact: true }).click(); await chip(page, 'Kabir', 'Present').click(); await press(page, 'Done', 'class'); await context.setOffline(false);
  await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible(); const saves = await sent(page, SAVE); expect(saves).toHaveLength(1); expect(saves[0].marks.every((m: any) => m.status === 'present')).toBe(true);
});
test('two tabs open: one register is sent once, and signing out leaves nothing in either', async ({ page, context }) => {
  const shared = SHARED, two = await context.newPage(); await open(page);
  if (shared) { two.setDefaultTimeout(4000); await open(two).catch(() => undefined); await expect(two.getByTestId('v6-today')).toBeVisible(); two.setDefaultTimeout(0); } else await open(two);
  await page.bringToFront(); await toAttendance(page); await context.setOffline(true); await markAll(page); await press(page, 'Done', 'class');
  await expect(two.getByText(shared ? PROMISE : '📡 You’re offline.', { exact: true })).toBeVisible();
  await context.setOffline(false); await expect.poll(() => onPhone(page)).toBe(''); await page.waitForTimeout(500);
  expect((await sent(page, SAVE)).length + (await sent(two, SAVE)).length).toBe(1);
  await toClasses(page); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: /Settings/ }).click(); await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible(); expect(await onPhone(page)).toBe(''); expect(await onPhone(two)).toBe('');
});
