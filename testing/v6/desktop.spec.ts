// On a laptop the phone fits the window, as V6's own does (its .phone has max-height: calc(100vh - 80px)), so the bottom bar is in sight without scrolling (QA-DEF-13202).
import { expect, test, type Page } from '@playwright/test';
import { parentHome } from './parentHome';
import { SUBJECTS, openToday } from './w6-support';

const bottom = (page: Page, sel: string) => page.locator(sel).first().evaluate(e => Math.round(e.getBoundingClientRect().bottom));
const phone = (page: Page) => page.getByTestId('prototype-phone').evaluate(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: Math.round(r.height), page: document.documentElement.scrollHeight }; });
async function inSight(page: Page, bar: string, full: number) {
  for (const height of [800, 720, 1024]) {
    // As high as the window allows, 28 above and below and the frame's own line around it, up to its full height. Waited for by its exact height: the drawing of the window before would also be "inside" a larger one.
    const own = Math.min(full, height - 56 - (full === 860 ? 22 : 20)); await page.setViewportSize({ width: 1280, height }); await expect.poll(async () => (await phone(page)).height, { message: `phone at ${height}` }).toBe(own);
    const p = await phone(page); expect(p.top).toBeGreaterThanOrEqual(0); expect(p.bottom).toBeLessThanOrEqual(height); expect(p.page, 'nothing to scroll').toBeLessThanOrEqual(height); expect(await bottom(page, bar)).toBeLessThanOrEqual(height);
  }
}
test('coach', async ({ page }, info) => { await openToday(page, SUBJECTS[0]); await inSight(page, '[data-testid=v6-bottombar]', 860); await page.setViewportSize({ width: 1280, height: 800 }); await page.screenshot({ path: info.outputPath('coach.png') }); });
test('parent', async ({ page }) => {
  await parentHome(page); await inSight(page, '[aria-label="Parent Week"]', 880);
});
