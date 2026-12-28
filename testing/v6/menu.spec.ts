// V6-SCR-46, route `menu`, beside the locked prototype, and its behaviour.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, fits, openMenu, openToday, same } from './w6-support';

/** The server says that nobody else teaches here: an independent coach, as V6 shows. */
const ALONE = { rpcs: { v6_academy_members: [{ name: 'Fictional Coach', role: 'owner', subject: null }] } };
for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await openToday(page, who, ALONE); await openMenu(page);
  await same(page, browser, info, 'menu', who);
});
test('two enquiries are counted as V6 counts them', async ({ page, browser }, info) => {
  await openToday(page, SUBJECTS[0], { ...ALONE, tables: { visitor_requests: [{ id: 'v1' }, { id: 'v2' }] } }); await openMenu(page);
  await expect(button(page, /Enquiries \(2\)/)).toBeVisible();
  await same(page, browser, info, 'menu', SUBJECTS[0], { state: "S.enq=['a','b'];" });
});
test('when enquiries cannot be read there is no number, and the menu still works', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { visitor_requests: { fail: 500 } } }); await openMenu(page);
  await expect(button(page, /Enquiries/)).toHaveText(/Enquiries›$/);
  await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-menu')).toBeVisible();
});
test('when the coach type cannot be read the menu gives none, never a guess (QA-DEF-14440)', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { coach_persona: { fail: 500 } } }); await openMenu(page); await expect(button(page, /Settings/)).toBeVisible(); await page.waitForTimeout(1500);
  await expect(page.getByText('Independent coach', { exact: true })).toHaveCount(0);
});
test('an academy administrator is called that', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'admin' }); await openMenu(page);
  await expect(page.getByText('Academy administrator', { exact: true })).toBeVisible();
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openToday(page, SUBJECTS[1], { size }); await openMenu(page); await fits(page, 'menu');
});
// QA-DEF-13435: the page, its enquiries, the kit, growth and fees belong to the academy's owner.
for (const [role, titles] of [['coach', ['🌱 My teaching', '🎙 Recordings', '🏫 Academy', '⚙️ Settings']], ['admin', ['🌐 Your page', '💬 Enquiries', '🪪 Marketing kit', '📈 Growth', '🌱 My teaching', '🎙 Recordings', '₹ Fees', '🏫 Academy', '⚙️ Settings']]] as const) test(`the menu offers ${role} only what they may use`, async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role }); await openMenu(page);
  for (const t of ['🌐 Your page', '💬 Enquiries', '🪪 Marketing kit', '📈 Growth', '🌱 My teaching', '🎙 Recordings', '₹ Fees', '🏫 Academy', '⚙️ Settings']) await expect(page.getByTestId('v6-menu').getByText(t, { exact: true })).toHaveCount((titles as readonly string[]).includes(t) ? 1 : 0);
});
// V6.6-CHG-53
test('My teaching and Recordings open from the menu, and Back returns to it', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { rpcs: { my_captures: [], my_teaching: [], class_memory: [] } }); await openMenu(page); for (const [name, route] of [['🌱 My teaching', 'teach'], ['🎙 Recordings', 'recs']] as const) { await button(page, new RegExp(name)).click(); await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await button(page, 'Back').first().click(); await expect(page.getByTestId('v6-menu')).toBeVisible(); }
});
test('a coach whose subject is not known is given no subject’s name', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { expertise: [] }); await openMenu(page); await expect(page.getByTestId('v6-menu').getByText('Ananya', { exact: true }).first()).toBeVisible(); await expect(page.getByTestId('v6-menu').getByText(/Drawing|Activity/)).toHaveCount(0);
});
