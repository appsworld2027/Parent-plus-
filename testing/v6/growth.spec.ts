// V6-SCR-40, route `growth`: compared with the locked prototype in all four subjects. V6-R-28: the numbers come from the real week.
import { expect, test } from '@playwright/test';
import { button, fits, openMenu, openToday, same, SESSIONS, SUBJECTS, type Data } from './w6-support';
import type { Page } from '@playwright/test';

export const openGrowth = async (page: Page, who: (typeof SUBJECTS)[number] = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await expect(page.getByTestId('v6-growth')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
for (const who of SUBJECTS) test(`Growth matches V6, ${who.id}`, async ({ page, browser }, info) => { await openGrowth(page, who); await same(page, browser, info, 'growth', who); });
test('each card opens its own screen, and Back returns', async ({ page }) => {
  await openGrowth(page);
  for (const [name, route] of [[/at a glance/i, 'glance'], [/schedule observations/, 'observe'], [/growth simulator/, 'sim'], [/expansion opportunities/, 'opps']] as const) {
    await button(page, name).click(); await expect(page.getByTestId(`v6-${route}`)).toBeVisible();
    await button(page, 'Back').click(); await expect(page.getByTestId('v6-growth')).toBeVisible();
  }
  await button(page, /Marketing kit/).click(); await expect(page.getByTestId('v6-growth')).toHaveCount(0);
});
test('a coach who teaches at the weekend is not offered a weekend batch on the card either', async ({ page }) => {
  await openGrowth(page, SUBJECTS[0], { tables: { class_sessions: SESSIONS.map(s => s.batch_id === 'b3' ? { ...s, starts_at: new Date(Date.parse(s.starts_at) + 86_400_000).toISOString(), ends_at: new Date(Date.parse(s.ends_at) + 86_400_000).toISOString() } : s) } });
  await expect(page.getByText('Short workshop · trial session', { exact: true })).toBeVisible(); await expect(page.getByText(/Weekend batch/)).toHaveCount(0);
});
test('without a schedule the numbers are nought, as in V6', async ({ page, browser }, info) => {
  await openGrowth(page, SUBJECTS[0], { tables: { class_sessions: [], batches: [], enrolments: [] } });
  await same(page, browser, info, 'growth', SUBJECTS[0], { state: 'S.sessions=[]' });
});
test('cancelled classes and other weeks are not invented: one weekly class is 4 a month and 52 hours', async ({ page }) => {
  const one = SESSIONS.filter(s => s.batch_id === 'b1' && new Date(s.starts_at).getUTCDay() === 1);
  await openGrowth(page, SUBJECTS[0], { tables: { class_sessions: [...one, ...SESSIONS.filter(s => s.batch_id === 'b2').map(s => ({ ...s, status: 'cancelled' }))] } });
  for (const words of ['4 Sessions / month', '52 Hours / year', '1 Batches']) await expect(page.getByLabel(words, { exact: true })).toBeVisible();
});
test('when the schedule cannot be read it says so, shows no number, keeps the other cards, and Try again works', async ({ page }) => {
  await openToday(page); await page.evaluate(() => { (window as any).__data.tables.class_sessions = { fail: 500 }; });
  await button(page, /^Growth/).click(); await expect(page.getByTestId('v6-error')).toBeVisible();
  await expect(page.getByText('Sessions / month')).toHaveCount(0); await expect(button(page, /growth simulator/)).toBeVisible();
  await page.evaluate(s => { (window as any).__data.tables.class_sessions = s; }, SESSIONS);
  await button(page, 'Try again').click(); await expect(page.getByLabel('39 Sessions / month', { exact: true })).toBeVisible();
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openGrowth(page, SUBJECTS[2], { size }); await fits(page, 'growth');
});
// QA-DEF-13435, review of #766: an invited coach finds no door to the owner's business on Today or in the Menu, and a screen opened another way (here: put behind Settings) shows no number of it.
for (const [name, route] of [['growth', 'growth'], ['glance', 'glance'], ['sim', 'sim'], ['opps', 'opps']] as const) test(`an invited coach is told growth is the owner’s, ${route}`, async ({ page }) => {
  await page.addInitScript(() => { const w = window as any, ids: Record<string, number> = w.__ids = {}; let define: any; // the development bundle names each file as it is defined
    Object.defineProperty(w, '__d', { configurable: true, get: () => define, set: v => { define = (...a: any[]) => { if (a[3]) ids[a[3]] = a[1]; return v(...a); }; } }); });
  await openToday(page, SUBJECTS[0], { role: 'coach' });
  for (const door of [/^Growth/, /business at a glance/, /growth simulator/]) await expect(button(page, door)).toHaveCount(0);
  await page.evaluate(n => { const w = window as any, screens = w.__r(w.__ids['src/v6/growth/index.ts']).lane.screens; screens.settings = screens[n]; }, name);
  await openMenu(page); await expect(button(page, /^Growth/)).toHaveCount(0); await button(page, /Settings/).click(); const here = page.getByTestId(`v6-${route}`).or(page.getByTestId('v6-settings'));
  await expect(here.getByText('Only the academy owner sees growth', { exact: true })).toBeVisible(); await expect(here.getByText(/Sessions \/ month|Hours \/ year|Your coaching business|Potential students/)).toHaveCount(0); await expect(here.getByRole('button', { name: /simulator|Marketing kit/ })).toHaveCount(0);
  await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
