import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

// Parent attendance is deliberately disabled in production builds. Its full
// feature contract is exercised in the local flag-enabled E2E environment.
async function loginParent(page: Page) {
  await page.goto('/parent');
  await expect(page.getByText('YOUR FAMILY WORKSPACE', { exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Good evening, Fictional', exact: true })).toBeVisible();
}

test('PA-PROD-01 parent attendance feature remains hidden in the production build', async ({ page }) => {
  await parentBackend(page);
  await page.addInitScript(() => {
    (window as any).__parentAttendanceReads = [];
    const original = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.includes('/get_parent_attendance_sessions')) {
        (window as any).__parentAttendanceReads.push(raw);
      }
      return original(input, init);
    };
  });
  await loginParent(page);
  await expect(page.getByRole('heading', { name: 'Class attendance', exact: true })).toHaveCount(0);
  await expect(page.getByText('No class today', { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__parentAttendanceReads.length)).toBe(0);
});
