// S-16 My Week: private lesson clash and travel warning (CP-N1). Browser journey on the Today screen's My Week card (coach screens).
// Prototype v4 view `myweek`: sub "Only you see this. From other academies it shows time and place only: no children or fees.";
// notes "Clash: overlaps <place>." and "Only <n> minutes to reach the next place." (gap under 30 and places differ); section "Add your own slot"
// with "Where or what" and "Add to My Week"; the product card is headed "My week" (the prototype heading is "My Week").
// Fictional data; fixture backend (e2e/support/backend.ts) plus classes pushed into window.__coachFixture. No edit to the shared fixture.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

const BATCH = '00000000-0000-0000-0000-000000000031';
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const ist = (hhmm: string) => new Date(`${TODAY}T${hhmm}:00+05:30`).toISOString();
type Cls = { id: string; start: string; end: string; room: string; status?: string };

async function openWeek(page: Page, classes: Cls[], opts: { failSessions?: boolean } = {}) {
  await page.clock.setFixedTime(new Date(`${TODAY}T06:00:00+05:30`)); // classes sit at 17:00 IST: pin the page clock before them so the suite does not depend on the hour it runs
  await backend(page, { academy: true });
  await page.addInitScript(({ classes, batch, failSessions }) => {
    const f = (window as any).__coachFixture;
    f.roster.batches.push({ id: batch, name: 'Clay Saturday', room: 'Fictional Arts studio', monthly_fee_paise: 250000, archived_at: null });
    f.roster.students.push({ id: '00000000-0000-0000-0000-000000000021', name: 'Fictional Ria', age_years: 6, archived_at: null });
    f.classes.push(...classes.map((c: any) => ({ id: c.id, batch_id: batch, starts_at: c.start, ends_at: c.end, room: c.room, status: c.status ?? 'scheduled', attendance_revision: 0 })));
    if (failSessions) (window as any).__failTables = ['class_sessions'];
  }, { classes: classes.map(c => ({ ...c, start: ist(c.start), end: ist(c.end) })), batch: BATCH, failSessions: !!opts.failSessions });
  await login(page);
  await expect(page.getByRole('heading', { name: 'My week' })).toBeVisible({ timeout: 15000 }); // first paint after login is slow on a loaded CI runner
}
const items = (page: Page) => page.getByTestId('week-item');

test('S-16 B1 the week lists today\'s batch with its time and academy, and no child or fee text', async ({ page }) => {
  await openWeek(page, [{ id: 'c1', start: '17:00', end: '18:00', room: 'Fictional Arts studio' }]);
  await expect(items(page)).toHaveCount(1);
  await expect(items(page).first()).toHaveText(/^17:00 · Clay Saturday · Fictional Test Academy$/);
  await expect(items(page).filter({ hasText: /Ria|₹|2,?500|fee/i })).toHaveCount(0);
  await expect(page.getByText(/Clash|clashes|minutes to reach/)).toHaveCount(0);
});

test('S-16 B2 a cancelled class never reads as a clash and is marked cancelled', async ({ page }) => {
  await openWeek(page, [{ id: 'c1', start: '17:00', end: '18:00', room: 'A', status: 'cancelled' }, { id: 'c2', start: '17:30', end: '18:00', room: 'B' }]);
  await expect(items(page)).toHaveCount(2);
  await expect(items(page).first()).toContainText('cancelled');
  await expect(items(page).last()).not.toContainText('cancelled');
  await expect(page.getByText(/Clash|clashes/)).toHaveCount(0);
});

test('S-16 B3 a failed academy is named and the week never reads as empty', async ({ page }) => {
  await openWeek(page, [], { failSessions: true });
  await expect(page.getByText('Could not load: Fictional Test Academy. The rest of your week is shown.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByText('No classes this week.')).toHaveCount(0);
});

test('S-16 B4 no classes at all shows the exact empty message and no warning', async ({ page }) => {
  await openWeek(page, []);
  await expect(page.getByText('No classes this week.', { exact: true })).toBeVisible();
  await expect(page.getByText(/Clash|minutes to reach/)).toHaveCount(0);
});

blockedTest('P42', 'S-16 B5 a private lesson 17:30-18:00 over the 17:00-18:00 batch is added and both are marked "Clash: overlaps <place>."', 'V4', async ({ page }) => {
  await openWeek(page, [{ id: 'c1', start: '17:00', end: '18:00', room: 'Fictional Arts studio' }]);
  await expect(page.getByText('Add your own slot', { exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByLabel('Start').fill('17:30'); await page.getByLabel('End').fill('18:00');
  await page.getByLabel('Where or what').fill('Fictional home visit');
  await page.getByRole('button', { name: 'Add to My Week', exact: true }).click();
  await expect(page.getByText('Clash: overlaps Fictional home visit.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Clash: overlaps Fictional Arts studio.')).toBeVisible({ timeout: 3000 });
});

blockedTest('P42', 'S-16 B6 two places 20 minutes apart show "Only 20 minutes to reach the next place."', 'V4', async ({ page }) => {
  await openWeek(page, [{ id: 'c1', start: '17:00', end: '18:00', room: 'Fictional Arts studio' }, { id: 'c2', start: '18:20', end: '19:00', room: 'Fictional Sports ground' }]);
  await expect(items(page)).toHaveCount(2);
  await expect(page.getByText('Only 20 minutes to reach the next place.', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/Only \d+ minutes to reach/)).toHaveCount(1);
  await expect(page.getByText(/Clash:/)).toHaveCount(0);
});

blockedTest('P42', 'S-16 B7 boundary: a 29 minute gap warns, exactly 30 minutes does not', 'V4', async ({ page }) => {
  await openWeek(page, [{ id: 'c1', start: '17:00', end: '18:00', room: 'Fictional Arts studio' }, { id: 'c2', start: '18:29', end: '19:00', room: 'Fictional Sports ground' }, { id: 'c3', start: '19:30', end: '20:00', room: 'Fictional Third hall' }]);
  await expect(items(page)).toHaveCount(3);
  await expect(page.getByText('Only 29 minutes to reach the next place.', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Only 30 minutes to reach the next place.')).toHaveCount(0);
  await expect(page.getByText(/Only \d+ minutes to reach/)).toHaveCount(1);
});

blockedTest('P42', 'S-16 B8 the screen states the privacy rule for other academies', 'V4', async ({ page }) => {
  await openWeek(page, []);
  await expect(page.getByText('Only you see this. From other academies it shows time and place only: no children or fees.', { exact: true })).toBeVisible({ timeout: 3000 });
});
