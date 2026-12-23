// V6-XSC-39 Your data, 43 Reminders and 49 Support, opened from Settings. V6 draws none of them, so the look rules are measured (extra-rules.ts).
// What they do is tested in tests/component/v6extra-settings.test.tsx, with the earlier cards' own tests.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, broken, rules } from './extra-rules';
import { SUBJECTS, button, calls, openMenu, openToday, type Data } from './w6-support';

const CASES = [{ id: 'c1', category: 'safety', urgency: 'urgent', summary: 'Fictional gate left open after the evening class', status: 'open', outcome: null, created_at: '2026-12-20T03:00:00Z' }, { id: 'c2', category: 'fee', urgency: 'normal', summary: 'Fictional fee question', status: 'closed', outcome: 'Resolved', created_at: '2026-12-10T03:00:00Z' }];
const ROWS = { reminders: 'Notifications: class reminders', support: 'Support: message us', privacy: 'Privacy: parents only see what you approve' } as const;
const open = async (page: Page, part: keyof typeof ROWS, data: Data = {}, who: (typeof SUBJECTS)[number] = SUBJECTS[0]) => {
  await openToday(page, who, { ...data, tables: { support_cases: CASES, account_requests: [], student_contacts: [], ...data.tables } });
  await openMenu(page); await button(page, /Settings/).click(); await button(page, ROWS[part]).click();
};
const ROOT = '[data-testid=v6-settings]', body = (page: Page) => page.getByTestId('v6-settings');
/** The password cards on the same page are V6-XSC-38, another lane's: only the cards of this row are measured. */
const mine = async (page: Page) => page.getByTestId('v6-your-data');

for (const size of SIZES) {
  test(`reminders: look rules, ${size} text`, async ({ page }, info) => {
    await open(page, 'reminders', { size }); await page.getByRole('switch', { name: 'End-of-day feedback' }).click();
    await expect(page.getByRole('switch', { name: 'End-of-day feedback' })).toHaveAttribute('aria-checked', 'true');
    await rules(page, ROOT, { shot: w => info.outputPath(`reminders-${w}.png`) });
  });
  test(`support: look rules, ${size} text`, async ({ page }, info) => {
    await open(page, 'support', { size }); await expect(body(page).getByText('safety', { exact: false }).first()).toBeVisible();
    await button(page, 'Open a case').click(); await page.getByLabel('Problem description', { exact: true }).fill('The list would not open after the update.'); await button(page, 'Prepare report').click(); await expect(page.getByLabel('Report preview', { exact: true })).toBeVisible();
    await rules(page, ROOT, { shot: w => info.outputPath(`support-${w}.png`) });
  });
  test(`your data: look rules, ${size} text`, async ({ page }, info) => {
    await open(page, 'privacy', { size }); await (await mine(page)).scrollIntoViewIfNeeded(); await button(page, 'Request account closure').click();
    await rules(page, '[data-testid=v6-your-data]', { shot: w => info.outputPath(`data-${w}.png`) });
  });
}
for (const who of SUBJECTS.slice(1)) test(`the colours follow the subject, ${who.id}`, async ({ page }) => {
  await open(page, 'support', {}, who); await expect(button(page, 'Open a case')).toBeVisible(); expect(await broken(page, ROOT, who.id)).toEqual([]);
  await button(page, 'Back').click(); await button(page, ROWS.reminders).click(); expect(await broken(page, ROOT, who.id)).toEqual([]);
});
test('a failed read says so and Try again recovers', async ({ page }) => {
  await open(page, 'support', { tables: { support_cases: { fail: 500 } } }); await expect(page.getByText('Cases could not be loaded. Nothing was changed.')).toBeVisible(); expect(await broken(page, ROOT)).toEqual([]);
  await page.evaluate(() => { (window as any).__data.tables.support_cases = []; }); await button(page, 'Try again').click(); await expect(page.getByText('No open cases.')).toBeVisible();
});
test('an urgent case nobody was alerted to says to call now', async ({ page }) => {
  await open(page, 'support', { tables: { support_cases: [] }, rpcs: { open_support_case_v2: { id: 'c9', reference: 'SC-ABC123', alert: 'failed' } } });
  await button(page, 'Category safety').click(); await button(page, 'Urgency: normal (tap for urgent)').click(); await page.getByLabel('Case summary', { exact: true }).fill('Fictional gate left open'); await button(page, 'Open a case').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Call them now. In immediate danger, call 112.' })).toBeVisible(); expect(await broken(page, ROOT)).toEqual([]);
  expect((await calls(page)).filter(c => c[0] === 'open_support_case_v2')).toHaveLength(1);
});
test('a closure request is confirmed first and only recorded; Contact support opens an e-mail', async ({ page }) => {
  await open(page, 'privacy', { rpcs: { request_account_action: { id: 'r1', already: false } } });
  await button(page, 'Request account closure').click(); expect((await calls(page)).some(c => c[0] === 'request_account_action')).toBe(false);
  await button(page, 'Confirm closure request').click(); await expect(page.getByText('Closure request received. Nothing is deleted yet.')).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'request_account_action')).toEqual([['request_account_action', { target_academy: 'academy-test', kind_in: 'closure' }]]);
  await button(page, 'Back').first().click(); await button(page, ROWS.support).click(); expect(await page.getByTestId('support-link').first().getAttribute('href')).toMatch(/^mailto:/);
});
test('Privacy has one title: the page’s own (QA-DEF-13337)', async ({ page }) => {
  await open(page, 'privacy'); await expect(body(page).getByRole('heading', { name: 'Privacy', exact: true })).toBeVisible(); await expect(body(page).getByRole('heading', { name: 'Settings', exact: true })).toHaveCount(0);
});
