// P280: students added before any class are grouped into it (finding 9); a saved week is not offered for editing again (finding 22).
import { expect, test } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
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
