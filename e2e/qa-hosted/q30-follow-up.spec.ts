import { expect, test } from '@playwright/test';
import { backend, login } from '../support/backend';

test('coach-v3-schedule-post-Q7-010 reminder fits the mobile Schedule viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-06T05:00:00.000Z'));
  await backend(page, { academy: true, readyClass: true });
  await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  const action = page.getByRole('button', { name: /Remind families about Fictional Clay Class/ });
  await expect(action).toBeVisible();
  const right = await action.evaluate((button) => button.getBoundingClientRect().right);
  test.fail(true, 'QA-DEF-1703: the Schedule reminder extends beyond the mobile viewport');
  expect(right).toBeLessThanOrEqual(390);
});

test('DEBT-21 Parent signup explains the active pre-launch flow', async ({ page }) => {
  await page.goto('/parent/signup');
  await expect(page.getByRole('heading', { name: 'More time for the little things.' })).toBeVisible();
  test.fail(true, 'Parent signup still tells families to verify their email while confirmation is disabled');
  await expect(page.getByText(/verify your email/i)).toHaveCount(0, { timeout: 1000 });
});
