// P280: students added before any class are grouped into it (finding 9); a saved week is not offered for editing again (finding 22).
import { expect, test } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { stableId } from '../../src/v6/week/save';
import { SUBJECTS, button, fixtures } from './week-support';

test('students with no class are put in the class the coach describes, and the snapshot still shows the week', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('__fictional_roster', JSON.stringify({ contacts: [], batches: [], enrolments: [],
    students: ['Fictional Mira', 'Fictional Kabir'].map((name, i) => ({ id: `00000000-0000-0000-0000-00000000002${i}`, name, age_years: 6, archived_at: null })) })));
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await fixtures(page, SUBJECTS[0]);
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
  await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill('Mon 4pm Art'); await button(page, 'Read my schedule').click();
  await button(page, 'Confirm my week').click();
  await expect(page.getByText('2 students added to Art.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__coachFixture.roster.enrolments.length)).toBe(2);
  await page.getByRole('button', { name: /^Your profile is ready/ }).click({ timeout: 10_000 });
  await button(page, 'Batches').click(); // the week was cleared from 'Your week', yet the snapshot still knows it
  await expect(page.getByText(/4 PM/).first()).toBeVisible();
});

test('opening the app adds the weeks that are missing, and nothing when eight weeks are ahead', async ({ page }) => {
  const batch = '00000000-0000-0000-0000-000000000031', day = 86_400_000;
  // A weekly Art class at 4 PM India time whose last written date is a week ago, as after eight weeks away.
  const dates = [3, 2, 1].map(k => new Date(Date.now() + 5.5 * 3_600_000 - k * 7 * day).toISOString().slice(0, 10));
  const classes = dates.map(d => ({ id: stableId('academy-test', 'class', batch, d, '16:00'), batch_id: batch, starts_at: `${d}T10:30:00.000Z`, ends_at: `${d}T11:30:00.000Z`, room: '', status: 'scheduled', attendance_revision: 0 }));
  await page.addInitScript(({ batch, classes }) => {
    if (sessionStorage.getItem('__fictional_classes')) return;
    sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes, attendance: {} }));
    sessionStorage.setItem('__fictional_roster', JSON.stringify({ students: [], contacts: [], enrolments: [], batches: [{ id: batch, name: 'Art', room: '', monthly_fee_paise: 0, archived_at: null }] }));
  }, { batch, classes });
  await backend(page, { academy: true, onboardingStep: 'done' }); await fixtures(page, SUBJECTS[0]);
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  const saved = () => page.evaluate(() => (window as any).__v6.saves.length);
  await expect.poll(saved, { timeout: 15_000 }).toBeGreaterThanOrEqual(6); // eight weekly dates, less any holiday
  const first = await saved(); expect(first).toBeLessThanOrEqual(9);
  await page.reload(); await page.waitForTimeout(2500); expect(await saved()).toBe(0);
});
