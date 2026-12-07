// Q2 (QA lane, Coach V1-V4): real-browser end-to-end journeys of Coach Plus V1-V4 against the
// deployed bundle (PLAYWRIGHT_BASE_URL = Vercel preview of MM/development) or the local web build.
// Sign-in -> Today -> Schedule (classes) -> attendance -> voice feedback, plus one failure case each.
// Transport: the existing fictional fixture backend (e2e/support/backend.ts); no request reaches a real
// service and only fictional names are used. Oracle: docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html.
// Screenshots: <test_id>--<step>.png under QA_Q2_SCREENSHOT_DIR (default qa-results/q2-coach-v1-v4/screenshots).
import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { backend, login } from '../support/backend';
import { KIDS, fixtureState, mark, openAttendance, saveButton } from '../../testing/v4/e2e/classday-support';
import { openSpeak } from '../../testing/v4/e2e/voiceStub';

const DIR = process.env.QA_Q2_SCREENSHOT_DIR || 'qa-results/q2-coach-v1-v4/screenshots';
const shot = (page: Page, id: string, step: string) => page.screenshot({ path: join(DIR, `${id}--${step}.png`), fullPage: true });
const VOICE = join(__dirname, '..', 'fixtures', 'voice-sample.wav');
const [AARAV, KIARA, RIA] = KIDS.map(k => k.name);

test('Q2-V1-001 coach signs in and lands on Today', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toHaveAttribute('aria-selected', 'true');
  await shot(page, 'Q2-V1-001', '01-today');
});

test('Q2-V1-002 wrong password shows a plain message and stays on sign-in', async ({ page }) => {
  await backend(page, { academy: true, failLogin: true });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('wrong-fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toHaveCount(0);
  await expect(page.getByText(/invalid_credentials|AuthApiError/)).toHaveCount(0);
  await shot(page, 'Q2-V1-002', '01-signin-error');
});

test('Q2-V3-001 Schedule lists today\'s class and opens attendance with nobody pre-marked', async ({ page }) => {
  await openAttendance(page);
  for (const k of [AARAV, KIARA, RIA]) await expect(page.getByRole('radio', { name: `${k}: present`, exact: true })).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByText('0/3 marked')).toBeVisible();
  await shot(page, 'Q2-V3-001', '01-attendance-open');
});

test('Q2-V3-002 coach marks all three and saves once; the saved state is shown', async ({ page }) => {
  await openAttendance(page);
  await mark(page, AARAV, 'present'); await mark(page, KIARA, 'late'); await mark(page, RIA, 'absent');
  await shot(page, 'Q2-V3-002', '01-marked');
  await saveButton(page).click();
  await expect(page.getByText(/Attendance saved to your class/).first()).toBeVisible();
  expect(await fixtureState(page)).toMatchObject({ revision: 1, saveCalls: 1 });
  await shot(page, 'Q2-V3-002', '02-saved');
});

test('Q2-V3-003 saving with children unmarked saves nothing and names them', async ({ page }) => {
  await openAttendance(page);
  await mark(page, RIA, 'present'); await saveButton(page).click();
  await expect(page.getByText('Not marked: Fictional Aarav, Fictional Kiara', { exact: false })).toBeVisible();
  expect(await fixtureState(page)).toMatchObject({ revision: 0, saveCalls: 0 });
  await shot(page, 'Q2-V3-003', '01-unmarked-refused');
});

test('Q2-V2-001 voice feedback: record, review one note per child, send in-app only', async ({ page }) => {
  await openSpeak(page, { scenario: 'p1' });
  await shot(page, 'Q2-V2-001', '01-speak');
  await page.getByLabel('Upload a recording').setInputFiles(VOICE);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  for (const n of ['Ria', 'Aarav', 'Kiara', 'Vihaan']) await expect(page.getByRole('textbox', { name: `Note for ${n}`, exact: true })).toBeVisible();
  await shot(page, 'Q2-V2-001', '02-review');
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
  await shot(page, 'Q2-V2-001', '03-sent');
});
