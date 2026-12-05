// S-17 browser journey: attendance on the class day. Nobody pre-marked; unmarked names listed; roster change asks for review; one save only; corrections need a reason.
// Oracle: 05-scenarios.md S-17 and prototype v4 `attendance` / `attview` / `correct`. Fictional data; fixture backend (no real service).
import { expect, test } from '@playwright/test';
import { KIDS, blockedPage as blockedTest, fixtureState, mark, openAttendance, saveButton } from './classday-support';
const [AARAV, KIARA, RIA] = KIDS.map(k => k.name);
const addChild = () => { const r = window.__coachFixture.roster; const id = '00000000-0000-0000-0000-000000000299'; r.students.push({ id, name: 'Fictional Mira', age_years: 7, archived_at: null }); r.enrolments.push({ id: '00000000-0000-0000-0000-000000000499', student_id: id, batch_id: r.batches[0].id, starts_on: '2020-01-01', ends_on: null }); };

test('S-17 B1 nobody is pre-marked: 3 children, 12 radios, none selected, 0/3 marked', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) for (const m of ['present', 'late', 'absent', 'excused']) await expect(page.getByRole('radio', { name: `${k}: ${m}`, exact: true })).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByText('0/3 marked')).toBeVisible();
  expect((await fixtureState(page)).saveCalls).toBe(0);
});
test('S-17 B2 saving with unmarked children saves nothing and keeps the marks on screen', async ({ page }) => {
  await openAttendance(page); await mark(page, RIA, 'present'); await saveButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText(/Attendance saved to your class/)).toHaveCount(0);
  expect(await fixtureState(page)).toMatchObject({ revision: 0, marks: {} });
  await expect(page.getByRole('radio', { name: `${RIA}: present`, exact: true })).toHaveAttribute('aria-checked', 'true');
});
blockedTest('P42', 'S-17 B3 saving with Aarav and Kiara unmarked lists their names: "Not marked: Fictional Aarav, Fictional Kiara"', 'V4', async ({ page }) => {
  await openAttendance(page); await mark(page, RIA, 'present'); await saveButton(page).click();
  await expect(page.getByText('Not marked: Fictional Aarav, Fictional Kiara', { exact: false })).toBeVisible({ timeout: 3000 });
});
test('S-17 B4 the roster changes while marking: the save is refused, nothing is saved, the coach keeps the marks', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await page.evaluate(addChild);
  await saveButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText(/Attendance saved to your class/)).toHaveCount(0);
  expect(await fixtureState(page)).toMatchObject({ revision: 0, marks: {} });
  await expect(page.getByRole('radio', { name: `${RIA}: present`, exact: true })).toHaveAttribute('aria-checked', 'true');
});
blockedTest('P42', 'S-17 B5 a roster change says "The roster changed while you were marking. Review it, then save again."', 'V4', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await page.evaluate(addChild);
  await saveButton(page).click();
  await expect(page.getByText('The roster changed while you were marking. Review it, then save again.', { exact: false })).toBeVisible({ timeout: 3000 });
});
test('S-17 B6 a double tap on Save sends one save and shows one success', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await saveButton(page).dblclick();
  await expect(page.getByText(/Attendance saved to your class\. Present: 3/).first()).toBeVisible();
  expect(await fixtureState(page)).toMatchObject({ revision: 1, saveCalls: 1 });
});
blockedTest('P42', 'S-17 B7 a saved class cannot be saved twice: tapping Save again must not send another save', 'V4', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await saveButton(page).click(); await expect(page.getByText(/Attendance saved to your class/).first()).toBeVisible();
  const again = saveButton(page);
  if (await again.count() && await again.isEnabled()) await again.click();
  await page.waitForTimeout(500);
  expect((await fixtureState(page)).saveCalls, 'a second save request was sent for an already saved class').toBe(1);
});
test('S-17 B8 a saved mark changes only with a reason: the correction button stays disabled until a reason of 3+ characters, then the history shows both', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'present');
  await saveButton(page).click(); await expect(page.getByText(/Attendance saved to your class/).first()).toBeVisible();
  await mark(page, KIARA, 'absent');
  const submit = page.getByRole('button', { name: 'Save correction with reason', exact: true }); await expect(submit).toBeDisabled();
  await page.getByLabel('Reason for the correction').fill('ab'); await expect(submit).toBeDisabled();
  expect((await fixtureState(page)).marks).toMatchObject({ '00000000-0000-0000-0000-000000000202': 'present' });
  await page.getByLabel('Reason for the correction').fill('Parent called: fever'); await submit.click();
  await expect(page.getByText(/Correction saved: 1 mark changed/).first()).toBeVisible();
  await page.getByRole('button', { name: 'View attendance history', exact: true }).click();
  await expect(page.getByText('Fictional Kiara: Present → Absent')).toBeVisible(); await expect(page.getByText('Parent called: fever', { exact: false })).toBeVisible();
});
test('S-17 B9 two devices: another device saved first; this stale screen is refused and the other device marks are not overwritten', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await mark(page, k, 'absent');
  await page.evaluate(() => { const f = window.__coachFixture, c = f.classes[0]; f.attendance[c.id] = Object.fromEntries(f.roster.students.map(s => [s.id, 'present'])) as never; c.attendance_revision = 1; });
  await saveButton(page).click();
  await expect(page.getByRole('alert')).toBeVisible();
  const st = await fixtureState(page); expect(st.revision).toBe(1); expect(Object.values(st.marks)).toEqual(['present', 'present', 'present']);
});
