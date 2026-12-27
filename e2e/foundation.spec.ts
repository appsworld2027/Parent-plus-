import { expect, test } from '@playwright/test';

// QA-DEF-2907: the diagnostic controls are a dev-only route (?devtools=1); coaches never see them on Support and safety.
test.beforeEach(async ({ page }) => {
  await page.goto('/?devtools=1');
  await page.getByRole('button', { name: 'Explore interface preview', exact: true }).click();
});

test('native component shell supports all five destinations without fake records', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /Good (morning|afternoon|evening)/ })).toBeVisible();
  for (const name of ['Schedule', 'Post', 'Students', 'Fees']) {
    await page.getByRole('tab', { name: name === 'Post' ? 'Collect Feedback' : name, exact: true }).click();
    await expect(page.getByText('Coming in the next modules', { exact: true })).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  await expect(page.getByTestId('home-date')).toBeVisible(); // FB18 B: greeting is first-visit only
});

test('error report stays safe, can be cleared, and app remains usable', async ({ page }) => {
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await expect(page.getByText('Not verified', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Run safe error check', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Reference: PP-');
  await expect(page.getByTestId('diagnostic-report')).toContainText('CONTROLLED_FAILURE');
  await expect(page.getByTestId('diagnostic-report')).not.toContainText('supabase.co');
  await expect(page.getByTestId('diagnostic-report')).not.toContainText('sb_publishable_');
  await page.getByRole('button', { name: 'Clear local diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toHaveCount(0);
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('"events": []');
});

test('screen error boundary recovers and preserves only a sanitized error code', async ({ page }) => {
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await page.getByRole('button', { name: 'Test screen recovery', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Let’s reopen this screen' })).toBeVisible();
  await expect(page.getByText(/Error reference: PP-/)).toBeVisible();
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByTestId('home-date')).toBeVisible(); // FB18 B: the greeting shows on the first home visit only; the date line is always there
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('SCREEN_FAILURE');
  await expect(page.getByTestId('diagnostic-report')).not.toContainText('Controlled development render failure');
});

test('safe diagnostics survive reload and deliberate clearing persists', async ({ page }) => {
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await page.getByRole('button', { name: 'Run safe error check', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('saved-on-device');
  await page.reload();
  await page.getByRole('button', { name: 'Explore interface preview', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('CONTROLLED_FAILURE');
  await page.getByRole('button', { name: 'Clear local diagnostic report' }).click();
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('"events": []');
  await page.reload();
  await page.getByRole('button', { name: 'Explore interface preview', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare diagnostic report' }).click();
  await expect(page.getByTestId('diagnostic-report')).toContainText('"events": []');
});

test('QA-DEF-2907 without the dev route, Support and safety shows no developer diagnostics', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore interface preview', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Support and safety', exact: true })).toBeVisible();
  for (const gone of ['Connection status', 'Development checks', 'Prepare diagnostic report', 'Run safe error check', 'Test screen recovery']) await expect(page.getByText(gone, { exact: true })).toHaveCount(0);
  await expect(page.getByText(/coding partner/i)).toHaveCount(0);
});
