// S-37 browser leg (CP-H4). Prototype v4 view `checkins`: heading "Worth a kind check-in", sub "Only a fact: missed the last 2 recorded classes. ...",
// card per child with the fixed fact message, buttons "Send in Parent Plus" and "Dismiss", empty "Nothing to check.".
// Fixture: batch "Fictional Clay Saturday", 4 recorded classes (28, 21, 14 and 7 days ago); Aarav absent in the last two, Kiara absent only in the last, Dev present throughout.
// Fictional data; fixture backend (e2e/support/backend.ts). The Today screen does not mount the check-in card yet (P42), so those journeys are blocked.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage } from './_blocked-page';

const BATCH = '00000000-0000-0000-0000-000000000031';
const sid = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;
const cid = (n: number) => `00000000-0000-0000-0000-0000000005${String(n).padStart(2, '0')}`;
const NAMES = ['Fictional Aarav', 'Fictional Kiara', 'Fictional Dev'];
// status per child for the four classes, oldest to newest
type Grid = Record<string, ('present' | 'absent' | 'excused')[]>;
const MISSED_TWO: Grid = { s1: ['present', 'present', 'absent', 'absent'], s2: ['present', 'present', 'present', 'absent'], s3: ['present', 'present', 'present', 'present'] };
const SPLIT: Grid = { s1: ['present', 'present', 'absent', 'present'], s2: ['present', 'present', 'present', 'absent'], s3: ['present', 'present', 'present', 'present'] };

async function openToday(page: Page, grid: Grid) {
  await page.addInitScript(({ grid, names, batch }) => {
    const pad = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;
    const cl = (n: number) => `00000000-0000-0000-0000-0000000005${String(n).padStart(2, '0')}`;
    if (sessionStorage.getItem('__fictional_roster')) return;
    const keys = ['s1', 's2', 's3'];
    sessionStorage.setItem('__fictional_roster', JSON.stringify({
      students: names.map((n: string, i: number) => ({ id: pad(i + 1), name: n, age_years: 6, archived_at: null })), contacts: [],
      batches: [{ id: batch, name: 'Fictional Clay Saturday', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
      enrolments: names.map((_: string, i: number) => ({ id: `00000000-0000-0000-0000-0000000004${String(i + 1).padStart(2, '0')}`, student_id: pad(i + 1), batch_id: batch, starts_on: '2020-01-01', ends_on: null })),
    }));
    const day = 86_400_000, classes: unknown[] = [], attendance: Record<string, Record<string, string>> = {};
    [28, 21, 14, 7].forEach((ago, i) => {
      const start = new Date(Date.now() - ago * day); start.setUTCHours(11, 30, 0, 0);
      classes.push({ id: cl(i + 1), batch_id: batch, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + 3_600_000).toISOString(), room: 'Room 1', status: 'completed', attendance_revision: 1 });
      attendance[cl(i + 1)] = Object.fromEntries(keys.map((k, n) => [pad(n + 1), grid[k][i]]));
    });
    sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes, attendance }));
  }, { grid, names: NAMES, batch: BATCH });
  await backend(page, { academy: true });
  await login(page);
}
void sid; void cid;
const heading = (page: Page) => page.getByRole('heading', { name: 'Worth a kind check-in', exact: true });

test('S-37 T1 Today shows one card "Worth a kind check-in" for Fictional Aarav only (absent in the last two recorded classes)', async ({ page }) => {
  await openToday(page, MISSED_TWO);
  await expect(heading(page)).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Fictional Aarav · Fictional Clay Saturday')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/Fictional Kiara ·/)).toHaveCount(0);
  await expect(page.getByText(/Fictional Dev ·/)).toHaveCount(0);
});
test('S-37 T2 the card carries the fixed fact sub line and the message with no prediction, deadline or comparison', async ({ page }) => {
  await openToday(page, MISSED_TWO);
  await expect(page.getByText('Only a fact: missed the last 2 recorded classes. The app does not guess why or who will leave. Only you see this.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/we missed Fictional Aarav in the last two Fictional Clay Saturday classes\. Hope all is well\. No reply needed if you are busy\./)).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('This check-in names a child, so it stays inside the app and is not sent by WhatsApp. Send it from Messages.')).toBeVisible({ timeout: 3000 });
  expect(await page.locator('body').innerText()).not.toMatch(/\b(likely|probably|drop out|quit|deadline|other children)\b/i);
});
blockedPage('P42', 'S-37 T3 the card offers "Send in Parent Plus" (in the app) and no WhatsApp link or button', 'V4', async page => {
  await openToday(page, MISSED_TWO);
  await expect(page.getByRole('button', { name: 'Send in Parent Plus', exact: true })).toBeVisible({ timeout: 3000 });
  expect(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0);
  await expect(page.getByRole('button', { name: /whatsapp/i })).toHaveCount(0);
});
test('S-37 T4 Dismiss hides the card and it stays hidden after a reload for the same pair of classes', async ({ page }) => {
  await openToday(page, MISSED_TWO);
  await expect(heading(page)).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Dismiss for Fictional Aarav', exact: true }).click({ timeout: 3000 });
  await expect(heading(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Schedule', exact: true })).toBeVisible();
  await expect(heading(page)).toHaveCount(0);
  await expect(page.getByText(/Fictional Aarav · Fictional Clay Saturday/)).toHaveCount(0);
});
// Boundary: absent, present, absent is not "the last two"; excused is not absent. Aarav's own card is the positive anchor so this cannot pass on an empty screen.
test('S-37 N1 absent-present-absent (Dev) and absent-then-excused (Kiara) give no card while Aarav (absent twice in a row) does', async ({ page }) => {
  await openToday(page, { s1: MISSED_TWO.s1, s2: ['present', 'present', 'absent', 'excused'], s3: ['present', 'absent', 'present', 'absent'] });
  await expect(page.getByText('Fictional Aarav · Fictional Clay Saturday')).toBeVisible();
  await expect(page.getByText(/Fictional Kiara ·/)).toHaveCount(0);
  await expect(page.getByText(/Fictional Dev ·/)).toHaveCount(0);
});
test('S-37 N2 with only one missed class in the last two (absent, present) the Today screen shows no check-in card and no WhatsApp link', async ({ page }) => {
  await openToday(page, SPLIT);
  await expect(page.getByRole('tab', { name: 'Schedule', exact: true })).toBeVisible();
  await expect(heading(page)).toHaveCount(0);
  await expect(page.getByText(/we missed Fictional/)).toHaveCount(0);
  expect(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0);
});
