// Five small faults of the whole-journey test, found again in its retest (P280): QA-DEF-13332, 13338, 13339, 13350, 13369. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import * as C from './classesFixture';
import { at, button, calls, openToday, SUBJECTS } from './w6-support';
import { atStepThree, pickTime, sheet } from './week-support';

const back = (page: Page) => page.evaluate(() => { setTimeout(() => history.back()); });
const ask = (page: Page) => page.getByText('Leave without saving?', { exact: true });

test('13332: two quick taps on “+ Add this class” add one class; a second class at the same time needs its own name', async ({ page }) => {
  await atStepThree(page); await button(page, '⏰ Manual').or(page.getByRole('button', { name: /Manual/ })).first().click();
  for (const d of ['Mon', 'Wed']) await button(page, d).click(); await pickTime(page, '4 PM'); const name = page.getByLabel('Class name', { exact: true }); await name.fill('Beginners');
  await button(page, '+ Add this class').dblclick(); await expect(page.getByText('Added so far', { exact: true })).toBeVisible(); await expect(name).toHaveValue('');
  await button(page, '+ Add this class').click(); await expect(page.getByText('My class', { exact: true })).toHaveCount(0);
  await page.waitForTimeout(500); // a person fills in the next class slower than the 400 ms in which a second tap is ignored (SECOND_TAP_MS)
  for (const d of ['Mon', 'Wed']) await button(page, d).click(); await pickTime(page, '4 PM'); await name.fill('Advanced'); await button(page, 'Add anyway').click(); await expect(name).toHaveValue(''); await button(page, 'Preview my week').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible();
  await expect(page.getByText('Beginners', { exact: true })).toHaveCount(1); await expect(page.getByText('Advanced', { exact: true })).toHaveCount(1); await expect(page.getByText('My class', { exact: true })).toHaveCount(0);
});
test('13369: a typed week is not lost on Back without the question; reading it asks nothing', async ({ page }) => {
  await atStepThree(page); await button(page, '✋ Manual').click(); const name = page.getByLabel('Class name', { exact: true }); await name.fill('Beginners');
  await button(page, 'Back').click(); await expect(ask(page)).toBeVisible(); await button(page, 'Keep editing').click(); await expect(name).toHaveValue('Beginners'); await name.fill('');
  // V6.4: the words are written in a sheet, which asks in its own words (V6-R-56).
  await button(page, '⌨ Text').click(); await button(page, 'Tap to write').click(); const box = page.getByLabel('Your classes in your own words', { exact: true }), lose = page.getByText('Leave without saving your words?', { exact: true }); await box.fill('Mon Wed 4pm Beginners');
  await button(page, 'Close').click(); await expect(lose).toBeVisible(); await button(page, 'Keep writing').click(); await expect(box).toHaveValue('Mon Wed 4pm Beginners');
  await back(page); await expect(lose).toBeVisible(); await button(page, 'Keep writing').click();
  await button(page, 'Set up my classes').click(); await expect(sheet(page).getByText('Mon · Wed · 4 PM', { exact: true })).toBeVisible({ timeout: 8000 }); await expect(lose).toHaveCount(0);
});
test('13369: a name typed by hand is asked about too; adding the class from an empty day asks nothing', async ({ page }) => {
  await C.open(page); await C.toClasses(page); await page.getByRole('button', { name: /^Tue/ }).first().click(); await button(page, '+ Add a class').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
  await pickTime(page, '4 PM'); await page.getByLabel('Class name', { exact: true }).fill('Clay'); await button(page, 'Cancel').click(); await expect(ask(page)).toBeVisible(); await button(page, 'Keep editing').click();
  await button(page, '+ Add this class').click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(ask(page)).toHaveCount(0);
});
test('13350: “Remind me later” says when it will ask again', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] } });
  await button(page, /Remind me later/).click(); await expect(page.getByTestId('v6-notif')).toBeVisible(); await expect(page.getByTestId('v6-toast')).toHaveText('Okay. We’ll ask again next time');
  // The promise stands behind it (P125, 24 Dec): what was put off waits here, and nothing says that all is done. No red dot: "We won't nag".
  await expect(page.getByText('All caught up', { exact: true })).toHaveCount(0); await button(page, /Pick up with your next class/).click(); await expect(page.getByTestId('v6-plan')).toBeVisible();
});
test('13350: with nothing put off, Notifications is V6’s own', async ({ page }) => {
  await openToday(page, SUBJECTS[0], {}); await button(page, 'Notifications').click(); await expect(page.getByText('All caught up', { exact: true })).toBeVisible(); await expect(button(page, /Pick up with your next class/)).toHaveCount(0);
});
test('13350: on a phone where the app stays open, the next day asks again', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { coach_persona: [{ prefs: { lastSeenAt: at('2026-11-01', '09:00') } }] } });
  await button(page, /Remind me later/).click(); await page.getByRole('button', { name: 'Today', exact: true }).first().click(); await expect(button(page, /Remind me later/)).toHaveCount(0); await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date(at('2026-12-22', '09:00'))); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(button(page, /Remind me later/)).toBeVisible();
});
const NOTE = { id: 'i1', student_id: null, name_unclear: false, text: 'We practised shading today.', status: 'pending', scope: 'batch', flag_category: null };
const family = (i: number, status: string) => ({ student_id: `k${i}`, student_name: 'x', status, link_id: status === 'connected' ? `l${i}` : null, request_id: null, held_count: 0, oldest_held_expires_at: null });
for (const [connected, words] of [[4, '2 families are not connected yet. Their updates wait for up to 30 days.'], [6, '']] as const) test(`13339: Approve and send all, ${connected} of 6 families connected: Sent ${words ? 'says who waits' : 'says nothing more'}`, async ({ page }) => {
  const six = [0, 1, 2, 3, 4, 5];
  await openToday(page, SUBJECTS[0], { tables: { voice_drafts: [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [NOTE] }], feedback_facts: [] },
    rpcs: { save_observation: { id: 'i1', revision: 1, status: 'recorded' }, queue_parent_feedback: six.map(() => ({})), finish_voice_draft: null, get_coach_families: six.map(i => family(i, i < connected ? 'connected' : 'not_invited')) } });
  await button(page, /Approve and send all/).click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await calls(page)).filter(([n]) => n === 'queue_parent_feedback')).toHaveLength(1);
  if (words) await expect(page.getByText(words, { exact: true })).toBeVisible(); else await expect(page.getByText(/not connected yet/)).toHaveCount(0);
});
test('13339: Sent opens at once while the families are still being read; who waits is added when it is known', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { voice_drafts: [{ id: 'd1', voice_notes: { batch_id: 'b1' }, voice_draft_items: [NOTE] }], feedback_facts: [] },
    rpcs: { save_observation: { id: 'i1', revision: 1, status: 'recorded' }, queue_parent_feedback: [0, 1, 2, 3, 4, 5].map(() => ({})), finish_voice_draft: null, get_coach_families: [0, 1, 2, 3, 4, 5].map(i => family(i, i < 4 ? 'connected' : 'not_invited')) } });
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (input: any, init: any) => { if (String(input?.url ?? input).includes('/rpc/get_coach_families')) await new Promise<void>(answer => { w.__answer = answer; }); return inner(input, init); }; });
  await button(page, /Approve and send all/).click(); await expect(page.getByTestId('v6-sent')).toBeVisible({ timeout: 3000 }); await expect(page.getByText(/not connected yet/)).toHaveCount(0);
  await page.waitForFunction(() => !!(window as any).__answer); await page.evaluate(() => (window as any).__answer()); await expect(page.getByText(/^2 families are not connected yet/)).toBeVisible();
});
test('13338: a saved idea can be seen again, from Ideas; Back returns there', async ({ page }) => {
  const { more: [first, second] } = await C.lesson('drawing');
  await C.open(page); await C.press(page, 'Explore Class Activities', 'ideas'); const door = page.getByRole('button', { name: /^Your saved ideas/ }); await expect(door).toHaveCount(0);
  await page.getByText(first.title, { exact: true }).click(); await expect(door).toContainText('1 idea'); await door.click();
  const list = page.getByTestId('v6-saved-ideas'); await expect(list).toContainText(first.title); await expect(list).toContainText(first.objective); await expect(list).not.toContainText(second.title);
  await back(page); await expect(list).toHaveCount(0); await expect(page.getByText(second.title, { exact: true })).toBeVisible();
});
const row = (item_id: string, date: string) => ({ item_id, state: 'saved', state_on: date, saved_on: date }), DRAFT = 'Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children.';
test('13338: what was saved before is there too: a course activity with its steps, and a growth step that opens its page', async ({ page }) => {
  await C.open(page, { data: { ...C.week(), coach_saved_items: [row('dr-a-circle', '2026-12-20'), row('growth.trial-session', '2026-12-19'), row('gone.idea', '2026-12-18')] } });
  await C.press(page, 'Explore Class Activities', 'ideas'); await page.getByRole('button', { name: /^Your saved ideas/ }).click(); const list = page.getByTestId('v6-saved-ideas');
  await expect(list).toContainText('One circle, five creations'); await expect(list).not.toContainText('gone.idea'); await expect(list).not.toContainText(DRAFT); await C.fits(page, 'ideas', 390); await list.getByRole('button', { name: /trial session/ }).click(); await expect(page.getByTestId('v6-opps')).toBeVisible();
});
test('13338: a sport’s saved ideas carry the draft notice, and none that Ideas itself may not offer comes back', async ({ page }) => {
  await C.open(page, { subject: 'gymnastics', data: { ...C.week(), coach_saved_items: [row('gy-a-balance', '2026-12-20'), row('gy-a-roll', '2026-12-19')] } });
  await C.press(page, 'Explore Class Activities', 'ideas'); const door = page.getByRole('button', { name: /^Your saved ideas/ }); await expect(door).toContainText('1 idea'); await door.click();
  const list = page.getByTestId('v6-saved-ideas'); await expect(list).toContainText('Balance explorer'); await expect(list).not.toContainText('Log roll lanes'); await expect(list.getByText(DRAFT, { exact: true })).toBeVisible();
});
