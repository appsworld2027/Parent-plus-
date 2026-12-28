// V6-SCR-29 Review and approve compared with the locked prototype, and the lane's hard rules on screen. V6-ACT-51 and 52, V6-R-24, V6-R-26, AGENTS.md A8.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, uuid, v6On, type Data, type Setup, type Who } from './studentsBackend';

const TOPIC: Record<string, string> = { drawing: 'Shapes to characters', phonetics: 'Letter sounds A, B, C', gymnastics: 'Balance and body control', football: 'Ball control and confidence' };
const HOME: Record<string, string> = { drawing: 'Draw one circle and turn it into three things.', phonetics: 'Find three things at home that start with the sound A.', gymnastics: 'Hold a one-leg balance for ten seconds, near a wall.', football: 'Ten minutes of ball juggling with either foot.' };
/** V6.6 chooses nothing by itself: the coach's choices, as `preview` makes them. */
const chose = (who: Who) => `S.fb.skills=[${JSON.stringify(who.skills[0])}];S.fb.conf='Steady';S.fb.eff='Good'`;
async function preview(page: Page, who: Who = SUBJECTS[0], setup: Setup = {}, child?: string) {
  await signIn(page, who, setup); await tab(page, 'Feedback'); for (const b of [...(child ? [child] : []), who.skills[0], 'Steady', 'Effort: Good']) await button(page, b).click();
  await page.getByLabel('Topic covered', { exact: true }).fill(TOPIC[who.id]); await page.getByLabel('Next step', { exact: true }).fill('keep practising');
  await page.getByLabel('Try at home', { exact: true }).fill(HOME[who.id]);
  await button(page, 'Preview message').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
}
const note = (id: number, student_id: string | null, text: string, more = {}) => ({ id: uuid(id), student_id, name_unclear: false, text, status: 'pending', scope: student_id ? 'student' : 'batch', flag_category: null, ...more });
const draft = (id: number, items: unknown[]) => ({ id: uuid(id), created_at: `2026-12-23T11:${id % 60}:00Z`, academy_id: 'academy-test', voice_note_id: uuid(id + 50), voice_notes: { batch_id: BATCH }, voice_draft_items: items });
const waiting = async (page: Page, drafts: unknown[], extra: Data = {}) => { await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { voice_drafts: drafts, class_sessions: [], ...extra }) }); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const approve = (page: Page) => button(page, 'Approve and send').click();

for (const who of SUBJECTS) {
  test(`a group message matches V6, ${who.id}`, async ({ page, browser }, info) => { await preview(page, who); expect(await same(page, await v6On(browser, who, 'review', chose(who)), 'review', n => info.outputPath(n))).toEqual([]); });
  test(`a child’s message matches V6, ${who.id}`, async ({ page, browser }, info) => { await preview(page, who, {}, who.kids[1]); expect(await same(page, await v6On(browser, who, 'review', `${chose(who)};S.fb.who=${JSON.stringify(who.kids[1])}`), 'review', n => info.outputPath(n))).toEqual([]); });
}
test('nothing leaves before Approve and send, then exactly the words on the screen do, once (V6-R-24)', async ({ page }) => {
  await preview(page); expect(await sent(page)).toEqual([]); const words = await page.getByText(/^Today the group worked on/).textContent();
  await button(page, 'Approve and send').dblclick(); await expect(page.getByTestId('v6-sent')).toBeVisible();
  const saved = await sent(page, 'save_observation'); expect(saved.length).toBe(1); expect(saved[0][1]).toMatchObject({ note_text: words, audience_kind: 'batch', desired_status: 'recorded' }); expect(saved[0][1].recipient_ids.length).toBe(6);
});
test('a child’s message goes to that child’s family only (V6-R-26)', async ({ page }) => {
  await preview(page, SUBJECTS[0], {}, 'Mira S'); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible();
  expect((await sent(page, 'queue_parent_feedback')).map(x => x[1].selected_students)).toEqual([[KID(1)]]); expect((await sent(page, 'save_observation'))[0][1]).toMatchObject({ audience_kind: 'student', recipient_ids: [KID(1)] });
});
test('a message that names another child is refused and stays with the coach (V6-R-26)', async ({ page }) => {
  await signIn(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); const box = page.getByLabel('Write feedback', { exact: true });
  await box.fill('Kabir was kind today'); await button(page, 'Preview message').click(); await approve(page); await expect(page.getByText(/cannot name a child/)).toBeVisible();
  await button(page, 'Edit').click(); await button(page, 'Aarav').click(); await button(page, 'Preview message').click(); await approve(page); await expect(page.getByText(/This note names another child/)).toBeVisible(); expect(await sent(page)).toEqual([]);
});
test('the server knows a name that this screen does not: "No child is named" does not stand beside its refusal, and only what this screen offers is advised (QA-DEF-13493, 13715)', async ({ page }) => {
  await preview(page); await expect(page.getByText(/^Group message\. No child is named\./)).toBeVisible();
  await page.evaluate(() => { const real = window.fetch; window.fetch = async (u, o) => (String((u as Request).url ?? u).includes('/rpc/save_observation') ? new Response(JSON.stringify({ code: '22023', message: 'A message to a class cannot name a child. Take the name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : real(u, o)); });
  await approve(page); await expect(page.getByText(/it cannot name a child/)).toBeVisible(); await expect(page.getByText(/No child is named/)).toHaveCount(0); await expect(page.getByText(/^Group message\./)).toBeVisible(); await expect(page.getByText(/skip it/)).toHaveCount(0); expect(await sent(page)).toEqual([]);
});
test('a failed send says so, keeps the words, and the next try is the same message', async ({ page }) => {
  await preview(page); await page.evaluate(() => { (window as any).__broken = ['queue_parent_feedback']; }); await approve(page); await expect(page.getByText('Could not send to parents. Try again.', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__broken = []; }); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible();
  expect(new Set((await sent(page, 'save_observation')).map(x => x[1].target_observation)).size).toBe(1);
});
test('no request and no link of this flow goes to WhatsApp (A8)', async ({ page }) => {
  const out: string[] = []; page.on('request', r => out.push(r.url())); page.on('popup', p => out.push(p.url())); await preview(page); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible();
  expect(out.filter(u => /whatsapp|wa\.me/i.test(u))).toEqual([]); expect(await page.locator('a[href*="wa.me"],a[href*="whatsapp"]').count()).toBe(0);
});
test('waiting updates: one draft at a time, each family its own words, then on to the next', async ({ page }) => {
  await waiting(page, [draft(701, [note(711, null, 'Today the group worked well together.'), note(712, KID(1), 'Showed real focus today.')]), draft(702, [note(721, KID(2), 'Tried a new brush.')])]);
  await expect(page.getByText('Private to Mira S’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText('Tried a new brush.', { exact: true })).toHaveCount(0); expect(await sent(page)).toEqual([]);
  await approve(page); await expect(page.getByText('Sent. 1 more to read', { exact: true })).toBeVisible(); await expect(page.getByText('Tried a new brush.', { exact: true })).toBeVisible();
  expect((await sent(page, 'queue_parent_feedback')).map(x => x[1].selected_students.length)).toEqual([6, 1]); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible();
});
/** Two waiting drafts; the first two families are not connected yet. */
const twoDrafts = (page: Page, last: unknown) => waiting(page, [draft(701, [note(711, KID(0), 'Shared the paints.')]), draft(702, [last])], { families: [0, 1, 2, 3, 4, 5].map(i => ({ student_id: KID(i), status: i < 2 ? 'none' : 'connected' })) });
test('one by one: the last screen counts the waiting families of every draft that went (QA-DEF-14605)', async ({ page }) => {
  await twoDrafts(page, note(721, KID(1), 'Tried a new brush.')); await approve(page); await expect(page.getByText('Sent. 1 more to read', { exact: true })).toBeVisible(); await approve(page);
  await expect(page.getByTestId('v6-sent')).toBeVisible(); await expect(page.getByText('2 families are not connected yet.', { exact: false })).toBeVisible();
});
test('one by one: closing the last draft still tells what went before it (QA-DEF-14605)', async ({ page }) => {
  await twoDrafts(page, note(721, KID(3), 'Kabir hurt his hand.', { flag_category: 'injury' })); await approve(page); await expect(page.getByText('Sent. 1 more to read', { exact: true })).toBeVisible(); await button(page, 'Close without sending').click();
  await expect(page.getByTestId('v6-sent')).toBeVisible(); await expect(page.getByText('1 family is not connected yet.', { exact: false })).toBeVisible();
});
test('waiting updates: an unclear name is settled first; one can be left out; a safety note never goes', async ({ page }) => {
  await waiting(page, [draft(701, [note(711, null, 'Mira was brave.', { scope: 'student', name_unclear: true }), note(712, KID(0), 'Shared the paints.'), note(713, KID(3), 'Kabir hurt his hand.', { flag_category: 'injury' })])]);
  await expect(page.getByText('This is about a child’s safety. It is never sent to parents. Follow it up yourself.', { exact: true })).toBeVisible();
  await approve(page); await expect(page.getByText('Choose who this is about first', { exact: true })).toBeVisible(); expect(await sent(page)).toEqual([]);
  await button(page, 'Mira K').click(); await button(page, 'Edit').click(); await page.getByLabel('Message for Mira K', { exact: true }).fill('Mira K was brave today.'); await button(page, 'Don’t send this one').last().click(); await button(page, 'Done').click(); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible();
  expect((await sent(page, 'save_observation')).map(x => [x[1].note_text, x[1].recipient_ids])).toEqual([['Mira K was brave today.', [KID(2)]]]); expect((await sent(page, 'finish_voice_draft'))[0][1]).toMatchObject({ approved_items: [uuid(711)], skipped_items: [uuid(712), uuid(713)] });
});
test('only a safety note: it can be closed, and nothing is sent', async ({ page }) => {
  await waiting(page, [draft(701, [note(713, KID(3), 'Kabir hurt his hand.', { flag_category: 'injury' })])]); await expect(button(page, 'Approve and send')).toHaveCount(0);
  await button(page, 'Close without sending').click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect((await sent(page)).map(x => x[0])).toEqual(['discard_voice_note']);
});
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await preview(page, SUBJECTS[1], { size }); expect(await cutOff(page, 'review', width)).toEqual([]); });
test('an invited coach is told plainly that the words wait for the owner, never that they were sent', async ({ page }) => {
  await preview(page, SUBJECTS[0], { role: 'coach', data: people(SUBJECTS[0], { families: null }) }); await expect(button(page, 'Approve and send')).toHaveCount(0);
  await expect(page.getByText('Your academy’s owner sends messages to parents. Yours is saved for them.', { exact: true })).toBeVisible(); await button(page, 'Approve and save for the owner').click();
  await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible(); await expect(page.getByText('No parent has seen it.', { exact: false })).toBeVisible(); await expect(page.getByText(/^Sent/)).toHaveCount(0); await expect(page.getByTestId('v6-sent')).toHaveCount(0);
  expect((await sent(page)).map(x => x[0])).toEqual(['save_observation', 'v6_ask_owner']); await button(page, 'Back to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('an invited coach with voice drafts of their own: one by one, saved for the owner; Today offers no "send all" (QA-DEF-14206)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { role: 'coach', data: people(SUBJECTS[0], { class_sessions: [], voice_drafts: [draft(701, [note(711, KID(1), 'Showed real focus today.')]), draft(702, [note(721, KID(2), 'Tried a new brush.')])] }) });
  await expect(page.getByText('Showed real focus today.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send all')).toHaveCount(0); await button(page, 'Review one by one').click();
  await button(page, 'Approve and save for the owner').click(); await expect(page.getByText('Saved for the owner. 1 more to read', { exact: true })).toBeVisible(); await expect(page.getByText('Tried a new brush.', { exact: true })).toBeVisible(); await button(page, 'Approve and save for the owner').click();
  await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible(); expect((await sent(page)).map(x => x[0]).filter(n => n !== 'v6_ordinary_words')).toEqual(['save_observation', 'v6_ask_owner', 'finish_voice_draft', 'save_observation', 'v6_ask_owner', 'finish_voice_draft']);
});
test('an invited coach: when the owner cannot be asked, the draft stays open and nobody reads "sent" (QA-DEF-14206)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { role: 'coach', data: people(SUBJECTS[0], { class_sessions: [], voice_drafts: [draft(701, [note(711, KID(1), 'Showed real focus today.')])] }) }); await button(page, 'Review one by one').click();
  await page.evaluate(() => { (window as any).__broken = ['v6_ask_owner']; }); await button(page, 'Approve and save for the owner').click(); await expect(page.getByText('This could not be saved for the owner. Try again; nothing is saved twice.', { exact: true })).toBeVisible(); expect((await sent(page, 'finish_voice_draft')).length).toBe(0);
  await page.evaluate(() => { (window as any).__broken = []; }); await button(page, 'Approve and save for the owner').click(); await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible();
});
for (const role of ['coach', undefined] as const) test(`a safety line: ${role ? 'an invited coach is told to tell the owner, who does not see it' : 'the owner reads only their own words'} (review of P266)`, async ({ page }) => {
  await signIn(page, SUBJECTS[0], { role, data: people(SUBJECTS[0], { class_sessions: [], voice_drafts: [draft(701, [note(711, KID(1), 'Hurt her hand.', { flag_category: 'injury' }), note(712, KID(2), 'Tried a new brush.')])] }) }); await button(page, 'Review one by one').click();
  await expect(page.getByText('Hurt her hand.', { exact: true })).toBeVisible(); await expect(page.getByText('It is never sent to parents. Follow it up yourself.', { exact: false })).toBeVisible();
  await expect(page.getByText('Tell the academy owner yourself.', { exact: false })).toHaveCount(role ? 1 : 0);
  await button(page, role ? 'Approve and save for the owner' : 'Approve and send').click(); await expect.poll(async () => (await sent(page, 'finish_voice_draft')).length).toBe(1); expect(JSON.stringify(await sent(page, 'save_observation'))).not.toContain('Hurt');
});
const saved = (id: number, note: string, kids: string[], audience = 'student') => ({ id: uuid(id), batch_id: BATCH, note, revision: 2, audience, student_ids: kids, coach_name: 'Fictional Coach' });
/** Review asks the server what waits. Today leads there while a voice draft waits; it is taken away first, so only the saved messages are left. */
const answering = async (page: Page, data: Data, role?: 'coach') => {
  await signIn(page, SUBJECTS[0], { role, data: people(SUBJECTS[0], { marker: [1], class_sessions: [], voice_drafts: [draft(701, [note(711, null, 'Today the group worked well.')])], ...data }) });
  await page.evaluate(() => { (window as any).__data.voice_drafts = []; }); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
};
test('with the marker the coach is told it waits for the owner', async ({ page }) => {
  await preview(page, SUBJECTS[0], { role: 'coach', data: people(SUBJECTS[0], { families: null, marker: [1] }) }); await button(page, 'Approve and save for the owner').click(); await expect(page.getByText('No parent has seen it. It waits for your academy’s owner.', { exact: true })).toBeVisible();
});
test('the owner reads a coach’s saved words and sends exactly those, to that child’s family, once', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Mira S held the brush well.', [KID(1)])] }); await expect(page.getByText('Mira S held the brush well.', { exact: true })).toBeVisible(); await expect(page.getByText('Written by Fictional Coach', { exact: true })).toBeVisible(); expect(await sent(page)).toEqual([]);
  await button(page, 'Approve and send').dblclick(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await sent(page, 'queue_parent_feedback')).map(x => x[1])).toEqual([expect.objectContaining({ target_observation: uuid(731), expected_revision: 2, selected_students: [KID(1)] })]); expect(await sent(page, 'save_observation')).toEqual([]);
});
test('the owner can say no: it goes back to the coach and nothing is sent', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Mira S held the brush well.', [KID(1)])] }); await button(page, 'Don’t send. Give it back').click(); await expect(page.getByText('Not sent. The coach will see it.', { exact: true })).toBeVisible(); expect((await sent(page)).map(x => x[0])).toEqual(['v6_give_back']);
});
test('a saved message that names another child cannot be sent, only given back', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Kabir led the group.', [KID(0), KID(1)], 'batch')] }); await expect(page.getByText(/This message names a child/)).toBeVisible(); await expect(button(page, 'Approve and send')).toBeDisabled();
});
test('a failed send keeps the message with the owner and asks to read it again', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Mira S held the brush well.', [KID(1)])] }); await page.evaluate(() => { (window as any).__broken = ['queue_parent_feedback']; }); await button(page, 'Approve and send').click(); await expect(page.getByText(/^Not sent\. The words may have changed/)).toBeVisible(); await expect(page.getByTestId('v6-sent')).toHaveCount(0);
});
test('the coach hears it was not sent, rewrites it, and only then is the old one put away', async ({ page }) => {
  await answering(page, { families: null, v6_given_back: [saved(731, 'Mira S held the brush well.', [KID(1)])] }, 'coach'); await expect(page.getByText('Your academy’s owner did not send this. No parent has seen it.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toHaveCount(0);
  await button(page, 'Write it again').click(); await expect(page.getByLabel('Write feedback', { exact: true })).toHaveValue('Mira S held the brush well.'); await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'true'); expect(await sent(page)).toEqual([]);
  await page.getByLabel('Write feedback', { exact: true }).fill('Mira S tried a new brush.'); await button(page, 'Preview message').click(); await button(page, 'Approve and save for the owner').click(); await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible();
  expect((await sent(page)).map(x => [x[0], x[1].target_observation === uuid(731)])).toEqual([['save_observation', false], ['v6_ask_owner', false], ['v6_give_back_seen', true]]);
});
test('an old screen cannot send a message that was already given back: the owner reads that nothing is waiting', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Mira S held the brush well.', [KID(1)])] }); await page.evaluate(() => { (window as any).__data.v6_waiting_for_owner = []; }); await button(page, 'Approve and send').click();
  await expect(page.getByText('Nothing is waiting', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-sent')).toHaveCount(0); expect(await sent(page, 'queue_parent_feedback')).toEqual([]);
});
test('sent, but the answer was lost: the owner reads that it was already dealt with, and the next message is not called "not sent"', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, 'Mira S held the brush well.', [KID(1)]), saved(732, 'Kabir tried a new brush.', [KID(3)])] });
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, o: any) => { const r = await inner(i, o); if (!String(i.url ?? i).includes('queue_parent_feedback')) return r; w.__data.v6_waiting_for_owner = w.__data.v6_waiting_for_owner.slice(1); throw new TypeError('Failed to fetch'); }; });
  await button(page, 'Approve and send').click(); await expect(page.getByText('This message was already sent or given back.', { exact: true })).toBeVisible(); await expect(page.getByText(/^Not sent/)).toHaveCount(0); expect((await sent(page, 'queue_parent_feedback')).length).toBe(1);
});
test('a word that may be another child’s name is asked before the note can go (V6-R-27)', async ({ page }, info) => {
  await signIn(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await button(page, 'Aarav').click(); await page.getByLabel('Write feedback', { exact: true }).fill('Danced with Kabirbhai today'); await button(page, 'Preview message').click();
  await expect(page.getByText('Is “Kabirbhai” another child’s name? This family must not read it.', { exact: true })).toBeVisible(); await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('ask.png') }); await expect(button(page, 'Approve and send')).toBeDisabled(); expect(await sent(page)).toEqual([]);
  await button(page, 'No, not another child').click(); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible(); const all = (await sent(page)).map(x => x[0]); expect(all.indexOf('v6_ordinary_words')).toBeLessThan(all.indexOf('save_observation')); expect((await sent(page, 'v6_ordinary_words'))[0][1].words).toEqual(['Kabirbhai']);
});
test('“Yes” stops the note and says which word', async ({ page }) => {
  await signIn(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await page.getByLabel('Write feedback', { exact: true }).fill('We sang with Kabirbhai today'); await button(page, 'Preview message').click(); await button(page, 'Yes').click();
  await expect(page.getByText(/^About “Kabirbhai”: A group note goes to every family/)).toBeVisible(); await expect(button(page, 'Approve and send')).toBeDisabled(); expect(await sent(page)).toEqual([]);
});
test('waiting updates: each note has its own question', async ({ page }) => {
  await waiting(page, [draft(701, [note(711, null, 'We sang Twinkle together.'), note(712, KID(1), 'Danced with Kabirbhai.')])]); await expect(page.getByText(/^Is “/)).toHaveCount(2);
  await button(page, 'No, not a child').click(); await expect(button(page, 'Approve and send')).toBeDisabled(); expect(await sent(page)).toEqual([]); await button(page, 'No, not another child').click(); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await sent(page, 'v6_ordinary_words')).map(x => x[1].words)).toEqual([['Twinkle'], ['Kabirbhai']]);
});
// "How do you write it in your language?" (names-spelling.spec.ts): the same line at the two other places where a message is approved.
const LINE = 'We could not check these names in your language: Aarav, Mira K, Kabir and 2 more. Please read once more. You can write them on the child’s page.', SPELT: Data = { 'rpc v6_child_spellings': [{ scripts: ['devanagari'], said: [] }] }, HINDI = 'मीरा ने अच्छा काम किया';
test('the owner reads whose name could not be checked in a message an invited coach wrote; the child it is about is not listed', async ({ page }) => {
  await answering(page, { ...SPELT, v6_waiting_for_owner: [saved(731, HINDI, [KID(1)])] }); await expect(page.getByText(LINE, { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toBeVisible();
});
test('and in what was dictated: one line for all its messages', async ({ page }) => {
  await waiting(page, [draft(701, [note(711, KID(1), HINDI)])], SPELT); await expect(page.getByText(LINE, { exact: true })).toHaveCount(1);
});
test('the line about the connection moves the buttons: a tap in that half second sends nothing (P284)', async ({ page, context }) => {
  await signIn(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await page.getByLabel('Write feedback', { exact: true }).fill('Everyone listened well today'); await button(page, 'Preview message').click(); await expect(button(page, 'Edit')).toBeVisible();
  // The finger was on its way to Edit, or to Approve, when the line came: it lands 0.15 seconds later on whatever is there now.
  await page.evaluate(() => { const w = window as any, there = () => !!document.querySelector('[data-testid=v6-offline]'), was = there(), at = [...document.querySelectorAll('[role=button]')].filter(e => ['Edit', 'Approve and send'].includes(e.getAttribute('aria-label') ?? '')).map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2 - 6]; });
    const o = new MutationObserver(() => { if (there() === was) return; o.disconnect(); setTimeout(() => { w.__hit = at.map(([x, y]) => { const b = document.elementFromPoint(x, y)?.closest('[role=button]') as HTMLElement | null, name = b?.getAttribute('aria-label') ?? null; if (name === 'Approve and send') b!.click(); return name; }); }, 150); }); o.observe(document.body, { childList: true, subtree: true }); });
  await context.setOffline(true); await page.waitForFunction(() => (window as any).__hit); expect(await page.evaluate(() => (window as any).__hit)).toContain('Approve and send'); await page.waitForTimeout(700);
  await expect(page.getByTestId('v6-review')).toBeVisible(); for (const name of ['save_observation', 'queue_parent_feedback']) expect(await sent(page, name)).toEqual([]);
  // Half a second later the buttons answer as ever.
  await context.setOffline(false); await page.waitForTimeout(700); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
});

// A long message beside many children takes the server longer than its limit to check for names, and was then not saved. Said before, with what to do (P291).
const LONG = `${'We drew circles today. '.repeat(400)}`, limit = async () => (await import('../../src/shared/noteLimit')).NOTE_LETTERS;
test('a typed message that is too long says so while it is written, by how much and what to do; every word stays; shortened, it goes', async ({ page }, info) => {
  const max = await limit(), over = LONG.trim().length - max; expect(over).toBeGreaterThan(0); await signIn(page); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); const box = page.getByLabel('Write feedback', { exact: true }), line = page.getByText(/over the limit of 2,000 characters\. Shorten it, or send the rest as a second message\.$/);
  await box.fill('We drew circles.'); await expect(line).toHaveCount(0); await box.fill(LONG); await expect(box).toHaveValue(LONG); await expect(line).toHaveText(`This message is ${over.toLocaleString('en-IN')} over the limit of 2,000 characters. Shorten it, or send the rest as a second message.`); await expect(button(page, 'Preview message')).toBeDisabled();
  expect(await cutOff(page, 'feedback', 390)).toEqual([]); await page.screenshot({ path: info.outputPath('too-long.png') }); await box.fill(LONG.slice(0, max - 5)); await expect(line).toHaveCount(0); await button(page, 'Preview message').click(); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect(await sent(page, 'save_observation')).toHaveLength(1);
});
test('a voice note that is too long: said under that note before it can be approved; shortened there, it goes', async ({ page }) => {
  await waiting(page, [draft(1, [note(11, KID(0), 'Aarav drew a cat.'), note(12, KID(1), LONG)])]); const line = page.getByText(/over the limit of 2,000 characters\./); await expect(line).toHaveCount(1); await expect(button(page, 'Approve and send')).toBeDisabled(); expect(await sent(page, 'save_observation')).toEqual([]);
  await button(page, 'Edit').click(); await page.getByLabel('Message for Mira S', { exact: false }).fill('She drew a house.'); await expect(line).toHaveCount(0); await button(page, 'Done').click(); await approve(page); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect(await sent(page, 'save_observation')).toHaveLength(2);
});
test('a message an invited coach saved that is too long: the owner reads why it cannot go, and can give it back', async ({ page }) => {
  await answering(page, { v6_waiting_for_owner: [saved(731, LONG, [KID(1)])] }); await expect(page.getByText(/over the limit of 2,000 characters\. Give it back and ask the coach to shorten it\.$/)).toBeVisible(); await expect(page.getByText(/Shorten it, or send/)).toHaveCount(0); await expect(button(page, 'Approve and send')).toBeDisabled(); await button(page, 'Don’t send. Give it back').click(); await expect(page.getByText('Not sent. The coach will see it.', { exact: false })).toBeVisible();
});
// QA-DEF-15020: the app's own sentence for home asked 'Is "Hindi" a child's name?' each time.
for (const [name, id, language, skill] of [['Hindi', 'hindi', 'Hindi', 'Speaking'], ['Spoken English', 'spoken_english', 'English', 'Vocabulary']] as const) test(`${name}: what the app itself suggests can go without a question; the same words changed by the coach are asked about`, async ({ page }) => {
  const own = people(SUBJECTS[0]), field = page.getByLabel('Try at home', { exact: true }); await signIn(page, { ...SUBJECTS[0], id } as unknown as Who, { data: { ...own, batches: [{ ...(own.batches![0] as object), name: `${name} beginners` }] } }); await tab(page, 'Feedback');
  await button(page, skill).click(); await button(page, 'Steady').click(); await expect(field).toHaveValue(new RegExp(`[a-z] ${language}`)); const home = await field.inputValue(); await button(page, 'Preview message').click();
  await expect(page.getByText(new RegExp(`Try at home: .*${language}`))).toBeVisible(); await expect(page.getByText(/a child’s name\?/)).toHaveCount(0); await expect(button(page, 'Approve and send')).toBeEnabled(); expect(await sent(page)).toEqual([]);
  await button(page, 'Edit').click(); await field.fill(`${home} Sing with Zubin.`); await button(page, 'Preview message').click(); await expect(page.getByText(/^Is “.+” a child’s name\?/)).toBeVisible(); expect(await sent(page)).toEqual([]);
});
