// Back, "Leave without saving?" and what is still on its way when the coach has gone (QA-DEF-14900 to 14904). Fictional names only.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, SUBJECTS, button, people, sent, signIn, tab, uuid } from './studentsBackend';
import { openMenu, openToday } from './w6-support';
import { open as openWeek, press, sent as told, toClasses } from './classesFixture';
import { SUBJECTS as WHO, calls, go as goTo, open as openPage } from './identityFixture';

/** One request waits for `__go(how)`: 'lost', it never reached the server; 'answer', it did. */
const hold = (page: Page, part: string) => page.evaluate(part => { const w = window as any, inner = window.fetch.bind(window); let first = true; window.fetch = async (i: any, o?: any) => {
  if (!String(i?.url ?? i).includes(part) || !first) { if (w.__down && String(i?.url ?? i).includes(part)) throw new TypeError('Failed to fetch'); return inner(i, o); } first = false; const how = await new Promise(done => { w.__go = done; }); if (how === 'lost') { w.__down = true; throw new TypeError('Failed to fetch'); } return inner(i, o); }; }, part);
const go = async (page: Page, how: 'lost' | 'answer') => { await page.evaluate(h => (window as any).__go(h), how); await page.waitForTimeout(300); };

for (const then of ['Keep editing', 'Leave'] as const) test(`a class is not cancelled behind "Leave without saving?"; ${then} (QA-DEF-14901)`, async ({ page }) => {
  await openWeek(page); await toClasses(page); await press(page, /, Beginners,/); await press(page, /^Cancel the class/); await page.getByLabel('Reason (parents will read it)', { exact: true }).fill('Rain'); await hold(page, 'v6_child_spellings');
  await press(page, 'Cancel and tell parents'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible(); await go(page, 'answer'); await page.waitForTimeout(500);
  expect(await told(page, 'cancel_class')).toEqual([]); await page.waitForTimeout(500); await press(page, then); await page.waitForTimeout(700); expect(await told(page, 'cancel_class')).toEqual([]); expect(await told(page, 'send_batch_announcement')).toEqual([]);
  if (then === 'Leave') { await expect(page.getByTestId('v6-sheet')).toHaveCount(0); return; }
  await expect(page.getByLabel('Reason (parents will read it)', { exact: true })).toHaveValue('Rain'); await press(page, 'Cancel and tell parents'); await expect(page.getByText('Class cancelled. Parents have been told')).toBeVisible(); expect(await told(page, 'cancel_class')).toHaveLength(1);
});

const connected = () => people(SUBJECTS[0], { families: [{ student_id: KID(0), student_name: 'Aarav', status: 'connected', link_id: 'l1', held_count: 0 }], family_thread_states: [], family_messages: [{ id: 'm1', link_id: 'l1', sender: 'parent', body: 'Will there be class on Friday?', created_at: '2026-12-21T03:00:00Z' }] });
const talk = async (page: Page) => { await button(page, 'Next steps').click(); await button(page, /Messages with Aarav’s family$/).click(); await expect(page.getByText('Will there be class on Friday?', { exact: true })).toBeVisible(); };
test('a private message that did not arrive after leaving: said at once, and kept in the conversation (QA-DEF-14900)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: connected() }); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await talk(page); await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await hold(page, 'send_family_message'); await button(page, 'Send message').click(); await page.waitForTimeout(200); await button(page, 'Back').click();
  await expect(button(page, /Messages with Aarav’s family$/)).toBeVisible(); await go(page, 'lost'); await expect(page.getByText('Your message to Aarav’s family did not arrive. It is kept in the conversation.', { exact: true })).toBeVisible(); await page.evaluate(() => { (window as any).__down = false; });
  await talk(page); await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Yes, at 4 PM.'); await expect(page.getByText('Your message did not arrive. It is kept here; try again.', { exact: true })).toBeVisible();
  await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible(); expect(await sent(page, 'send_family_message')).toHaveLength(1); await button(page, 'Back').click(); await talk(page); await expect(page.getByLabel('Message', { exact: true })).toHaveValue('');
});
test('opened again while the message is still on its way: it comes back into the field when it is lost', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: connected() }); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await talk(page); await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await hold(page, 'send_family_message'); await button(page, 'Send message').click(); await page.waitForTimeout(200); await button(page, 'Back').click();
  await talk(page); await expect(page.getByLabel('Message', { exact: true })).toHaveValue(''); await go(page, 'lost'); await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Yes, at 4 PM.');
});

const note = { id: uuid(731), batch_id: BATCH, note: 'Mira S held the brush well.', revision: 2, audience: 'student', student_ids: [KID(1)], coach_name: 'Fictional Coach' };
test('Today does not say that a message waits which has gone after leaving Review (QA-DEF-14902)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: [], v6_waiting_for_owner: [note] }) }); await button(page, 'Review one by one').click(); await expect(button(page, 'Approve and send')).toBeVisible(); await hold(page, 'queue_parent_feedback'); await button(page, 'Approve and send').click(); await page.waitForTimeout(300); await button(page, 'Back').click();
  await expect(page.getByText(/update is waiting/i)).toBeVisible(); await page.evaluate(() => { (window as any).__data.v6_waiting_for_owner = []; }); await go(page, 'answer'); await expect(page.getByText(/update is waiting/i)).toHaveCount(0);
});
const SPELT = 'rpc v6_child_spellings', said = (written: string) => ({ scripts: ['latin', 'devanagari'], said: [{ student: KID(3), script: 'devanagari', written }] });
for (const act of ['Save', 'Take it away'] as const) test(`the names sheet: after ${act} the focus is beside the answer (QA-DEF-14903)`, async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { [SPELT]: [said('कबीर')], 'rpc v6_save_child_spelling': [null] }) }); await tab(page, 'Students'); await page.getByText('Kabir', { exact: true }).click(); await button(page, /^In your language/).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  if (act === 'Save') { await page.getByLabel('Kabir in your language', { exact: true }).fill('कबिर'); } await button(page, act).focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await page.waitForTimeout(600);
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid=v6-spelling]'))).toBe(true);
});
test('the names sheet on a slow phone: it takes two seconds to close, and the focus is beside the answer all the same (QA-DEF-15019)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { [SPELT]: [said('कबीर')], 'rpc v6_save_child_spelling': [null] }) }); await tab(page, 'Students'); await page.getByText('Kabir', { exact: true }).click(); await button(page, /^In your language/).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await page.addStyleTag({ content: '* { animation-duration: 2s !important; }' }); await button(page, 'Take it away').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await expect(page.getByTestId('v6-sheet')).toHaveCount(1); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-testid=v6-spelling]'))).toBe(true);
});
test('Review of a saved note: once the names are read, the line that they could not be read goes (QA-DEF-14904)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: [], v6_waiting_for_owner: [{ ...note, note: 'कब्बू ने अच्छा गाया' }] }) });
  await page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/queue_parent_feedback') ? new Response(JSON.stringify({ code: '22023', message: 'This note names another child. Take that name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await button(page, 'Review one by one').click(); const line = page.getByText(/^We could not check the children’s names/); await expect(line).toBeVisible(); await button(page, 'Approve and send').click(); await page.waitForTimeout(800); await expect(line).toBeVisible();
  await page.evaluate(([k, v]) => { (window as any).__data[k as string] = [v]; }, [SPELT, said('कब्बू')] as const); await button(page, 'Approve and send').click(); await expect(page.getByText(/^About “कब्बू”: /)).toBeVisible(); await expect(line).toHaveCount(0);
});
test('a reply to an enquiry is not copied behind "Leave without saving?", and can be sent after "Keep editing" (QA-DEF-14901)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await openToday(page, SUBJECTS[0], { tables: { visitor_requests: [{ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya' }] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: { scripts: [], said: [] } } });
  await page.evaluate(() => { navigator.clipboard.writeText('before'); const w = window as any, inner = window.fetch.bind(window), wait = new Promise(done => { w.__go = done; }); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith('/rpc/v6_child_spellings')) await wait; return inner(i, o); }; }); const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, 'Reply to Priya').first().click(); await page.getByLabel('Your message', { exact: true }).fill('Please come on Saturday.'); await page.waitForTimeout(1200); await button(page, 'Approve and copy').click(); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible();
  await go(page, 'answer'); await page.waitForTimeout(700); expect(await copied()).toBe('before'); await press(page, 'Keep editing'); await page.waitForTimeout(500); await button(page, 'Approve and copy').click(); await expect.poll(copied).toBe('Please come on Saturday.');
});

const published = async (page: Page) => (await calls(page)).map(c => c.name).filter(n => /^(save|publish)_coach_page$/.test(n)), leaving = (page: Page) => page.getByText('Leave without saving?', { exact: true });
for (const act of ['Save', 'Publish'] as const) test(`the public page is not changed or published behind "Leave without saving?" (${act}, QA-DEF-14951)`, async ({ page }) => {
  await openPage(page, WHO[0], { live: act === 'Save' }); await goTo(page, 'page'); await page.getByRole('button', { name: /^Correct what parents read/ }).click(); await page.getByLabel('Area', { exact: true }).fill('Koramangala'); await hold(page, '/students'); await button(page, act === 'Save' ? act : 'Publish my page').click(); await page.waitForTimeout(200);
  await page.goBack(); await expect(leaving(page)).toBeVisible(); await go(page, 'answer'); await page.waitForTimeout(700); expect(await published(page)).toEqual([]);
  await press(page, 'Keep editing'); await page.waitForTimeout(500); await expect(page.getByLabel('Area', { exact: true })).toHaveValue('Koramangala'); await button(page, act === 'Save' ? act : 'Publish my page').click(); await expect.poll(() => published(page)).toContain('publish_coach_page');
});
test('a message lost while another is being written is shown in the conversation and can go after it (QA-DEF-14952)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: connected() }); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await talk(page); const box = page.getByLabel('Message', { exact: true }); await box.fill('Yes, at 4 PM.'); await hold(page, 'send_family_message'); await button(page, 'Send message').click(); await page.waitForTimeout(200); await button(page, 'Back').click();
  await talk(page); await box.fill('And bring'); await go(page, 'lost'); await page.evaluate(() => { (window as any).__down = false; }); await expect(page.getByText('Yes, at 4 PM.', { exact: true })).toBeVisible(); await box.fill('And bring a hat.'); await expect(page.getByText('Yes, at 4 PM.', { exact: true })).toBeVisible(); await expect(page.getByText('Send or clear the words below first. Then you can send this one again.', { exact: true })).toBeVisible();
  await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible(); await button(page, 'Put it back in the box').click(); await expect(box).toHaveValue('Yes, at 4 PM.'); await button(page, 'Send message').click(); await expect(box).toHaveValue(''); expect(await sent(page, 'send_family_message')).toHaveLength(2);
});
test('it arrived, but neither its answer nor the conversation can be read: not "did not arrive" (QA-DEF-14954)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: connected() }); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await talk(page); await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await hold(page, 'send_family_message'); await button(page, 'Send message').click(); await page.waitForTimeout(200); await button(page, 'Back').click();
  await page.evaluate(() => { const inner = window.fetch; window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes('family_messages')) throw new TypeError('Failed to fetch'); return inner(i, o); }; }); await go(page, 'lost');
  await expect(page.getByText('We don’t know yet if your message to Aarav’s family arrived. It is kept in the conversation. Sending it again does not save it twice.', { exact: true })).toBeVisible({ timeout: 15000 });
});
test('feedback changed after a lost answer, and the first had gone: said, and sent as a correction only when asked (QA-DEF-14950)', async ({ page }, info) => {
  await signIn(page, SUBJECTS[0]); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await button(page, 'Mira S').click(); const box = page.getByLabel('Write feedback', { exact: true }), asked = () => sent(page, 'queue_parent_feedback'); await box.fill('Mira drew a tree.'); await button(page, 'Preview message').click();
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); w.__quiet = true; window.fetch = async (i: any, o?: any) => { const r = await inner(i, o); if (w.__quiet && String(i?.url ?? i).includes('queue_parent_feedback')) throw new TypeError('Failed to fetch'); return r; }; });
  await page.waitForTimeout(600); await button(page, 'Approve and send').click(); await expect(page.getByText(/^We don’t know yet if this was sent\./)).toBeVisible(); const first = (await asked()).at(-1)![1].target_request, before = (await asked()).length;
  await page.evaluate(id => { const w = window as any, inner = window.fetch; w.__quiet = false; w.__data.observations = [{ id, revision: 1 }]; w.__data.parent_feedback_handoffs = [{ id: 'h1' }];
    window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith('/rpc/save_observation') && JSON.parse(o.body).target_observation === id) { return new Response(JSON.stringify({ code: 'P0409', message: 'Observation changed; reload' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); } return inner(i, o); }; }, first);
  await button(page, 'Edit').click(); await box.fill('Mira drew a tall tree.'); await button(page, 'Preview message').click(); await page.waitForTimeout(600); await button(page, 'Approve and send').click(); await expect(page.getByText(/^Your first message has already gone/)).toBeVisible(); expect(await asked()).toHaveLength(before);
  await page.waitForTimeout(600); await page.screenshot({ path: info.outputPath('correction.png') }); await button(page, 'Approve as a correction').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await asked()).at(-1)![1].target_request).not.toBe(first);
});
