// Optional evidence screenshots: SCREENS=1 writes <name>.png into the V4 run folder (the evidence next to the prototype comparison). No effect otherwise.
import type { Page } from '@playwright/test';
export const SCREEN_DIR = 'testing/v4/runs/2026-12-05-V4/screens';
export async function snap(page: Page, name: string) {
  if (process.env.SCREENS !== '1') return;
  const toast = page.getByRole('button', { name: 'Dismiss', exact: true }); if (await toast.count() === 1 && await toast.isVisible()) await toast.click(); // no "Signed in" toast in evidence
  await page.screenshot({ path: `${SCREEN_DIR}/${name}.png`, fullPage: true }); }
