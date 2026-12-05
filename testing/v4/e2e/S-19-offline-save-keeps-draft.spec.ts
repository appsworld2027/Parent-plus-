// S-19 browser journey: offline at save. Not saved, marks kept as an unsent draft, no success message, reconnect never sends silently and asks to review.
// Offline is real browser offline (context.setOffline) plus an offline-aware transport in classday-support. Oracle: 05-scenarios.md S-19, prototype v4 `saveatt` copy. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { KIDS, blockedPage as blockedTest, fixtureState, mark, openAttendance, openClassFromSchedule, saveButton } from './classday-support';
const [AARAV, KIARA, RIA] = KIDS.map(k => k.name);
async function markAllThenGoOffline(page: Page) {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await expect(page.getByRole('status')).toContainText('Draft saved on this device');
  await page.context().setOffline(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
}
const successShown = (page: Page) => page.getByText(/Attendance saved to your class/);

test('S-19 B0 going offline shows the honest banner: "You are offline. Saved data may be out of date. Changes are refused or kept as drafts."', async ({ page }) => {
  await markAllThenGoOffline(page);
  await expect(page.getByText('You are offline. Saved data may be out of date. Changes are refused or kept as drafts.')).toBeVisible();
});
test('S-19 B1 offline Save: nothing is saved on the server and no success message appears', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click();
  await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  await expect(successShown(page)).toHaveCount(0); await expect(page.getByText(/Correction saved/)).toHaveCount(0);
  expect(await fixtureState(page)).toEqual({ revision: 0, marks: {}, saveCalls: 0 });
});
test('S-19 B2 offline Save keeps every mark on screen as an unsent draft', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click(); await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  for (const k of [AARAV, KIARA, RIA]) await expect(page.getByRole('radio', { name: `${k}: present`, exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('3/3 marked')).toBeVisible();
});
blockedTest('P42', 'S-19 B3 the offline message is exactly "Not saved. You are offline. Your marks are kept as an unsent draft."', 'V4', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click();
  await expect(page.getByText('Not saved. You are offline. Your marks are kept as an unsent draft.', { exact: false })).toBeVisible({ timeout: 3000 });
});
test('S-19 B4 the draft survives a refresh: after reconnecting and reloading, the marks come back as an unsent draft to review', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click(); await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  await page.context().setOffline(false); await page.reload();
  await openClassFromSchedule(page);
  await expect(page.getByText('Unsent attendance draft restored from this device. Review and save to your class.').first()).toBeVisible();
  for (const k of [AARAV, KIARA, RIA]) await expect(page.getByRole('radio', { name: `${k}: present`, exact: true })).toHaveAttribute('aria-checked', 'true');
  expect(await fixtureState(page)).toEqual({ revision: 0, marks: {}, saveCalls: 0 });
});
test('S-19 B5 reconnecting never sends the draft by itself: 3 seconds back online, still no save request and no success message', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click(); await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  await page.context().setOffline(false); await page.waitForTimeout(3000);
  expect(await fixtureState(page)).toEqual({ revision: 0, marks: {}, saveCalls: 0 }); await expect(successShown(page)).toHaveCount(0);
});
test('S-19 B6 after reconnecting, the coach saves on purpose: the same draft is saved once and the success message appears only then', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click(); await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  await page.context().setOffline(false); await saveButton(page).click();
  await expect(page.getByText(/Attendance saved to your class\. Present: 3/).first()).toBeVisible();
  expect(await fixtureState(page)).toMatchObject({ revision: 1, saveCalls: 1 });
});
test('S-19 B7 a second device edited meanwhile: the old draft is not applied silently; the server marks stay and the coach is asked to review', async ({ page }) => {
  await markAllThenGoOffline(page); await saveButton(page).click(); await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 });
  await page.context().setOffline(false);
  await page.evaluate(() => { const f = window.__coachFixture, c = f.classes[0]; f.attendance[c.id] = Object.fromEntries(f.roster.students.map(s => [s.id, 'absent'])) as never; c.attendance_revision = 1; sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: f.classes, attendance: f.attendance })); });
  await page.reload(); await openClassFromSchedule(page);
  await expect(page.getByText('The saved class or attendance changed')).toBeVisible();
  const st = await fixtureState(page); expect(st.revision).toBe(1); expect(Object.values(st.marks)).toEqual(['absent', 'absent', 'absent']);
});
test('S-19 B8 offline correction of a saved mark changes nothing and shows no success', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await saveButton(page).click(); await expect(successShown(page).first()).toBeVisible();
  await mark(page, KIARA, 'absent'); await page.getByLabel('Reason for the correction').fill('Parent called: fever');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Save correction with reason', exact: true }).click();
  await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 20000 }); await expect(page.getByText(/Correction saved/)).toHaveCount(0);
  const st = await fixtureState(page); expect(st.revision).toBe(1); expect(st.marks['00000000-0000-0000-0000-000000000202']).toBe('present');
});
