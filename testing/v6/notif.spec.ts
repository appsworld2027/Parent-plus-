// V6-SCR-50, route `notif`, beside the locked prototype, and its behaviour.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openToday, same, type Data, type Subject } from './w6-support';

const item = (id: string, status = 'pending') => ({ id, student_id: 'k1', name_unclear: false, text: 'Showed real focus today.', status, scope: 'student', flag_category: null });
const DRAFTS = [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [item('i1'), item('i2'), item('i3', 'sent')] }];
const URGENT = [{ id: 'n1', academy_id: 'academy-test', case_id: 'c1', kind: 'urgent_case', reference: 'SC-ABC123', created_at: '2026-12-21T03:00:00Z', read_at: null }];
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, 'Notifications').click(); await expect(page.getByTestId('v6-notif')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };

for (const who of SUBJECTS) test(`all caught up matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await same(page, browser, info, 'notif', who);
});
test('updates and an enquiry waiting match V6, and each opens its place', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], { tables: { voice_drafts: DRAFTS, visitor_requests: [{ id: 'v1' }] } });
  await same(page, browser, info, 'notif', SUBJECTS[0], { state: "S.f.fbq=2;S.enq=['a'];" });
  await button(page, '2 updates need approval').click(); await expect(page.getByTestId('v6-notif')).toHaveCount(0);
});
test('a read that fails never says all caught up; trying again recovers', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { visitor_requests: { fail: 500 } } });
  await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('All caught up')).toHaveCount(0);
  await page.evaluate(() => { (window as any).__data.tables.visitor_requests = []; });
  await page.getByTestId('v6-error').getByRole('button').click(); await expect(page.getByText('All caught up', { exact: true })).toBeVisible();
  await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('a later check that fails takes "All caught up" away', async ({ page }) => {
  await open(page); await expect(page.getByText('All caught up', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__data.tables.visitor_requests = { fail: 500 }; for (const state of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: state, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } });
  await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('All caught up')).toHaveCount(0);
  // While the next check is still on its way the old answer does not come back.
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, n: any) => String(i?.url ?? i).includes('visitor_requests') ? new Promise(() => undefined) : inner(i, n); });
  await page.getByTestId('v6-error').getByRole('button').click(); await page.waitForTimeout(500); await expect(page.getByText('All caught up')).toHaveCount(0);
});
test('an urgent case is shown to the owner and opens Support; a coach of the academy never sees it', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { owner_notices: URGENT }, rpcs: { mark_owner_notice_read: true } });
  await button(page, 'Urgent case SC-ABC123 needs you').click();
  await expect(page.getByTestId('v6-settings').getByRole('heading', { name: 'Support', exact: true })).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'mark_owner_notice_read')).toEqual([['mark_owner_notice_read', { target_notice: 'n1' }]]);
  await button(page, 'Back').first().click(); await expect(page.getByTestId('v6-notif')).toBeVisible();
});
test('a coach asking to join is one more row for the owner and opens Academy', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { list_academy_link_requests: [{ id: 'r1', coach_name: 'Fictional Ravi', requested_at: '2026-12-21T00:00:00Z' }], v6_academy_members: [] } });
  await expect(page.getByText('All caught up')).toHaveCount(0); await button(page, '1 coach asks to join').click();
  await expect(page.getByTestId('v6-academy').getByText('Fictional Ravi', { exact: true })).toBeVisible();
});
test('a staff coach is not shown owner notices', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'coach', tables: { owner_notices: URGENT } });
  await expect(page.getByText(/Urgent case/)).toHaveCount(0);
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { size, tables: { voice_drafts: DRAFTS, visitor_requests: [{ id: 'v1' }], owner_notices: URGENT } }); await fits(page, 'notif');
});
