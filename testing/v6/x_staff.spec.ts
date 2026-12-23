// V6-XSC-38 Change password, 50 Staff and roles, 51 Confirm a coach change and 52 A conversation. V6 draws none of them, so the look rules are measured (extra-rules.ts).
// What they do is tested in tests/component/v6extra-staff.test.tsx and v6extra-privacy.test.tsx.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, broken, looks, touch } from './extra-rules';
import { SUBJECTS, button, calls, openMenu, openToday, type Data } from './w6-support';

const B = [{ id: 'b1', name: 'Beginners' }, { id: 'b2', name: 'Intermediate' }], WHEN = '2026-12-01T00:00:00Z', LATER = '2026-12-30T00:00:00Z';
const STAFF: Data = { rpcs: {
  v6_academy_members: [{ name: 'Meera Rao', role: 'owner', subject: null }, { name: 'Neha', role: 'coach', subject: 'phonetics' }],
  list_staff: [{ id: 's1', email: 'fictional.neha.long.address@example.test', role: 'coach', granted_at: WHEN, batches: [B[0]] }, { id: 's2', email: 'arjun@example.test', role: 'admin', granted_at: WHEN, batches: [] }],
  list_pending_changes: [{ id: 'c1', entity: 'batch', entity_id: 'b1', action: 'update', patch: { name: 'Beginners at the big hall', room: 'Hall 2' }, status: 'pending', created_at: '2026-12-21T03:00:00Z', due_at: null, exempt: false, mine: false, proposer_name: 'Fictional Neha' }],
  list_coach_invites: [{ id: 'v1', created_at: WHEN, expires_at: LATER, email: 'fictional.coach.long.address@example.test', profile: { name: 'Fictional Ravi' }, class_name: 'Beginners', status: 'pending' }], list_assistants: [{ id: 'g1', email: 'tara@example.test', granted_at: WHEN, expires_at: LATER, revoked_at: null, status: 'active', batches: [B[0]] }],
  list_assistant_invites: [{ id: 'i1', created_at: WHEN, expires_at: LATER, valid_days: 90, status: 'pending', batches: [B[0]] }],
  create_assistant_invite: { id: 'i9', token: 'cd'.repeat(32), expires_at: LATER } } };
const staff = async (page: Page, data: Data = {}, who: (typeof SUBJECTS)[number] = SUBJECTS[0]) => {
  await openToday(page, who, { ...STAFF, ...data, rpcs: { ...STAFF.rpcs, ...data.rpcs } }); await openMenu(page); await button(page, /🏫 Academy/).click(); await button(page, 'Meera Rao · Owner').click(); await expect(page.getByRole('heading', { name: 'Staff and roles', exact: true })).toBeVisible();
};
const MESSAGE = { link_id: 'l1', student_id: 'k1', student_name: 'Mira S', side: 'coach', last_sender: 'parent', last_body: 'x', last_at: '2026-12-21T03:00:00Z', unread_count: 1, thread_open: true };
const talk = async (page: Page, data: Data = {}) => {
  await openToday(page, undefined, { ...data, tables: { family_messages: [{ id: 'm2', sender: 'coach', body: 'Yes, at 4 PM as always.', created_at: '2026-12-21T03:30:00Z' }, { id: 'm1', sender: 'parent', body: 'Will there be class on Friday, and should she bring the big sketchbook this time?', created_at: '2026-12-21T03:00:00Z' }], family_thread_states: [], ...data.tables }, rpcs: { list_message_inbox: [MESSAGE], mark_family_thread_read: true, ...data.rpcs } });
  await button(page, 'Notifications').click(); await button(page, 'New message from Mira S’s family').click(); await expect(page.getByRole('heading', { name: 'Messages with Mira S’s family' })).toBeVisible();
};
/** Each page in the state with the most on it. */
const PAGES: Record<string, { root: string; show: (page: Page, size: (typeof SIZES)[number]) => Promise<void> }> = {
  staff: { root: '[data-testid=v6-academy]', show: async (page, size) => {
    await staff(page, { size }); await button(page, /^Change fictional/).click(); await expect(page.getByRole('radio', { name: 'Role Coach' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('checkbox', { name: 'Batch Beginners' }).last().click(); await button(page, 'Create invite link').last().click(); await expect(page.getByLabel('Invite link', { exact: true })).toBeVisible(); } },
  password: { root: '[data-testid=v6-settings]', show: async (page, size) => {
    await openToday(page, undefined, { size }); await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Privacy: parents only see what you approve').click(); await button(page, 'Save password').click(); await expect(page.getByText('Enter your password.')).toBeVisible(); } },
  conversation: { root: '[data-testid=v6-notif]', show: async (page, size) => { await talk(page, { size }); await button(page, 'Report conversation').click(); } },
};
// Two tests for each page and size, so that none comes near the time limit on a slow machine; together they are rules().
for (const size of SIZES) for (const [name, { root, show }] of Object.entries(PAGES)) {
  test(`${name}: look rules, ${size} text`, async ({ page }, info) => { await show(page, size); await looks(page, root, { shot: w => info.outputPath(`${name}-${w}.png`) }); });
  test(`${name}: touch areas, ${size} text`, async ({ page }) => { await show(page, size); await touch(page, root); });
}
test('the colours follow the subject; a list that cannot be read says so and can be tried again', async ({ page }) => {
  await staff(page, { rpcs: { list_staff: { fail: 500 } } }, SUBJECTS[3]); await expect(page.getByText('Staff could not be loaded.')).toBeVisible(); expect(await broken(page, '[data-testid=v6-academy]', 'football')).toEqual([]);
  await page.evaluate(() => { (window as any).__data.rpcs.list_staff = []; }); await button(page, 'Try again').first().click(); await expect(page.getByText('No admins or coaches yet.')).toBeVisible();
});
test('a coach’s change is confirmed once, also on a double tap', async ({ page }) => {
  await staff(page, { rpcs: { decide_change: 'approved' } }); await button(page, /^Confirm: /).dblclick(); await expect(page.getByText('Confirmed. The change is live.')).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'decide_change')).toEqual([['decide_change', { target_change: 'c1', approve: true }]]);
});
test('blocking a conversation asks first', async ({ page }) => {
  await talk(page, { rpcs: { block_family_thread: true } }); await button(page, 'Block conversation').click(); expect((await calls(page)).some(c => /block/.test(c[0]))).toBe(false); await button(page, 'Cancel').click();
  await expect(button(page, 'Send message')).toBeVisible(); expect(await broken(page, '[data-testid=v6-notif]')).toEqual([]);
});
test('Sign out of all devices asks in the V6 sheet', async ({ page }) => {
  await openToday(page); await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Privacy: parents only see what you approve').click(); await button(page, 'Sign out of all devices').click();
  await expect(page.getByTestId('v6-sheet')).toBeVisible(); expect(await broken(page, '[data-testid=v6-sheet]')).toEqual([]); await button(page, 'Cancel').last().click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
});
