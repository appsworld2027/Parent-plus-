import { expect, test } from '@playwright/test';

// Q26 (Q18 lane A2, 6 Dec 2026): read-only checks on the interface preview (fixture data, no sign-in, no writes).
// The interface preview has no schedule data ("Scheduling follows account and academy setup"), so Schedule chips are checked by the signed-in journeys.
// Signed-in write journeys for classes and attendance live in testing/archive/2026-12-06/Q18-A2/scripts (j*.mjs).

async function openPreview(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore interface preview' }).click();
  await expect(page.getByRole('tab', { name: 'Schedule' })).toBeVisible({ timeout: 30_000 });
}

test('Q26-REG-201: at most one "My week" card on each Coach tab and none stuck loading (QA-DEF-201/506 regression)', async ({ page }) => {
  await openPreview(page);
  for (const tab of ['Today', 'Schedule', 'Post', 'Students', 'Fees']) {
    await page.getByRole('tab', { name: tab === 'Post' ? 'Collect Feedback' : tab }).click();
    await page.waitForTimeout(2500);
    const body = await page.evaluate(() => document.body.innerText);
    expect((body.match(/^My week$/gim) || []).length, `My week cards on ${tab}`).toBeLessThanOrEqual(1);
    expect(body, `stuck loading on ${tab}`).not.toContain('Loading your week');
  }
});
