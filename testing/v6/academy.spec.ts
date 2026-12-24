// V6-SCR-48, route `academy`, beside the locked prototype, and its behaviour (OD-8: a coach joins by private link only).
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const MEMBERS = [{ name: 'Meera Rao', role: 'owner', subject: null }, { name: 'Ananya', role: 'coach', subject: 'drawing' }, { name: 'Neha', role: 'coach', subject: 'phonetics' }, { name: 'Arjun', role: 'coach', subject: 'gymnastics' }];
const TOKEN = 'ab'.repeat(32), OPENS = /^(Meera Rao · Owner|Ananya · Drawing|Neha · Phonetics|Arjun · Gymnastics)$/; // the owner's lines also open roles and invites
const INVITE = { id: 'i1', token: TOKEN, expires_at: '2027-01-04T00:00:00Z' };
const screen = (page: Page) => page.getByTestId('v6-academy');
async function open(page: Page, who: Subject = SUBJECTS[0], data: Data = {}) {
  await openToday(page, who, { ...data, rpcs: { v6_academy_members: MEMBERS, create_coach_invite: INVITE, ...data.rpcs } });
  await openMenu(page); await button(page, /🏫 Academy/).click(); await expect(screen(page)).toBeVisible();
}
for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await expect(screen(page).getByText('Meera Rao · Owner')).toBeVisible();
  // The coach's real academy name, where V6 shows a sample one.
  await same(page, browser, info, 'academy', who, { opens: OPENS, edit: () => { document.querySelector('#p1 .pt small')!.textContent = 'Fictional Test Academy'; } });
});
test('Invite a coach creates one private link, shown once, without any e-mail address', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page); await button(page, 'Invite a coach').dblclick();
  await expect(page.getByText('Invite link created', { exact: true })).toBeVisible();
  const link = `${new URL(page.url()).origin}/?coach_invite=${TOKEN}`;
  await expect(page.getByTestId('v6-invite-link')).toContainText(link);
  expect((await calls(page)).filter(c => c[0] === 'create_coach_invite')).toEqual([['create_coach_invite', { target_academy: 'academy-test', batch_id_in: null, profile_in: null, email_in: null }]]);
  await button(page, 'Copy link').click(); await expect(page.getByText('Link copied', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
});
test('a refused invite says so and shows no link', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { create_coach_invite: { fail: 400 } } }); await button(page, 'Invite a coach').click();
  await expect(page.getByRole('alert')).toHaveText('We couldn’t create the link. Please try again.'); await expect(page.getByTestId('v6-invite-link')).toHaveCount(0);
});
test('the owner opens roles and invites from a line, and Back returns', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { list_staff: [], list_coach_invites: [], list_assistants: [], list_assistant_invites: [] } });
  await button(page, 'Ananya · Drawing').click(); await expect(page.getByRole('heading', { name: 'Roles and invites' })).toBeVisible();
  await expect(page.getByLabel('Staff email')).toHaveCount(0); await expect(page.getByLabel('Assistant email')).toHaveCount(0);
  await button(page, 'Back').click(); await expect(button(page, 'Invite a coach')).toBeVisible();
});
test('a coach of the academy sees who teaches there, and neither invites nor manages', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'coach' });
  await expect(screen(page).getByText('Meera Rao · Owner')).toBeVisible(); await expect(button(page, 'Invite a coach')).toHaveCount(0); await expect(button(page, 'Ananya · Drawing')).toHaveCount(0);
});
const ASKS = [{ id: 'r1', coach_name: 'Fictional Ravi', requested_at: '2026-12-21T00:00:00Z' }], WARN = 'Approve only someone you know. They see no children until you give them a class.'; // LinkRequests' own line: once, not twice
test('an owner sees who asks to join, with the warning; approving adds them to the list', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { list_academy_link_requests: ASKS, decide_academy_link_request: true } });
  await expect(screen(page).getByText('Fictional Ravi', { exact: true })).toBeVisible(); await expect(screen(page).getByText(WARN, { exact: true })).toBeVisible();
  await screen(page).screenshot({ path: test.info().outputPath('asks.png') });
  await page.evaluate(() => { const r = (window as any).__data.rpcs; r.list_academy_link_requests = []; r.v6_academy_members = [...r.v6_academy_members, { name: 'Fictional Ravi', role: 'coach', subject: null }]; });
  await button(page, 'Approve').click(); await expect(screen(page).getByText('Fictional Ravi · Coach', { exact: true })).toBeVisible(); await expect(screen(page).getByText(WARN)).toBeHidden();
  expect((await calls(page)).filter(c => c[0] === 'decide_academy_link_request')).toEqual([['decide_academy_link_request', { target_request: 'r1', p_approve: true }]]);
});
test('who asks to join cannot be read: the owner is told, and can try again; the members stand all the same (QA-DEF-13850’s rule)', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { list_academy_link_requests: { fail: 500 } } }); await expect(screen(page).getByText('Meera Rao · Owner')).toBeVisible(); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(asks => { (window as any).__data.rpcs.list_academy_link_requests = asks; }, ASKS); await button(page, 'Try again').click(); await expect(screen(page).getByText('Fictional Ravi', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
test('nobody asking: no card', async ({ page }) => {
  await open(page); await expect(screen(page).getByText('Meera Rao · Owner')).toBeVisible(); await expect(screen(page).getByText(WARN)).toBeHidden();
});
test('a staff coach never asks for requests', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'coach', rpcs: { list_academy_link_requests: ASKS } }); await expect(screen(page).getByText('Meera Rao · Owner')).toBeVisible();
  await expect(screen(page).getByText('Fictional Ravi')).toHaveCount(0); expect((await calls(page)).filter(c => c[0] === 'list_academy_link_requests')).toEqual([]);
});
test('people without a name or subject are said plainly; a failed read offers Try again', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_academy_members: { fail: 500 } } }); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__data.rpcs.v6_academy_members = [{ name: null, role: 'coach', subject: null }, { name: 'Fictional Tara', role: 'coach', subject: 'martial_arts' }, { name: 'Fictional Dev', role: 'assistant', subject: null }]; });
  await button(page, 'Try again').click();
  for (const words of ['A coach · Coach', 'Fictional Tara · Martial arts', 'Fictional Dev · Assistant']) await expect(screen(page).getByText(words, { exact: true })).toBeVisible();
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone, with the link and a request shown`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size, rpcs: { list_academy_link_requests: ASKS } }); await expect(screen(page).getByText(WARN)).toBeVisible(); await button(page, 'Invite a coach').click(); await expect(page.getByTestId('v6-invite-link')).toBeVisible(); await fits(page, 'academy');
});
// P280 finding 5, ruling P125 23 Dec 2026: V6 draws no way between academies; the Academy screen lists them for a coach who belongs to two or more.
const OWN = { id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', is_own: true }, JOINED = { ...OWN, id: 'academy-2', name: 'Fictional River Arts', role: 'coach', is_own: false };
test('one academy: nothing to choose', async ({ page }) => { await open(page, SUBJECTS[0], { rpcs: { my_spaces: [OWN] } }); await expect(page.getByTestId('v6-academies')).toHaveCount(0); });
test('two academies: the open one is marked, the other opens, and back again', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { my_spaces: [OWN, JOINED] } }); const list = page.getByTestId('v6-academies');
  await expect(list.getByText('Fictional Test Academy · Owner', { exact: true })).toBeVisible(); await expect(list.getByText('Open now', { exact: true })).toHaveCount(1); await expect(button(page, 'Open Fictional Test Academy')).toHaveCount(0);
  const again = async () => { await expect(page.getByTestId('v6-today')).toBeVisible(); await openMenu(page); await button(page, /🏫 Academy/).click(); await expect(list).toBeVisible(); };
  await button(page, 'Open Fictional River Arts').click(); await again(); // it opens on its own Today
  await expect(button(page, 'Open Fictional Test Academy')).toBeVisible(); await expect(button(page, 'Invite a coach')).toHaveCount(0); // a coach there, not the owner
  expect((await calls(page)).filter(c => c[0] === 'v6_academy_members').at(-1)).toEqual(['v6_academy_members', { p_academy: 'academy-2' }]);
  await button(page, 'Open Fictional Test Academy').click(); await again(); await expect(button(page, 'Invite a coach')).toBeVisible();
});
test('L text fits a 320-wide phone with two academies', async ({ page }) => { await page.setViewportSize({ width: 320, height: 812 }); await open(page, SUBJECTS[0], { size: 'L', rpcs: { my_spaces: [OWN, JOINED] } }); await expect(page.getByTestId('v6-academies')).toBeVisible(); await fits(page, 'academy'); });
test('two assistants without a name can be told apart', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_academy_members: [{ name: null, role: 'assistant', subject: null }, { name: 'Asha', role: 'assistant', subject: null }, { name: null, role: 'assistant', subject: null }] } });
  for (const line of ['Assistant 1', 'Asha · Assistant', 'Assistant 2']) await expect(screen(page).getByText(line, { exact: true })).toBeVisible();
});
test('QA-DEF-13400: twenty open invites is said only when that is the reason', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { create_coach_invite: { fail: 400, message: 'Too many open invites; revoke some first' } } }); await button(page, 'Invite a coach').click();
  await expect(page.getByRole('alert')).toHaveText('You have 20 open invites. Cancel one before you create another.');
});
