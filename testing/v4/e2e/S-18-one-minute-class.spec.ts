// S-18 browser journey: the one-minute class after attendance. Suggested children = noticed longest ago among those PRESENT or LATE; absent and excused cannot be noticed;
// a group text naming a child is refused; the whole scripted run is under 60 seconds (gate G4). Oracle: 05-scenarios.md S-18, prototype v4 `wrap`. Fictional data, fixture backend.
import { expect, test, type Page } from '@playwright/test';
import { blockedPage as blockedTest, mark, openAttendance, saveButton, type Kid } from './classday-support';

// Last noticed (recorded notes): Dev 2026-10-01, Farid 2026-10-15, Ria 2026-11-01, Aarav 2026-11-10, Esha 2026-11-20, Kiara never.
const SIX: Kid[] = [
  { name: 'Fictional Aarav', lastNoticed: '2026-11-10T09:00:00.000Z' }, { name: 'Fictional Dev', lastNoticed: '2026-10-01T09:00:00.000Z' },
  { name: 'Fictional Esha', lastNoticed: '2026-11-20T09:00:00.000Z' }, { name: 'Fictional Farid', lastNoticed: '2026-10-15T09:00:00.000Z' },
  { name: 'Fictional Kiara' }, { name: 'Fictional Ria', lastNoticed: '2026-11-01T09:00:00.000Z' },
];
const marks: Record<string, 'present' | 'late' | 'absent' | 'excused'> = { 'Fictional Aarav': 'present', 'Fictional Dev': 'absent', 'Fictional Esha': 'present', 'Fictional Farid': 'excused', 'Fictional Kiara': 'late', 'Fictional Ria': 'present' };
async function takeAttendance(page: Page, kids: Kid[], m: Record<string, 'present' | 'late' | 'absent' | 'excused'>) {
  await openAttendance(page, kids);
  for (const k of kids) await mark(page, k.name, m[k.name]);
  await saveButton(page).click(); await expect(page.getByText(/Attendance saved to your class/).first()).toBeVisible();
  await expect(page.getByTestId('class-close-kit')).toBeVisible();
}
const rowNames = (page: Page) => page.getByTestId('notice-row').locator('xpath=./*[1]').allTextContents();

test('S-18 B1 the 3 suggested children are the longest-unnoticed among those present or late: Kiara (never), Ria, Aarav; absent Dev and excused Farid are not offered', async ({ page }) => {
  await takeAttendance(page, SIX, marks);
  await expect(page.getByTestId('notice-row')).toHaveCount(3);
  expect(await rowNames(page)).toEqual(['Fictional Kiara', 'Fictional Ria', 'Fictional Aarav']);
  await expect(page.getByRole('button', { name: /^Fictional Dev: /, })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Fictional Farid: / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Fictional Esha: / })).toHaveCount(0);
});
test('S-18 B2 fewer than 3 eligible: 2 present children give exactly 2 suggestions, no filler', async ({ page }) => {
  const kids: Kid[] = [{ name: 'Fictional Aarav' }, { name: 'Fictional Kiara' }, { name: 'Fictional Ria' }];
  await takeAttendance(page, kids, { 'Fictional Aarav': 'present', 'Fictional Kiara': 'present', 'Fictional Ria': 'absent' });
  await expect(page.getByTestId('notice-row')).toHaveCount(2); expect(await rowNames(page)).toEqual(['Fictional Aarav', 'Fictional Kiara']);
});
test('S-18 B3 nobody present: no one can be noticed and the box says so', async ({ page }) => {
  const kids: Kid[] = [{ name: 'Fictional Aarav' }, { name: 'Fictional Kiara' }];
  await takeAttendance(page, kids, { 'Fictional Aarav': 'absent', 'Fictional Kiara': 'excused' });
  await expect(page.getByTestId('notice-row')).toHaveCount(0); await expect(page.getByText('No one to notice today.')).toBeVisible();
});
test('S-18 B4 ties are stable: two never-noticed children are offered in name order every time', async ({ page }) => {
  const kids: Kid[] = [{ name: 'Fictional Kiara' }, { name: 'Fictional Aarav' }, { name: 'Fictional Ria' }, { name: 'Fictional Bela' }];
  await takeAttendance(page, kids, Object.fromEntries(kids.map(k => [k.name, 'present'])) as never);
  expect(await rowNames(page)).toEqual(['Fictional Aarav', 'Fictional Bela', 'Fictional Kiara']);
});
test('S-18 B5 the scripted one-minute class (attendance, 2 taps, save notes) finishes in under 60 seconds', async ({ page }) => {
  await openAttendance(page, SIX);
  const started = Date.now();
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await saveButton(page).click(); await expect(page.getByTestId('class-close-kit')).toBeVisible();
  await page.getByRole('button', { name: 'Fictional Kiara: Joined in' }).click();
  await page.getByRole('button', { name: 'Fictional Dev: Focused well' }).click();
  await page.getByRole('button', { name: 'Save notes', exact: true }).click();
  await expect(page.getByText(/Saved 2 private notes/)).toBeVisible();
  const seconds = (Date.now() - started) / 1000;
  expect(seconds, `scripted run took ${seconds}s`).toBeLessThan(60);
});
test('S-18 B6 a group update naming a child is refused and cannot be previewed', async ({ page }) => {
  await takeAttendance(page, SIX, marks);
  await page.getByLabel('Class update text').fill('Great work today Fictional Kiara and Fictional Ria');
  await expect(page.getByText(/seems to name a child/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Preview update' })).toBeDisabled();
});
blockedTest('P42', 'S-18 B7 after attendance the class asks what was done: "What did the class do?" with "Tap what applies." (topics are tapped, never typed first)', 'V4', async ({ page }) => {
  await takeAttendance(page, SIX, marks);
  await expect(page.getByText('What did the class do?')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Tap what applies.')).toBeVisible({ timeout: 3000 });
});
blockedTest('P42', 'S-18 B8 a topic is never counted as a child achievement: "A class topic is never counted as any child’s achievement."', 'V4', async ({ page }) => {
  await takeAttendance(page, SIX, marks);
  await expect(page.getByText('A class topic is never counted as any child’s achievement.')).toBeVisible({ timeout: 3000 });
});
