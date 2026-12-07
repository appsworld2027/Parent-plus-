// QA-DEF-502 regression (P117): "Save child" stays inside the window and completes setup at desktop, landscape and phone sizes.
// Root cause (fixed by #330, d253620a): on desktop the parent phone frame is 900 px tall; the sheet was anchored to the frame bottom,
// below an 800 px window. The sheet now follows the frame clamped to the viewport (src/ui/viewportClamp.ts). Fictional data.
import { expect, test } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

for (const [w, h] of [[1280, 800], [1366, 768], [1024, 600], [844, 390], [390, 844], [320, 568]] as const) {
  test(`QA-DEF-502 Save child is fully visible and saves at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await parentBackend(page);
    await page.goto('/parent');
    await page.getByLabel('Email address', { exact: true }).fill('coach@example.test');
    await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
    await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
    await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
    await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
    await page.getByLabel('Child name', { exact: true }).fill('Fictional Mira');
    const save = page.getByRole('button', { name: 'Save child', exact: true });
    await expect(save).toBeInViewport({ ratio: 1 });
    const box = await save.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(h);
    // A real pointer click at the button's centre (no auto-scroll by the test) must hit the button.
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible({ timeout: 10000 });
  });
}
