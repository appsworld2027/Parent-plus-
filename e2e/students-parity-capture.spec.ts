import { test } from '@playwright/test';
import { backend, login } from './support/backend';
// Evidence capture only (Track J, 1 Dec 2026): 390x844 screenshots of the V3 Students list and profile.
// Run: UI_PARITY=1 npx playwright test e2e/students-parity-capture.spec.ts
// Guarded by a plain conditional so the default suite is unchanged.
const out = 'docs/product/coach-plus/ui-parity/current';
if (process.env.UI_PARITY) {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  test('capture: Students list and profile', async ({ page }) => {
    await backend(page, { academy: true, readyClass: true }); await login(page);
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await page.waitForTimeout(800); await page.screenshot({ path: `${out}/students-j-list.png` });
    await page.getByRole('button', { name: /View profile for/ }).first().click();
    await page.waitForTimeout(800); await page.screenshot({ path: `${out}/students-j-profile.png` });
    // The app scrolls inside its own container, so a tall viewport shows every card (Parent connection, consent, Archive).
    await page.setViewportSize({ width: 390, height: 4200 }); await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/students-j-profile-full.png` });
  });
}
