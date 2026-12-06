// Optional evidence screenshots: SCREENS=1 writes <name>.png into the V4 run folder (the evidence next to the prototype comparison). No effect otherwise.
import type { Locator, Page } from '@playwright/test';
export const SCREEN_DIR = 'testing/v4/runs/2026-12-05-V4/screens';
// The app scrolls inside its own view, so a full-page shot is always the top of the screen. Pass `focus` to scroll that element into view
// and capture the visible screen around it (P65 review: S-35 and S-39 were the same top-of-page image).
export async function snap(page: Page, name: string, focus?: Locator) {
  if (process.env.SCREENS !== '1') return;
  // No toast ("Signed in", "Class cancelled") in evidence. ActionFeedback names its button "Dismiss notification" (the old exact "Dismiss" never matched).
  const toast = page.getByRole('button', { name: 'Dismiss notification', exact: true });
  for (let i = 0; i < 5 && await toast.count() > 0; i++) await toast.first().click();
  if (focus) { await focus.scrollIntoViewIfNeeded(); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(null)))); }
  await page.screenshot({ path: `${SCREEN_DIR}/${name}.png`, fullPage: !focus }); }
