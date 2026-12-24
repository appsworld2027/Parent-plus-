// On a laptop the phone fits the window, as V6's own does (its .phone has max-height: calc(100vh - 80px)), so the bottom bar is in sight without scrolling (QA-DEF-13202).
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from '../../e2e/support/parentBackend';
import { SUBJECTS, openToday } from './w6-support';

const bottom = (page: Page, sel: string) => page.locator(sel).first().evaluate(e => Math.round(e.getBoundingClientRect().bottom));
const phone = (page: Page) => page.getByTestId('prototype-phone').evaluate(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: Math.round(r.height), page: document.documentElement.scrollHeight }; });
async function inSight(page: Page, bar: string, full: number) {
  for (const [height, own] of [[800, false], [720, false], [1024, true]] as const) {
    await page.setViewportSize({ width: 1280, height }); await expect.poll(async () => (await phone(page)).bottom, { message: `phone at ${height}` }).toBeLessThanOrEqual(height);
    const p = await phone(page); expect(p.top).toBeGreaterThanOrEqual(0); expect(p.page, 'nothing to scroll').toBeLessThanOrEqual(height); expect(await bottom(page, bar)).toBeLessThanOrEqual(height);
    if (own) expect(p.height).toBe(full); else expect(p.height).toBeGreaterThan(height - 100);
  }
}
test('coach', async ({ page }, info) => { await openToday(page, SUBJECTS[0]); await inSight(page, '[data-testid=v6-bottombar]', 860); await page.setViewportSize({ width: 1280, height: 800 }); await page.screenshot({ path: info.outputPath('coach.png') }); });
test('parent', async ({ page }) => {
  await parentBackend(page); await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click(); await page.getByLabel('Email', { exact: true }).fill('parent@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(1500);
  await page.evaluate(() => { const s = (window as any).__parentFixture; s.families.push({ id: 'f1', owner_id: '00000000-0000-0000-0000-000000000001', name: 'Fictional Family', parent_name: 'Fictional Parent', timezone: 'Asia/Kolkata' }); s.children.push({ id: 'k1', family_id: 'f1', name: 'Fictional Tara', born_on: '2018-04-12', color: 'sun', archived_at: null }); sessionStorage.setItem('__fictional_parent', JSON.stringify(s)); });
  await page.goto('/parent'); await expect(page.getByRole('tab', { name: 'Parent Week' })).toBeVisible(); await inSight(page, '[aria-label="Parent Week"]', 880);
});
