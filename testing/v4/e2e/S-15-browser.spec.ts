// S-15 Repeating schedule preview, skip holidays and existing classes, idempotent retry (CP-D2, REQUIREMENTS 5.1-F2). Browser journey, coach screens.
// Prototype v4 view `repeat`: "Repeating schedule", "Preview first. Retrying creates no duplicates.", "<n> classes to create",
// empty "Nothing new: they already exist or fall on holidays.", buttons "Preview dates" / "Create these classes".
// Product copy accepted in testing/v4/scenarios/S-15-*.md: "Preview repeating classes", "<n> classes will be created", "Skipped: <date> (...)", "Create <n> classes".
// Fictional data; fixture backend (e2e/support/backend.ts) plus own fetch wrapper for the coach's own holiday. No edit to the shared fixture.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedPage } from './_blocked-page';

const SIX = ['2026-12-05', '2026-12-19', '2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23'];
const SIX_STARTS = SIX.map(d => new Date(`${d}T17:00:00+05:30`).toISOString());
const BATCH = '00000000-0000-0000-0000-000000000031';
const rpcSaves = (page: Page) => page.evaluate(() => (window as any).__coachFixture.calls.filter((c: string) => c.endsWith('/rpc/save_class_session')).length as number);
const startsOf = (page: Page) => page.evaluate((b: string) => (window as any).__coachFixture.classes.filter((c: any) => c.batch_id === b).map((c: any) => new Date(c.starts_at).toISOString()).sort() as string[], BATCH);

async function openRepeat(page: Page) {
  // Fixed clock before the first class so the dates are in the future whenever the suite runs.
  await page.clock.setFixedTime(new Date('2026-12-01T04:00:00+05:30'));
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript(() => {
    // One existing class for the batch on Sat 2026-12-12 17:00 India time, and the coach's own holiday on 2026-12-26.
    (window as any).__coachFixture.classes.push({ id: '00000000-0000-0000-0000-0000000000a1', batch_id: '00000000-0000-0000-0000-000000000031', starts_at: '2026-12-12T11:30:00.000Z', ends_at: '2026-12-12T12:30:00.000Z', room: 'Room 1', status: 'scheduled', attendance_revision: 0 });
    const prev = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, u = new URL(raw, location.origin);
      if (u.hostname.endsWith('.supabase.co') && u.pathname.endsWith('/academy_holidays')) return new Response(JSON.stringify([{ id: 'h1', on_date: '2026-12-26', name: 'Fictional studio closed' }]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      return prev(input, init);
    };
  });
  await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: 'Repeating schedule', exact: true }).click();
  await page.locator('select[aria-label="Batch for the repeating schedule"]').selectOption({ label: 'Fictional Clay Class' });
  await page.getByRole('button', { name: 'Repeat a class weekly', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Repeat a class weekly' })).toBeVisible();
}
async function fill(page: Page, v: { date?: string; start?: string; end?: string; weeks?: string }) {
  await page.getByLabel('First class date').fill(v.date ?? '2026-12-05');
  await page.getByLabel('Start time').fill(v.start ?? '17:00');
  await page.getByLabel('End time').fill(v.end ?? '18:00');
  await page.getByLabel('Number of weeks').fill(v.weeks ?? '8');
}
const preview = (page: Page) => page.getByRole('button', { name: 'Preview repeating classes', exact: true }).click();

test('S-15 T1 preview lists the six dates, names the two skipped dates, and saves nothing', async ({ page }) => {
  await openRepeat(page); await fill(page, {});
  await expect(page.getByText(/classes? will be created/)).toHaveCount(0); // nothing is listed before Preview is tapped
  await preview(page);
  await expect(page.getByText('6 classes will be created', { exact: true })).toBeVisible();
  for (const d of ['2026-12-12', '2026-12-26']) await expect(page.getByText(`${d} · 17:00 to 18:00`, { exact: true })).toHaveCount(0); // skipped dates are not offered
  await expect(page.getByText(/^20\d\d-\d\d-\d\d · 17:00 to 18:00$/)).toHaveCount(6);
  for (const d of SIX) await expect(page.getByText(`${d} · 17:00 to 18:00`, { exact: true })).toBeVisible();
  await expect(page.getByText('Skipped: 2026-12-12 (already scheduled)', { exact: true })).toBeVisible();
  await expect(page.getByText('Skipped: 2026-12-26 (holiday, Marked as a holiday.)', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create 6 classes', exact: true })).toBeVisible();
  expect(await rpcSaves(page)).toBe(0);
  expect((await startsOf(page)).filter(s => s > '2026-12-02')).toEqual(['2026-12-12T11:30:00.000Z']);
});

test('S-15 T2 Create saves exactly the six classes at 17:00 India time and tells the coach', async ({ page }) => {
  await openRepeat(page); await fill(page, {}); await preview(page);
  await page.getByRole('button', { name: 'Create 6 classes', exact: true }).click();
  await expect(page.getByText('6 classes created in Fictional Clay Class.', { exact: true })).toBeVisible();
  expect(await rpcSaves(page)).toBe(6);
  const starts = (await startsOf(page)).filter(s => s > '2026-12-02');
  expect(starts).toEqual([...SIX_STARTS, '2026-12-12T11:30:00.000Z'].sort());
  expect(new Set(starts).size).toBe(7);
  const ends = await page.evaluate((b: string) => (window as any).__coachFixture.classes.filter((c: any) => c.batch_id === b && c.id !== '00000000-0000-0000-0000-0000000000a1').map((c: any) => new Date(c.ends_at).toISOString()).sort() as string[], BATCH);
  expect(ends.filter(e => e > '2026-12-02')).toEqual(SIX.map(d => new Date(`${d}T18:00:00+05:30`).toISOString()));
});

test('S-15 T3 a lost save then a retry creates each class once: the second preview offers only what is missing', async ({ page }) => {
  await openRepeat(page); await fill(page, { weeks: '3' }); await preview(page);
  await expect(page.getByText('2 classes will be created', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__coachFixture.failClass = true; });
  await page.getByRole('button', { name: 'Create 2 classes', exact: true }).click();
  await expect(page.getByText(/^0 classes created in Fictional Clay Class\. 2 could not be saved/)).toBeVisible();
  await expect(page.getByText(/classes? created in Fictional Clay Class\.$/)).toHaveCount(0);
  await expect(page.getByText(/Preview again to add only the missing ones\./)).toBeVisible();
  expect((await startsOf(page)).filter(s => s > '2026-12-02')).toEqual(['2026-12-12T11:30:00.000Z']);
  await page.evaluate(() => { (window as any).__coachFixture.failClass = false; });
  await preview(page);
  await expect(page.getByText('2 classes will be created', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Create 2 classes', exact: true }).click();
  await expect(page.getByText('2 classes created in Fictional Clay Class.', { exact: true })).toBeVisible();
  const after = (await startsOf(page)).filter(s => s > '2026-12-02');
  expect(after).toEqual([SIX_STARTS[0], '2026-12-12T11:30:00.000Z', SIX_STARTS[1]].sort());
  // A third preview finds nothing left to add: no date is ever saved twice.
  await preview(page);
  await expect(page.getByText('No classes to create', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Create \d+ class/ })).toHaveCount(0);
  expect(await rpcSaves(page)).toBe(4); // 2 failed attempts + 2 successful saves; nothing after the third preview
});

test('S-15 T4 changing any rule input hides the old list and Create until Preview is tapped again', async ({ page }) => {
  await openRepeat(page); await fill(page, {}); await preview(page);
  await expect(page.getByRole('button', { name: 'Create 6 classes', exact: true })).toBeVisible();
  await page.getByLabel('Number of weeks').fill('4');
  await expect(page.getByRole('button', { name: 'Create 6 classes', exact: true })).toHaveCount(0);
  await expect(page.getByText('6 classes will be created')).toHaveCount(0);
  await expect(page.getByText(/^Skipped: /)).toHaveCount(0);
  await preview(page);
  await expect(page.getByText('2 classes will be created', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create 2 classes', exact: true })).toBeVisible();
  // Changing the start time is also a rule change.
  await page.getByLabel('Start time').fill('16:00');
  await expect(page.getByRole('button', { name: 'Create 2 classes', exact: true })).toHaveCount(0);
  expect(await rpcSaves(page)).toBe(0);
});

test('S-15 T5 boundary: 0, 13 and 2.5 weeks are refused with a message and nothing is planned or created', async ({ page }) => {
  await openRepeat(page);
  for (const w of ['0', '13', '2.5', '-1']) {
    await fill(page, { weeks: w }); await preview(page);
    await expect(page.getByText('Choose between 1 and 12 weeks.', { exact: true })).toBeVisible();
    await expect(page.getByText(/classes? will be created/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Create \d+ class/ })).toHaveCount(0);
  }
  await fill(page, { weeks: '1' }); await preview(page);
  await expect(page.getByText('1 class will be created', { exact: true })).toBeVisible();
  await expect(page.getByText('Choose between 1 and 12 weeks.')).toHaveCount(0);
  await fill(page, { weeks: '12' }); await preview(page);
  await expect(page.getByText('10 classes will be created', { exact: true })).toBeVisible(); // 12 weeks from 12-05 minus 12-12 existing and 12-26 holiday
  await expect(page.getByText('Choose between 1 and 12 weeks.')).toHaveCount(0);
  await fill(page, { weeks: '1', end: '17:00' }); await preview(page);
  await expect(page.getByText('Class end must be after its start.', { exact: true })).toBeVisible();
  expect(await rpcSaves(page)).toBe(0);
});

test('S-15 T6 offline: when existing classes cannot be read nothing is created and the coach is told', async ({ page }) => {
  await openRepeat(page); await fill(page, {});
  await page.evaluate(() => { (window as any).__failTables = ['class_sessions']; });
  await preview(page);
  await expect(page.getByText('Could not check existing classes. Nothing was created.', { exact: true })).toBeVisible();
  await expect(page.getByText(/classes? will be created/)).toHaveCount(0);
  expect((await startsOf(page)).filter(s => s > '2026-12-02')).toEqual(['2026-12-12T11:30:00.000Z']);
  await expect(page.getByRole('button', { name: /^Create \d+ class/ })).toHaveCount(0);
  expect(await rpcSaves(page)).toBe(0);
});

test('S-15 T7 two quick taps on Create save each class once', async ({ page }) => {
  await openRepeat(page); await fill(page, {}); await preview(page);
  await page.getByRole('button', { name: 'Create 6 classes', exact: true }).dblclick();
  await expect(page.getByText('6 classes created in Fictional Clay Class.', { exact: true })).toBeVisible();
  expect(await rpcSaves(page)).toBe(6);
  expect(new Set(await startsOf(page)).size).toBe((await startsOf(page)).length);
});

blockedPage('P42', 'S-15 T8 prototype copy: a preview with nothing new says "Nothing new: they already exist or fall on holidays." and the button reads "Preview dates"', 'V4', async page => {
  await openRepeat(page); await fill(page, { weeks: '1', date: '2026-12-12' });
  await expect(page.getByRole('button', { name: 'Preview dates', exact: true }), 'prototype v4 names the button "Preview dates"').toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Preview dates', exact: true }).click({ timeout: 3000 });
  await expect(page.getByText('Nothing new: they already exist or fall on holidays.', { exact: true })).toBeVisible({ timeout: 3000 });
});
