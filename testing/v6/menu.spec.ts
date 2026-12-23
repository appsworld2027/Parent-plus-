// V6-SCR-46, route `menu`, beside the locked prototype, and its behaviour.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, fits, openMenu, openToday, same } from './w6-support';

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await openToday(page, who); await openMenu(page);
  await same(page, browser, info, 'menu', who);
});
test('two enquiries are counted as V6 counts them', async ({ page, browser }, info) => {
  await openToday(page, SUBJECTS[0], { tables: { visitor_requests: [{ id: 'v1' }, { id: 'v2' }] } }); await openMenu(page);
  await expect(button(page, /Enquiries \(2\)/)).toBeVisible();
  await same(page, browser, info, 'menu', SUBJECTS[0], { state: "S.enq=['a','b'];" });
});
test('when enquiries cannot be read there is no number, and the menu still works', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { visitor_requests: { fail: 500 } } }); await openMenu(page);
  await expect(button(page, /Enquiries/)).toHaveText(/Enquiries›$/);
  await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-menu')).toBeVisible();
});
test('an academy administrator is called that', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'admin' }); await openMenu(page);
  await expect(page.getByText('Academy administrator', { exact: true })).toBeVisible();
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openToday(page, SUBJECTS[1], { size }); await openMenu(page); await fits(page, 'menu');
});
