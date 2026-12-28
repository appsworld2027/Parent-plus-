// The walk of 28 Dec 2026: what the coach just changed on this phone is right on Home at once, or Home reads first. The old answer never stands there, not for one frame.
import { expect, test, type Page } from '@playwright/test';
import { DAY, KIDS, at, open, press, toClass, toClasses, week, type Data } from './classesFixture';

type Any = any;
const slow = (page: Page) => page.evaluate(() => { const w = window as Any, inner = window.fetch.bind(window); w.fetch = async (i: Any, o?: Any) => { if (!String(i?.url ?? i).includes('.supabase.co')) return inner(i, o); if (!navigator.onLine) throw new TypeError('Failed to fetch'); await new Promise(r => setTimeout(r, 1200)); return inner(i, o); }; });
/** Notes from now on every frame of Home that holds these words, and whether Home was grey. */
const watch = (page: Page, old: string) => page.evaluate(old => { const w = window as Any; w.__old = 0; w.__grey = 0; const look = () => { const home = document.querySelector('[data-testid="v6-today"]') as HTMLElement | null; if (home?.innerText.includes(old)) w.__old++; if (home?.querySelector('[data-testid="v6-loading"]')) w.__grey++; requestAnimationFrame(look); }; look(); }, old);
const seenOld = (page: Page): Promise<number> => page.evaluate(() => (window as Any).__old);
const home = (page: Page) => page.getByTestId('v6-bottombar').getByRole('button', { name: 'Home', exact: true }).click();
const today = (page: Page) => page.getByTestId('v6-today');
const running = (extra: Data = {}): Data => ({ ...week(), ...extra }), NOW = at(DAY, '16:20');
const mark = async (page: Page) => { await toClass(page); await page.getByText('Attendance', { exact: true }).click(); for (const k of KIDS.drawing) await page.getByRole('group', { name: k, exact: true }).getByRole('button', { name: 'Present', exact: true }).click(); await press(page, 'Done'); };
const NONE = '0 of 6 marked present', ALL = '6 of 6 marked present', FAST = { timeout: 900 };

test('marks just saved: Home says 6 of 6 at once', async ({ page }) => {
  await open(page, { data: running(), now: NOW }); await expect(today(page).getByText(NONE)).toBeVisible(); await mark(page); await expect(page.getByText('Attendance saved', { exact: true })).toBeVisible();
  await slow(page); await watch(page, NONE); await home(page); await expect(today(page).getByText(ALL)).toBeVisible(FAST); await page.waitForTimeout(3000); await expect(today(page).getByText(ALL)).toBeVisible(); expect(await seenOld(page)).toBe(0);
});
test('marks that wait on this phone: Home says 6 of 6 at once, and still when they were sent while another screen was open', async ({ page, context }) => {
  await open(page, { data: running(), now: NOW }); await expect(today(page).getByText(NONE)).toBeVisible(); await toClass(page); await page.getByText('Attendance', { exact: true }).click(); await expect(page.getByTestId('v6-attendance')).toBeVisible(); await slow(page);
  for (const k of KIDS.drawing) await page.getByRole('group', { name: k, exact: true }).getByRole('button', { name: 'Present', exact: true }).click(); await context.setOffline(true); await press(page, 'Done'); await expect(page.getByText(/saves by itself/).first()).toBeVisible();
  await watch(page, NONE); await press(page, /^Leave|^Back$/).catch(() => undefined); await home(page); await expect(today(page).getByText(ALL)).toBeVisible(FAST);
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Students' }).click(); await context.setOffline(false); await expect.poll(() => page.evaluate(() => (window as Any).__data.attendance.length), { timeout: 20_000 }).toBe(6); await home(page); await expect(today(page).getByText(ALL)).toBeVisible({ timeout: 5000 }); expect(await seenOld(page)).toBe(0);
});
const change = async (page: Page, then: () => Promise<void>, old: string, now: string | RegExp) => { await then(); await slow(page); await watch(page, old); await home(page); await expect(today(page).getByText(now).first()).toBeVisible({ timeout: 10_000 }); expect(await seenOld(page)).toBe(0); };
test('a child added on this phone: Home does not say the old number of students', async ({ page }) => {
  const data = week(); data.enrolments = data.enrolments.filter(e => e.batch_id !== 'b1'); await open(page, { data }); await expect(today(page).getByText(/0 students/).first()).toBeVisible();
  await change(page, async () => { await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Students' }).click(); await page.evaluate(() => { const w = window as Any, inner = w.fetch; w.fetch = async (i: Any, o: Any) => { const r = await inner(i, o); if (String(i?.url ?? i).endsWith('/rpc/save_student_profile')) { const a = JSON.parse(o.body), D = w.__data; D.students.push({ id: a.target_student, name: a.student_name, age_years: null, archived_at: null }); for (const b of a.batch_ids) D.enrolments.push({ id: a.target_student + b, batch_id: b, student_id: a.target_student, starts_on: '2026-01-01', ends_on: null }); } return r; }; });
    await toClass(page); await page.getByText('No students yet', { exact: true }).click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible(); await page.getByLabel('Student names', { exact: true }).fill('Nila'); await press(page, 'Add these students'); await expect(page.getByTestId('v6-addstudents')).toHaveCount(0); }, '0 students', /1 student\b/);
});
const chosen = async (page: Page) => { await toClasses(page); await press(page, /, Beginners,/); };
test('a class cancelled on this phone does not stand on Home as the next one', async ({ page }) => {
  await open(page); await expect(today(page).getByText('Mon, 4 – 5 PM')).toBeVisible();
  await change(page, async () => { await chosen(page); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Hall is closed'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('4 – 5 PM · Cancelled', { exact: true })).toBeVisible(); }, 'Mon, 4 – 5 PM', 'Mon, 5 – 6 PM');
});
test('nor does one that was moved', async ({ page }) => {
  await open(page); await expect(today(page).getByText('Mon, 4 – 5 PM')).toBeVisible();
  await change(page, async () => { await chosen(page); await press(page, /^Reschedule/); await page.getByRole('radio', { name: 'Tue 22', exact: true }).click(); await press(page, 'Move and tell parents'); await expect.poll(() => page.evaluate(() => (window as Any).__rpc.some((c: Any) => c.name === 'move_class'))).toBe(true); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); }, 'Mon, 4 – 5 PM', 'Mon, 5 – 6 PM');
});
test('an ordinary look at the other tabs and a class changes nothing: Home is there at once, without grey cards', async ({ page }) => {
  await open(page, { data: running(), now: NOW }); await expect(today(page).getByText(NONE)).toBeVisible(); await toClass(page); await page.waitForTimeout(800); for (const name of ['Students', 'Feedback']) { await page.getByTestId('v6-bottombar').getByRole('button', { name }).click(); await page.waitForTimeout(500); }
  await slow(page); await home(page); await expect(today(page).getByText(NONE)).toBeVisible(FAST);
});
