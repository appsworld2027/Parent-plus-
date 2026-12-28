// QA-DEF-13306: the kept screens V6 does not draw are reached from the child's screen (05-DECISIONS section 1, ruling 3): safety card, pause / move / leave, Families. Each door only for whom the database lets in.
import { expect, test, type Page } from '@playwright/test';
import { KID, SUBJECTS, button, cutOff, people, sent, signIn, tab, SIZES, type Data, type Setup } from './studentsBackend';

const who = SUBJECTS[0], DOORS = { safety: /^Safety card/, classes: /^Pause, move or leave a class/, families: /^Families connected/ };
const data = (more: Data = {}): Data => people(who, { enrolment_pauses: [], 'rpc get_student_safety_card': [{ emergency_contact: 'Fictional Aunt', pickup: '' }], 'rpc end_enrolment': [null], ...more });
const open = async (page: Page, setup: Setup = {}) => { await signIn(page, who, { data: data(), ...setup }); await tab(page, 'Students'); await page.getByText(who.kids[0], { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };

test('the owner opens the safety card, reads what is on it, and Back returns to the child', async ({ page }) => {
  await open(page); expect(await sent(page, 'get_student_safety_card')).toEqual([]); await button(page, DOORS.safety).click(); await expect(page.getByTestId('v6-safety-card')).toBeVisible();
  await expect(page.getByLabel('Emergency contact', { exact: true })).toHaveValue('Fictional Aunt'); expect((await sent(page, 'get_student_safety_card')).every(s => s[1].target_student === KID(0))).toBe(true); await expect(page).toHaveTitle('Students · Coach Plus');
  await button(page, 'Back').click(); await expect(page.getByText('Leave without saving?', { exact: true })).toHaveCount(0); await expect(button(page, 'Share feedback for Aarav')).toBeVisible();
});
test('typed words on the safety card are asked about, on the screen’s Back, the browser’s Back and a tab', async ({ page }) => {
  await open(page); await button(page, DOORS.safety).click(); const contact = page.getByLabel('Emergency contact', { exact: true }), ask = page.getByText('Leave without saving?', { exact: true }); await expect(contact).toHaveValue('Fictional Aunt'); await contact.fill('Fictional Uncle');
  for (const go of [() => button(page, 'Back').click(), () => page.evaluate(() => { setTimeout(() => history.back()); }), () => page.getByTestId('v6-bottombar').getByRole('button', { name: 'Classes' }).click()]) { await go(); await expect(ask).toBeVisible(); await button(page, 'Keep editing').click(); await expect(ask).toHaveCount(0); await expect(contact).toHaveValue('Fictional Uncle'); }
  await button(page, 'Back').click(); await button(page, 'Leave').click(); await expect(button(page, DOORS.safety)).toBeVisible(); expect(await sent(page, 'save_safety_card_checked')).toEqual([]);
});
test('a card that cannot be read says so and offers nothing to type', async ({ page }) => {
  await open(page, { fail: ['get_student_safety_card'] }); await button(page, DOORS.safety).click(); await expect(page.getByText('The safety card could not load. Do not assume there is none: try again later.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Emergency contact', { exact: true })).not.toBeEditable();
});
test('a child can be taken out of a class, and the screen reads it again on the way back', async ({ page }) => {
  await open(page); await button(page, DOORS.classes).click(); await expect(page.getByTestId('v6-enrolment')).toBeVisible(); await button(page, 'Leave Beginners').click(); await page.getByLabel(/^Last class date in Beginners/).fill('2026-12-23'); await button(page, 'Confirm leaving Beginners').click();
  await expect.poll(async () => (await sent(page, 'end_enrolment')).length).toBe(1); await page.evaluate(id => { const d = (window as any).__data; d.enrolments = d.enrolments.filter((e: any) => e.student_id !== id); }, KID(0));
  await button(page, 'Back').click(); await expect(page.getByText('Not in a class yet', { exact: true })).toBeVisible();
});
test('Families opens and Back returns to the child', async ({ page }) => { await open(page); await button(page, DOORS.families).click(); await expect(page.getByTestId('v6-families')).toBeVisible(); await button(page, 'Back').click(); await expect(button(page, 'Share feedback for Aarav')).toBeVisible(); });
for (const role of ['coach', 'admin'] as const) test(`${role}: only Families, because the database gives the other two to the owner`, async ({ page }) => {
  await open(page, { role }); await expect(button(page, DOORS.families)).toBeVisible(); await expect(button(page, DOORS.safety)).toHaveCount(0); await expect(button(page, DOORS.classes)).toHaveCount(0); expect(await sent(page, 'get_student_safety_card')).toEqual([]);
});
test('approving a parent says how many updates had waited', async ({ page }) => {
  const d = data({ 'rpc review_parent_connection_request': ['l1'], requests: [{ id: 'r1', student_id: KID(0), student_name: 'Aarav', parent_user_id: 'p', guardian_email: 'parent@example.test', parent_name: 'Fictional Priya', child_name: 'Aarav', born_on: null }], families: [{ student_id: KID(0), student_name: 'Aarav', status: 'requested', link_id: null, request_id: 'r1', held_count: 2, oldest_held_expires_at: null }] });
  await open(page, { data: d }); await button(page, 'Next steps').click(); await button(page, /Connect Aarav’s parent$/).click(); await page.getByRole('checkbox', { name: 'I checked that this is Aarav’s parent.' }).click(); await button(page, 'Yes, connect them').click();
  await expect(page.getByText('Connected. Updates that waited and are now delivered: 2', { exact: true })).toBeVisible();
});
for (const [size, width] of SIZES) test(`${size} text at ${width}: the doors are not cut and do not overlap`, async ({ page }) => { await page.setViewportSize({ width, height: 1300 }); await open(page, { size }); await expect(button(page, DOORS.families)).toBeVisible(); await expect(button(page, DOORS.safety)).toBeVisible(); expect(await cutOff(page, 'student', width)).toEqual([]); });
// QA-DEF-15036: a first parent has to be connected without knowing where that is.
const ASKED = () => data({ 'rpc list_message_inbox': [[]], 'rpc list_academy_link_requests': [[]], 'rpc v6_role_requests': [[]], 'rpc get_my_coach_page': [{ eligible: true, status: 'off', token: null, values: {}, removed: [] }], visitor_requests: [], v6_waiting_for_owner: [], v6_given_back: [], requests: [{ id: 'r1', student_id: KID(1), student_name: 'Mira S', parent_user_id: 'p', guardian_email: 'parent@example.test', parent_name: 'Fictional Priya', child_name: 'Mira', born_on: null, requested_at: '2026-12-21T03:00:00Z' }], families: [{ student_id: KID(0), student_name: 'Aarav', status: 'not_invited', link_id: null, request_id: null, held_count: 0, oldest_held_expires_at: null }, { student_id: KID(1), student_name: 'Mira S', status: 'requested', link_id: null, request_id: 'r1', held_count: 0, oldest_held_expires_at: null }] });
const sheet = (page: Page) => page.getByRole('dialog');
for (const [who, name] of [['another child', 'Mira S'], ['the child it was opened from', 'Aarav']] as const) test(`Families, opened from a child: Invite opens the invitation of ${who}`, async ({ page }) => {
  await open(page, { data: ASKED() }); await button(page, DOORS.families).click(); await button(page, `Invite ${name}'s family`).click();
  await expect(sheet(page).getByText(`Connect ${name}’s parent`, { exact: true })).toBeVisible(); await expect(sheet(page).getByRole('textbox')).toBeVisible(); expect(await sent(page, 'issue_parent_link_invite')).toEqual([]);
  await page.keyboard.press('Escape'); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-student').getByRole('heading', { name, exact: true })).toBeVisible(); await expect(button(page, 'Next steps')).toHaveAttribute('aria-pressed', 'true');
});
test('from the notification to "connected": the request is in sight at once, and does not come back once it is answered', async ({ page }, info) => {
  await open(page, { data: ASKED() }); await button(page, 'Home').click(); await button(page, 'Notifications').click(); await button(page, 'A parent asks to connect to Mira S').click();
  await expect(sheet(page).getByText(/Fictional Priya.*parent@example\.test/)).toBeInViewport(); const yes = button(page, 'Yes, connect them'); await expect(yes).toBeDisabled(); expect(await sent(page, 'review_parent_connection_request')).toEqual([]); await page.screenshot({ path: info.outputPath('request.png') });
  await page.getByRole('checkbox', { name: 'I checked that this is Mira S’s parent.' }).click(); await yes.click(); await expect.poll(() => sent(page, 'review_parent_connection_request')).toEqual([['review_parent_connection_request', { target_request: 'r1', approve: true }]]);
  await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-student').getByRole('button', { name: /^Parent, Connected,/ })).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-notif')).toBeVisible(); await expect(page.getByText('A parent asks to connect to Mira S')).toHaveCount(0);
});
test('the sheet does not open again on the way back', async ({ page }) => {
  await open(page, { data: ASKED() }); await button(page, 'Home').click(); await button(page, 'Notifications').click(); await button(page, 'A parent asks to connect to Mira S').click(); await expect(sheet(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(sheet(page)).toHaveCount(0);
  await button(page, 'Share feedback for Mira S').click(); await expect(page.getByTestId('v6-feedback')).toBeVisible(); await page.evaluate(() => { setTimeout(() => history.back()); }); await expect(page.getByTestId('v6-student')).toBeVisible(); await page.waitForTimeout(500); await expect(sheet(page)).toHaveCount(0);
});
test('a request that cannot be read is said, and the invitation can still be made', async ({ page }) => {
  await open(page, { data: ASKED() }); await button(page, 'Home').click(); await button(page, 'Notifications').click(); await expect(button(page, 'A parent asks to connect to Mira S')).toBeVisible();
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/get_coach_parent_requests') && !w.__open ? new Response(JSON.stringify({ code: '57014', message: 'timeout' }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await button(page, 'A parent asks to connect to Mira S').click(); await expect(sheet(page).getByText('We could not read whether a parent asked to connect. Close this and open it again.', { exact: true })).toBeVisible(); await expect(sheet(page).getByRole('textbox')).toBeVisible();
  await page.evaluate(() => { (window as any).__open = true; }); await page.keyboard.press('Escape'); await button(page, /Connect Mira S’s parent$/).click(); await expect(sheet(page).getByText(/Fictional Priya/)).toBeVisible();
});
