// V4+ journey 197-L302 (requirement 3.02): a verified coach with an empty page opens Today and gets ONE automatic private draft
// (exactly 1 save, 0 publish); a coach who already typed her own page text gets no write. Fictional data, stubbed network.
import { expect, test } from '@playwright/test';
import { seedCoach, signIn, type Coach } from './fixtures/coaches';
import { EMPTY_PAGE, storedStubPage, stubCoachPage, stubKinds } from './fixtures/pageStub';

test.describe.configure({ timeout: 90_000 });
// One sketching batch so the persona is the drawing pack's sketching speciality (the founder row's "Drawing (sketching)").
const ANANYA: Coach = { key: 'ananya', displayName: 'Ananya Rao', batches: [{ id: '00000000-0000-0000-0000-000000000312', name: 'Fictional Sketching 5 PM', slots: [1, 3, 5].map(weekday => ({ weekday, start: '17:00' })) }] };
const OWN = { activity: 'My own fictional art club', about: 'Fictional text the coach typed herself, kept exactly as written.', age_group: '8 to 10', area: 'Sample Lane', price_note: '' };

test('197-L302 empty page (RPC not deployed yet): Today falls back to the old read-then-save and creates exactly one private draft', async ({ page }, info) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page, EMPTY_PAGE, { draftRpc: 'absent' });
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await stubKinds(page)).filter(k => k === 'save_coach_page').length, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(1500); // a late second write would show here
  const kinds = await stubKinds(page);
  expect(kinds.filter(k => k === 'save_coach_page')).toHaveLength(1);
  expect(kinds.filter(k => k === 'publish_coach_page')).toHaveLength(0);
  const saved = await storedStubPage(page);
  expect(saved.status).toBe('off'); // private, not shared
  expect(saved.values.activity).toBe('Drawing (sketching)');
  expect(saved.values.about.length).toBeGreaterThan(10);
  expect([saved.values.area, saved.values.price_note, saved.values.age_group]).toEqual(['', '', '']); // facts are never invented
  // The Class Page section shows the draft, not shared and with no link.
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByText('My Class Page', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Coach page for parents', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  await expect(page.getByTestId('coach-page-link')).toHaveCount(0);
  await info.attach('197-L302--private-draft', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('197-L302 failure case: a page the coach already wrote gets no write and her text is unchanged', async ({ page }, info) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page, { status: 'off', values: OWN }, { draftRpc: 'absent' });
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await stubKinds(page)).includes('get_my_coach_page'), { timeout: 15_000 }).toBe(true); // the read happened
  await page.waitForTimeout(1500);
  const kinds = await stubKinds(page);
  expect(kinds.filter(k => k === 'save_coach_page' || k === 'publish_coach_page')).toEqual([]);
  expect((await storedStubPage(page)).values).toEqual(OWN);
  await info.attach('197-L302--own-text-untouched', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('3.02 residual, empty page with the atomic RPC: the server creates exactly ONE private draft (a repeat call is a no-op); no save, no publish', async ({ page }, info) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page);
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await stubKinds(page)).filter(k => k === 'ensure_coach_page_draft (created)').length, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(1500); // Today may call again; the server makes any repeat a no-op, so still exactly one creation
  const kinds = await stubKinds(page);
  expect(kinds.filter(k => k === 'ensure_coach_page_draft (created)')).toHaveLength(1);
  expect(kinds.filter(k => k === 'save_coach_page' || k === 'publish_coach_page')).toEqual([]); // (other Today parts still read the page; the draft itself needs no read)
  const saved = await storedStubPage(page);
  expect(saved.status).toBe('off'); expect(saved.values.activity).toBe('Drawing (sketching)');
  expect([saved.values.area, saved.values.price_note, saved.values.age_group]).toEqual(['', '', '']);
  await info.attach('3.02-atomic-private-draft', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('3.02 residual, a page the coach already wrote with the atomic RPC: nothing changes', async ({ page }) => {
  await seedCoach(page, ANANYA); await stubCoachPage(page, { status: 'off', values: OWN });
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => (await stubKinds(page)).includes('ensure_coach_page_draft'), { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(1500);
  expect((await stubKinds(page)).filter(k => k === 'save_coach_page' || k === 'publish_coach_page')).toEqual([]);
  expect((await storedStubPage(page)).values).toEqual(OWN);
});
