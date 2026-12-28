// V6-SCR-49, route `settings`, beside the locked prototype, and its behaviour (V6-ACT-57 sign out).
// V6 draws the rows as plain lines; three of them also open what the product needs behind them (05-DECISIONS section 3), so those three are buttons.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const OPENS = /^(Notifications: class reminders|Support: message us|Privacy: parents only see what you approve)$/;
const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await openMenu(page); await button(page, /Settings/).click(); await expect(page.getByTestId('v6-settings')).toBeVisible(); };
const heading = (page: Page, name: string) => page.getByTestId('v6-settings').getByRole('heading', { name, exact: true });

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await expect(page.getByTestId('v6-found')).toBeVisible(); await expect(page.getByTestId('v6-coach-type')).toBeVisible();
  await page.evaluate(() => document.querySelectorAll('[data-testid=v6-found],[data-testid=v6-coach-type]').forEach(e => e.remove())); // the two rows V6 does not draw (P280 finding 7, V6-R-36); without them everything is where V6 has it
  await same(page, browser, info, 'settings', who, { opens: OPENS });
});
test('reminders, support and privacy open, and Back returns to Settings', async ({ page }) => {
  await open(page);
  await button(page, 'Notifications: class reminders').click(); await expect(heading(page, 'Notifications')).toBeVisible(); await expect(page.getByRole('switch').first()).toBeVisible();
  await button(page, 'Back').click();
  await button(page, 'Support: message us').click(); await expect(heading(page, 'Support')).toBeVisible();
  await button(page, 'Back').click();
  await button(page, 'Privacy: parents only see what you approve').click();
  await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Sign out of all devices' })).toBeVisible();
  await button(page, 'Back').first().click(); await expect(heading(page, 'Settings')).toBeVisible();
});
test('Sign out ends the session once', async ({ page }) => {
  await open(page); await button(page, 'Sign out').dblclick();
  await expect(button(page, 'I already have an account')).toBeVisible();
});
test('an unsent note is not thrown away without asking', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { for (const s of [sessionStorage, localStorage]) for (const k of ['parentplus.coach.attendance-draft.v1', 'parentplus.coach.observation-draft.v1']) s.setItem(k, 'unreadable'); });
  await button(page, 'Sign out').click(); await expect(page.getByTestId('v6-sheet')).toBeVisible();
  await button(page, 'Stay signed in').click(); await expect(page.getByTestId('v6-settings')).toBeVisible();
  await button(page, 'Sign out').click(); await button(page, 'Remove drafts and sign out').click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible(); // signed out, and told that the damaged draft itself could not be cleared
});
for (const [size, width] of [['S', 320], ['L', 320], ['L', 430]] as const) test(`${size} text fits a ${width}-wide phone`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size }); await fits(page, 'settings');
});
// P280 finding 7, ruling P125 23 Dec 2026: V6 draws no way to be found, and its search shows only academies that chose it. Off unless the owner says so.
const ACADEMY = { id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR', discoverable: false, area: null };
const FOUND = /^Let coaches find my academy/, set = async (page: Page) => (await calls(page)).filter(c => c[0] === 'academy_set_discovery').map(c => c[1]);
const answer = (page: Page, over: object) => page.evaluate(o => { const d = (window as any).__data; d.rpcs.academy_set_discovery = true; d.tables.academies = [{ ...d.tables.academies[0], ...o }]; }, over);
test('Let coaches find my academy: off at first; it needs an area, is saved, and can be stopped', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { academies: [ACADEMY] } }); const row = page.getByTestId('v6-found'); await expect(row).toContainText('Off'); expect(await set(page)).toEqual([]);
  await button(page, FOUND).click(); const go = button(page, 'Let coaches find it'); await expect(page.getByTestId('v6-sheet')).toContainText('see its name and area and can ask to join. You decide who joins.'); await expect(go).toBeDisabled();
  await page.getByLabel('Your area', { exact: true }).fill('I'); await expect(go).toBeDisabled(); await page.getByLabel('Your area', { exact: true }).fill(' Indiranagar '); await answer(page, { discoverable: true, area: 'Indiranagar' }); await go.click();
  await expect(row).toContainText('On'); expect(await set(page)).toEqual([{ p_discoverable: true, p_area: 'Indiranagar' }]);
  await button(page, FOUND).click(); await answer(page, { discoverable: false }); await button(page, 'Stop showing it').click(); await expect(row).toContainText('Off'); expect((await set(page)).at(-1)).toEqual({ p_discoverable: false, p_area: null });
});
test('Let coaches find my academy: Not now changes nothing; a failure is said and the row stays as it was', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { academies: [ACADEMY] }, rpcs: { academy_set_discovery: { fail: 500 } } });
  await button(page, FOUND).click(); await button(page, 'Not now').click(); expect(await set(page)).toEqual([]);
  await button(page, FOUND).click(); await page.getByLabel('Your area', { exact: true }).fill('Indiranagar'); await button(page, 'Let coaches find it').click(); await expect(page.getByTestId('v6-sheet').getByText('This was not saved. Please try again.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-found')).toContainText('Off');
});
for (const role of ['admin', 'coach'] as const) test(`only the owner decides whether the academy is found, ${role}`, async ({ page }) => { await open(page, SUBJECTS[0], { role }); await expect(button(page, 'Sign out')).toBeVisible(); await expect(page.getByTestId('v6-found')).toHaveCount(0); });
// V6-R-36, QA-DEF-13351: never asked; worked out, and an owner can correct it here. The Menu says the same.
const TEAM = [{ name: 'Ananya', role: 'owner', subject: null }, { name: 'Neha', role: 'coach', subject: null }];
test('Coach type: an owner with staff is an Academy owner; a correction is saved, shown, and can be changed again', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_academy_members: TEAM, coach_persona_save: true } }); const row = (kind: string) => button(page, `Coach type: ${kind}`);
  const choose = async (kind: string, stored: string | null) => { await page.evaluate(v => { (window as any).__data.tables.coach_persona = [{ prefs: v ? { coachType: v } : {} }]; }, stored); await page.getByRole('radio', { name: kind, exact: true }).click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); };
  await row('Academy owner').click(); await expect(page.getByRole('radio')).toHaveCount(4); await expect(page.getByRole('radio', { name: 'Academy owner', exact: true })).toBeChecked(); await choose('Home tutor', 'home_tutor'); await expect(row('Home tutor')).toBeVisible();
  await button(page, 'Back').first().click(); await expect(page.getByTestId('v6-menu').getByText('Home tutor', { exact: true })).toBeVisible(); await button(page, /Settings/).click();
  await row('Home tutor').click(); await choose('Academy owner', 'academy_owner'); await expect(row('Academy owner')).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'coach_persona_save' && 'declaredCoachType' in c[1].patch).map(c => c[1])).toEqual([{ patch: { declaredCoachType: 'home_tutor' } }, { patch: { declaredCoachType: 'academy_owner' } }]);
});
test('Coach type: a correction that is not saved is said, and nothing changes', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_academy_members: TEAM.slice(0, 1), coach_persona_save: { fail: 500 } } }); await button(page, 'Coach type: Independent coach').click(); await page.getByRole('radio', { name: 'Part-time coach', exact: true }).click();
  await expect(page.getByTestId('v6-sheet').getByText('This was not saved. Please try again.', { exact: true })).toBeVisible(); await button(page, 'Not now').click(); await expect(button(page, 'Coach type: Independent coach')).toBeVisible();
});
for (const [role, words] of [['admin', 'Academy administrator'], ['coach', 'Invited coach']] as const) test(`Coach type: ${role} sees it as a plain line, because the owner decides the role`, async ({ page }) => {
  await open(page, SUBJECTS[0], { role }); await expect(page.getByText(`Coach type: ${words}`, { exact: true })).toBeVisible(); await expect(button(page, /^Coach type/)).toHaveCount(0);
});
test('QA-DEF-14422: the answer is lost but the coach type was saved: the sheet closes, the row shows it, and nothing says "not saved"', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { v6_academy_members: TEAM.slice(0, 1), coach_persona_save: true } }); await button(page, 'Coach type: Independent coach').click();
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith('/rpc/coach_persona_save')) { w.__data.tables.coach_persona = [{ prefs: { coachType: JSON.parse(o.body).patch.declaredCoachType } }]; throw new TypeError('Failed to fetch'); } return inner(i, o); }; });
  await page.getByRole('radio', { name: 'Part-time coach', exact: true }).click(); await expect(button(page, 'Coach type: Part-time coach')).toBeVisible(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await expect(page.getByText('This was not saved. Please try again.', { exact: true })).toHaveCount(0);
});
// V6.6-CHG-53: what Record starts with, and the browser's speech service, off and with its warning (OPEN-6).
const way = (page: Page, name: string) => page.getByTestId('v6-settings').getByRole('group', { name: 'The Record button starts with' }).getByRole('button', { name, exact: true });
const ALONG = /^Write down my words as I talk.*Your voice may leave this device\.$/, speech = (page: Page, how: 'yes' | 'refused' | 'none') => page.addInitScript(h => { const w = window as any; delete w.SpeechRecognition; w.__heard = [];
  w.webkitSpeechRecognition = h === 'none' ? undefined : class { onstart: any; onerror: any; start() { w.__heard.push('start'); setTimeout(() => (h === 'yes' ? this.onstart?.() : this.onerror?.({ error: 'not-allowed' })), 20); } abort() { w.__heard.push('abort'); } }; }, how);
test('what Record starts with: Ask me at first; the choice stays after a reload', async ({ page }) => {
  await open(page); await expect(way(page, 'Ask me')).toHaveAttribute('aria-pressed', 'true'); await way(page, 'Video').click(); await expect(way(page, 'Video')).toHaveAttribute('aria-pressed', 'true'); await expect(way(page, 'Ask me')).toHaveAttribute('aria-pressed', 'false');
  await page.reload(); await expect(page.getByTestId('v6-today')).toBeVisible(); await openMenu(page); await button(page, /Settings/).click(); await expect(way(page, 'Video')).toHaveAttribute('aria-pressed', 'true');
});
test('writing along: off, warned, and only the coach switches it on; it is stopped as soon as it begins', async ({ page }) => {
  await speech(page, 'yes'); await open(page); const row = page.getByRole('switch', { name: ALONG }); await expect(row).toHaveAttribute('aria-checked', 'false'); await expect(page.getByText('Your voice may leave this device.', { exact: false })).toBeVisible(); expect(await page.evaluate(() => (window as any).__heard)).toEqual([]);
  await row.click(); await expect(row).toHaveAttribute('aria-checked', 'true'); await expect.poll(() => page.evaluate(() => (window as any).__heard)).toEqual(['start', 'abort']); await row.click(); await expect(row).toHaveAttribute('aria-checked', 'false');
});
test('writing along: the microphone is refused, so it goes off again and says so', async ({ page }) => { await speech(page, 'refused'); await open(page); const row = page.getByRole('switch', { name: ALONG }); await row.click(); await expect(page.getByText('Speech isn’t available here')).toBeVisible(); await expect(row).toHaveAttribute('aria-checked', 'false'); });
test('writing along is not shown where the browser has none', async ({ page }) => { await speech(page, 'none'); await open(page); await expect(way(page, 'Ask me')).toBeVisible(); await expect(page.getByRole('switch', { name: ALONG })).toHaveCount(0); });
