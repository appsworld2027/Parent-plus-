// V6-SCR-44, route `opps`: compared with the locked prototype in all four subjects; the tapped idea is really saved.
import { expect, test, type Page } from '@playwright/test';
import { button, calls, fits, openToday, same, SUBJECTS, type Data, type Subject } from './w6-support';

const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await button(page, /expansion opportunities/).click(); await expect(page.getByTestId('v6-opps')).toBeVisible(); };
for (const who of SUBJECTS) test(`Expansion opportunities matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, who); await same(page, browser, info, 'opps', who); });
test('a tap saves that idea to the coach and says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { coach_saved_item_mark: null } });
  for (const [name, item] of [[/weekend batch/, 'growth.weekend-batch'], [/skills workshop/, 'growth.skills-workshop'], [/trial session/, 'growth.trial-session']] as const) {
    await button(page, name).click(); await expect(page.getByText('Saved. We’ll help you plan it', { exact: true })).toBeVisible();
    expect((await calls(page)).filter(c => c[0] === 'coach_saved_item_mark').pop()![1]).toEqual({ item, new_state: 'saved', on_date: '2026-12-21' });
  }
});
test('when it cannot be saved it never says "Saved"', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { coach_saved_item_mark: { fail: 500 } } });
  await button(page, /weekend batch/).click(); await expect(page.getByText('That wasn’t saved. Try again.', { exact: true })).toBeVisible();
  await expect(page.getByText('Saved.', { exact: false })).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size }); await fits(page, 'opps');
});
