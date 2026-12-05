// S-27 browser journey: monthly child card on a thin month, approve, withdraw when attendance changes later.
// Oracle: 05-scenarios.md S-27; prototype v4 V.card / A.okcard (exact copy); v3 report text in src/reports/monthlyReport.ts is the screen that exists today.
// Fictional data; fixture backend (no real service). Today the coach has the v3 "Child card: monthly progress report" on the student profile;
// the v4 card screen (thin sentence, Approve card, withdrawal) is not built: those journeys are BLOCKED-BY P44.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage as blockedTest } from './classday-support';

const BATCH = '00000000-0000-0000-0000-000000000031', STUDENT = '00000000-0000-0000-0000-000000000021', PAST = '00000000-0000-0000-0000-000000000902', OBS = '00000000-0000-0000-0000-000000000903';
const IST = 5.5 * 3_600_000;
const THIN_V4 = 'Only a little was noted this month. This says nothing about how the child is doing.';
const THIN_V3 = 'Not much was recorded this month, so this is a short update.';
const WITHDRAWN = 'The records changed after you approved this card. Check it again.';
const NOTHING_RECORDED = 'Nothing was recorded this month.';
const NOTHING_TO_SHARE = 'There is nothing recorded to share yet.';
const prepare = (page: Page) => page.getByRole('button', { name: /^Prepare \w+ \d{4} report$/ });
// A time inside the current month in the academy time zone (never before the month began, so a run just after midnight on the 1st still works).
function inMonth(now: number) { const local = new Date(now + IST); return new Date(Math.max(now - 2 * 3_600_000, Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - IST + 3_600_000)); }

async function open(page: Page, o: { classes: boolean; note?: string }) {
  const start = inMonth(Date.now());
  const classes = o.classes ? [{ id: PAST, batch_id: BATCH, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + 3_600_000).toISOString(), room: 'Room 1', status: 'scheduled', attendance_revision: 1 }] : [];
  await page.addInitScript(([c, a]) => { if (!sessionStorage.getItem('__fictional_classes')) sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: c, attendance: a })); }, [classes, o.classes ? { [PAST]: { [STUDENT]: 'present' } } : {}] as const);
  if (o.note) await page.addInitScript(([id, note, at, student, batch]) => { if (!sessionStorage.getItem('__fictional_observations')) sessionStorage.setItem('__fictional_observations', JSON.stringify({ observations: [{ id, academy_id: 'academy-test', batch_id: batch, session_id: null, note, status: 'recorded', audience: 'student', revision: 1, author_id: '00000000-0000-0000-0000-000000000001', created_at: at, updated_at: at, recorded_at: at }], recipients: { [id]: [student] }, versions: {} })); }, [OBS, o.note, start.toISOString(), STUDENT, BATCH] as const);
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
}

// ---- What the product does today (v3 text report on the student profile): regression guards ----
test('S-27 B1 a thin month (one class, no note) says little was recorded and implies nothing: no percentage, rank, comparison or label', async ({ page }) => {
  await open(page, { classes: true });
  await prepare(page).first().click();
  await expect(page.getByText(THIN_V3)).toBeVisible();
  const text = (await page.getByText(/progress for Fictional Ria/).first().innerText());
  expect(text).toContain('attended 1 of 1');
  expect(text).not.toMatch(/\d\s?%|behind|ahead|struggl|concern|worr|improv|decline|rank|better than/i);
});
test('S-27 B2 boundary: two facts (one class and one coach note) are not thin, so the thin sentence is absent and the note shows', async ({ page }) => {
  await open(page, { classes: true, note: 'Rolled a coil pot with help.' });
  await prepare(page).first().click();
  await expect(page.getByText(/progress for Fictional Ria/)).toBeVisible();
  await expect(page.getByText(/attended 1 of 1/)).toBeVisible();
  await expect(page.getByText('Rolled a coil pot with help.', { exact: false })).toBeVisible();
  await expect(page.getByText(THIN_V3)).toHaveCount(0);
  await expect(page.getByText(THIN_V4)).toHaveCount(0);
  await expect(page.getByText(NOTHING_RECORDED)).toHaveCount(0);
});
test('S-27 B3 an empty month says nothing was recorded, offers no send button, and a typed next line is ignored', async ({ page }) => {
  await open(page, { classes: false });
  await page.getByLabel('What the class works on next (optional)', { exact: true }).fill('Fictional pinch pots');
  await prepare(page).nth(1).click();
  await expect(page.getByText('Nothing was recorded this month.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send report in app' })).toHaveCount(0);
  await expect(page.getByText(/Next in class/)).toHaveCount(0);
  await expect(page.getByText(THIN_V3)).toHaveCount(0);
});

// ---- The v4 card screen (prototype V.card): not built yet ----
blockedTest('P44', 'S-27 B4 the card page for a thin month shows the exact sentence "Only a little was noted this month. This says nothing about how the child is doing."', 'V7', async ({ page }) => {
  await open(page, { classes: false, note: 'Rolled a coil pot with help.' });
  await expect(page.getByText('This card compares no child with another.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(THIN_V4)).toBeVisible({ timeout: 3000 });
});
blockedTest('P44', 'S-27 B5 the coach approves the card: "Approved." is shown and the Approve card button is replaced by Reopen to edit', 'V7', async ({ page }) => {
  await open(page, { classes: true, note: 'Rolled a coil pot with help.' });
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Approve card', exact: true }).click();
  await expect(page.getByText(/^Approved\. (Share it with this family only|Send it to this family inside Parent Plus)\.$/)).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Reopen to edit', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toHaveCount(0);
});
blockedTest('P44', 'S-27 B6 after approval a later attendance change withdraws approval: exact warning shown and Approve card is back', 'V7', async ({ page }) => {
  await open(page, { classes: true, note: 'Rolled a coil pot with help.' });
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Approve card', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen to edit', exact: true })).toBeVisible({ timeout: 3000 });
  await page.evaluate(id => { const f = window.__coachFixture; const c = f.classes.find(x => x.id === id)!; f.attendance[id] = { '00000000-0000-0000-0000-000000000021': 'absent' } as never; c.attendance_revision += 1; }, PAST);
  // No reload (a reload would rebuild the fixture and lose both the approval and the change): leave the profile and come back inside the app.
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Ria', exact: true }).click();
  await expect(page.getByText(WITHDRAWN)).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible();
  await expect(page.getByText(/^Approved\./)).toHaveCount(0);
});
blockedTest('P44', 'S-27 B7 a month with nothing recorded cannot be approved: "There is nothing recorded to share yet."', 'V7', async ({ page }) => {
  await open(page, { classes: false });
  await expect(page.getByRole('button', { name: 'Approve card', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Approve card', exact: true }).click();
  await expect(page.getByText(NOTHING_TO_SHARE)).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/^Approved\./)).toHaveCount(0);
});
blockedTest('P44', 'S-27 B8 boundary on the card page: two facts (one class and one note) are not thin, so the thin sentence is absent while the card still shows', 'V7', async ({ page }) => {
  await open(page, { classes: true, note: 'Rolled a coil pot with help.' });
  await expect(page.getByText('This card compares no child with another.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Rolled a coil pot with help.', { exact: false })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(THIN_V4)).toHaveCount(0);
});
