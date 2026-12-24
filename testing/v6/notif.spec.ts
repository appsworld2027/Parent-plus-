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
const MESSAGE = { link_id: 'l1', student_id: 'k1', student_name: 'Mira S', side: 'coach', last_sender: 'parent', last_body: 'Will there be class on Friday?', last_at: '2026-12-21T03:00:00Z', unread_count: 1, thread_open: true };
const THREAD = { family_messages: [{ id: 'm1', sender: 'parent', body: 'Will there be class on Friday?', created_at: '2026-12-21T03:00:00Z' }], family_thread_states: [] };
for (const role of [undefined, 'coach'] as const) test(`a parent’s message is a row that opens the conversation, ${role ?? 'owner'}; the coach answers, and going back it is gone`, async ({ page }) => {
  await open(page, SUBJECTS[0], { role, tables: THREAD, rpcs: { list_message_inbox: [MESSAGE], mark_family_thread_read: true, send_family_message: 'm2' } });
  await expect(page.getByText('All caught up')).toHaveCount(0); await expect(page.getByText('Will there be class on Friday?')).toHaveCount(0); // the words are not on the list
  await button(page, 'New message from Mira S’s family').click(); const thread = page.getByTestId('v6-notif');
  await expect(thread.getByText('Will there be class on Friday?', { exact: true })).toBeVisible(); await page.screenshot({ path: test.info().outputPath('thread.png') });
  await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await button(page, 'Send message').click(); await expect(thread.getByText('Message saved.')).toBeVisible();
  const sent = await calls(page); expect(sent.filter(c => c[0] === 'send_family_message')).toEqual([['send_family_message', { target_link: 'l1', body_in: 'Yes, at 4 PM.' }]]); expect(sent.some(c => c[0] === 'mark_family_thread_read')).toBe(true);
  await page.evaluate(() => { (window as any).__data.rpcs.list_message_inbox = []; });
  await button(page, 'Back').click(); await expect(page.getByText('All caught up', { exact: true })).toBeVisible();
});
test('a parent asking to connect is a row for the owner that opens that child', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { feedback_facts: [] }, rpcs: { get_coach_parent_requests: [{ id: 'q1', student_id: 'k1', student_name: 'Mira S', parent_user_id: 'u9', guardian_email: 'parent@example.test', parent_name: 'Fictional Priya', child_name: 'Mira', born_on: null, requested_at: '2026-12-21T03:00:00Z' }] } });
  await expect(page.getByText('parent@example.test')).toHaveCount(0); await button(page, 'A parent asks to connect to Mira S').click();
  await expect(page.getByTestId('v6-student').getByRole('heading', { name: 'Mira S', exact: true })).toBeVisible();
});
const NOTE = { id: 'n1', batch_id: 'b1', note: 'Today the group worked well together.', revision: 1, audience: 'batch', student_ids: ['k0', 'k1'], coach_name: 'Fictional Neha' };
test('a message a coach saved is a row for the owner; it opens Review with those words and sends nothing', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_waiting_for_owner: [NOTE] } }); await expect(page.getByText(NOTE.note)).toHaveCount(0);
  await button(page, '1 message to approve').click(); await expect(page.getByTestId('v6-review').getByText(NOTE.note, { exact: true })).toBeVisible();
  expect((await calls(page)).filter(c => /queue_parent|save_observation/.test(c[0]))).toEqual([]);
});
test('a message the owner did not send is a row for the coach who wrote it', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'coach', rpcs: { v6_given_back: [NOTE, { ...NOTE, id: 'n2' }] } });
  await button(page, '2 messages were not sent').click(); await expect(page.getByTestId('v6-review').getByText(NOTE.note, { exact: true })).toBeVisible();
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
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { size, tables: { voice_drafts: DRAFTS, visitor_requests: [{ id: 'v1' }], owner_notices: URGENT }, rpcs: { list_message_inbox: [MESSAGE] } }); await fits(page, 'notif');
});
test('a coach who asked for another role is a row for the owner; it opens Roles and invites, and Back returns here', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_role_requests: [{ id: 'q1', name: 'Fictional Neha', asked_at: '2026-12-21T03:00:00Z' }], v6_academy_members: [], list_staff: [], list_coach_invites: [], list_assistants: [], list_assistant_invites: [] } });
  await expect(page.getByText('All caught up')).toHaveCount(0); await button(page, 'Fictional Neha asks to change role').click();
  await expect(page.getByTestId('v6-academy').getByRole('heading', { name: 'Roles and invites', exact: true })).toBeVisible(); await expect(page.getByText('Fictional Neha asked you to change their role.', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__data.rpcs.v6_role_requests = []; });
  await button(page, 'Back').first().click(); await expect(page.getByTestId('v6-notif').getByText('All caught up', { exact: true })).toBeVisible();
});
// The database took something off the public page (P125, 24 Dec 2026): one row, the same card as the others; it opens Your coaching page.
for (const [status, field, words] of [['shared', 'area', 'Something was taken off your page'], ['off', 'activity', 'Your page is no longer live']]) test(`"${words}" is a row that opens the page`, async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { get_my_coach_page: { eligible: true, status, token: null, values: { activity: '', about: '', age_group: '', area: '', price_note: '' }, removed: [{ field, reason: 'Do not name children.' }] } } });
  await expect(page.getByText('All caught up')).toHaveCount(0); await fits(page, 'notif'); await button(page, words).click(); await expect(page.getByTestId('v6-notif')).toHaveCount(0); await expect(page.getByTestId('v6-page')).toBeVisible();
});
