// V6-SCR-28 Feedback compared with the locked prototype, its three ways, and its rules. V6-ACT-43 to 50, V6-R-24, V6-R-27.
import { expect, test, type Page } from '@playwright/test';
import { klass, line } from './memoryRows';
import { BATCH, KID, afterClass, at, SESSIONS, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, toParents, uuid, v6On, type Setup, type Who } from './studentsBackend';

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, setup); await tab(page, 'Feedback'); };
const heard = 'Mira did really well today. Aarav needs to keep going with focus.';
/** The words service answers with these words. */
const spoken = (who: Who, more: object = {}) => ({ data: people(who, { 'fn review-words': [{ text: heard, parts: [{ at: 0, text: heard }], ...more }] }) });
/** Said by the app before the first tap, not drawn by V6 (V6-R-79). */
const GOES = 'The recording is sent once to be turned into words, and is not kept there.';
const WAITS = 'Your recording waits here. Tap to turn it into words.';
const withoutIt = (page: Page) => page.getByText(GOES, { exact: true }).evaluate(e => { (e as HTMLElement).style.display = 'none'; });
/** Nothing of a voice note reaches the server: no sound in the store, no note, no draft (V6-R-77, QA-DEF-15048). */
const nothingKept = async (page: Page) => expect((await sent(page)).map(x => x[0]).filter(n => /upload|voice/.test(n))).toEqual([]);
const record = async (page: Page) => { await expect(page.getByText(GOES, { exact: true })).toBeVisible(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400); expect(await sent(page, 'review-words')).toEqual([]); await button(page, 'Stop recording').click(); };

for (const who of SUBJECTS) {
  test(`Quick matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await open(page, who); const topic = who.topic; // V6's topic is a sample; the app offers the topic of that class's plan.
    await expect(page.getByLabel('Topic covered', { exact: true })).toHaveAttribute('placeholder', topic); await expect(page.getByLabel('Next step', { exact: true })).toHaveAttribute('placeholder', `Practise ${topic.toLowerCase()}`);
    expect(await same(page, await v6On(browser, who, 'feedback', `S.fb.topic=${JSON.stringify(topic)};S.fb.next=${JSON.stringify(`Practise ${topic.toLowerCase()}`)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
  });
  test(`Type matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await open(page, who); await button(page, '⌨ Type').click();
    expect(await same(page, await v6On(browser, who, 'feedback', `S.fb.mode='type'`), 'feedback', n => info.outputPath(n))).toEqual([]);
  });
  test(`Voice matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await open(page, who); await button(page, '🎙 Voice').click();
    await withoutIt(page); // everything else stands as V6 draws it
    expect(await same(page, await v6On(browser, who, 'feedback', `S.fb.mode='voice'`), 'feedback', n => info.outputPath(n))).toEqual([]);
  });
}
test('during a class started early, Feedback is about that class, and Quick note opens Record', async ({ page }) => {
  const early = { ...SESSIONS[4], id: uuid(70), batch_id: uuid(32), starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') }, own = people(SUBJECTS[0]);
  await open(page, SUBJECTS[0], { data: { ...own, batches: [...own.batches!, { ...(own.batches![0] as object), id: uuid(32), name: 'Advanced' }], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }],
    enrolments: [...own.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: uuid(32), starts_on: '2026-01-01', ends_on: null }] } });
  await expect(page.getByText('Advanced · today', { exact: true })).toBeVisible(); await expect(button(page, 'Aarav')).toHaveCount(0);
  await tab(page, 'Home'); await button(page, '✎ Quick note').click(); await expect(page.getByTestId('v6-check').getByText('Advanced, Wed, 23 Dec', { exact: true })).toBeVisible();
});
test('another coach started their class early: Feedback, To parents, stays with the owner’s own class (QA-DEF-15089)', async ({ page }) => {
  const early = { ...SESSIONS[4], id: uuid(70), batch_id: uuid(32), starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') }, own = people(SUBJECTS[0]);
  await open(page, SUBJECTS[0], { data: { ...own, academy_staff: [{ user_id: 'other', role: 'coach', batch_ids: [uuid(32)], granted_at: null }], batches: [...own.batches!, { ...(own.batches![0] as object), id: uuid(32), name: 'Advanced' }], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }],
    enrolments: [...own.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: uuid(32), starts_on: '2026-01-01', ends_on: null }] } });
  await expect(button(page, 'Aarav')).toBeVisible(); await expect(page.getByText(/^Beginners · /)).toBeVisible(); await expect(page.getByText(/^Advanced · /)).toHaveCount(0);
});
test('a coach without a class of their own is offered none in Feedback, is told so, and reaches a family through the child', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...people(SUBJECTS[0]), academy_staff: [{ user_id: 'other', role: 'coach', batch_ids: [BATCH], granted_at: null }] } }); await toParents(page); const card = page.getByTestId('v6-empty');
  await expect(card.getByText('No class of your own yet', { exact: true })).toBeVisible(); await expect(card.getByText('Other coaches teach the classes here. To write to a family, open the child in Students.', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Beginners · /)).toHaveCount(0); await expect(button(page, 'Aarav')).toHaveCount(0); await expect(button(page, 'Preview message')).toHaveCount(0);
  await card.getByRole('button', { name: 'Open Students', exact: true }).click(); await page.getByText('Aarav', { exact: true }).first().click(); await button(page, /feedback/i).first().click();
  await expect(page.getByText(/^Beginners · /)).toBeVisible(); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
test('it is not known who else teaches here: Feedback offers no class by itself but "Try again", and what was typed is there again (P413, B1)', async ({ page }) => {
  await open(page); await button(page, 'Aarav').click(); await button(page, '⌨ Type').click(); await box(page).fill('My own words');
  await page.addInitScript(() => { (window as any).__broken = ['academy_staff']; }); await page.reload(); await tab(page, 'Feedback'); const again = page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true }); await expect(again).toBeVisible(); await expect(page.getByText(/^Beginners · /)).toHaveCount(0); await expect(page.getByText('No class yet', { exact: true })).toHaveCount(0);
  // One "Try again" asks for the staff list twice (whoTeaches.ts). Both are refused before the server is repaired, else the second one brings the class by itself and the button leaves under the next tap (15101).
  const refused = async () => (await sent(page, 'failed academy_staff')).length, before = await refused(); await again.click(); await expect.poll(refused).toBe(before + 2);
  await expect(again).toBeVisible(); await page.evaluate(() => { (window as any).__broken = []; }); await again.click(); await expect(page.getByText(/^Beginners · /)).toBeVisible(); await button(page, 'Aarav').click(); await expect(box(page)).toHaveValue('My own words');
});
test('an invited coach is given only their own classes: Feedback opens without the staff list', async ({ page }) => { await open(page, SUBJECTS[0], { role: 'coach', fail: ['academy_staff'], data: people(SUBJECTS[0], { 'rpc staff_role': ['coach'], 'rpc staff_batch_list': [people(SUBJECTS[0]).batches] }) }); await expect(page.getByText(/^Beginners · /)).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0); });
test('two children with the same name can be told apart in the chips and in the review; the message keeps the plain name (V6-R-25)', async ({ page }) => {
  const own = people(SUBJECTS[0]), kids = own.students as { name: string; created_at?: string }[]; kids[1].name = 'Aarav'; kids[0].created_at = '2026-11-03T10:00:00Z'; kids[1].created_at = '2026-12-21T10:00:00Z';
  await open(page, SUBJECTS[0], { data: own }); await button(page, 'Aarav, added 21 Dec 2026').click(); await button(page, 'Confidence').click(); await page.getByLabel('Topic covered', { exact: true }).click(); await button(page, 'Preview message').click();
  await expect(page.getByText('Private to Aarav, added 21 Dec 2026’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText(/^Aarav worked on/)).toBeVisible();
});
test('Quick with choices made matches V6', async ({ page, browser }, info) => {
  await open(page); for (const b of ['Mira S', 'Colour use', 'Confidence', 'Strong', 'Effort: Great']) await button(page, b).click();
  const v6 = await v6On(browser, SUBJECTS[0], 'feedback', `S.fb.who='Mira S';S.fb.skills=['Colour use','Confidence'];S.fb.conf='Strong';S.fb.eff='Great';S.fb.topic=${JSON.stringify(SUBJECTS[0].topic)};S.fb.next='Fill more of the page'`);
  await v6.evaluate(() => { (document.querySelector('#fbmile') as HTMLInputElement).placeholder = 'Starts without waiting'; }); // the course's example, as V6 shows one in Type
  expect(await same(page, v6, 'feedback', n => info.outputPath(n))).toEqual([]);
});
test('Voice: an unclear name is asked as V6 asks it, never guessed (V6-ACT-48)', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], spoken(SUBJECTS[0])); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible();
  await expect(page.getByText(GOES, { exact: true })).toHaveCount(0);
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.f.fbq=1;S.fb.mode='voice';S.fb.amb=true;S.fb.tr=${JSON.stringify(heard)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
  await nothingKept(page); expect(await sent(page, 'review-words')).toHaveLength(1);
  await button(page, 'Mira K').last().click(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await button(page, 'Preview message').click(); await expect(page.getByText('Private to Mira K’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText('Private to Aarav’s parent.', { exact: false })).toBeVisible();
  expect(await sent(page, 'save_observation')).toEqual([]);
  await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await sent(page, 'save_observation')).map(x => [x[1].recipient_ids, x[1].note_text])).toEqual([[[KID(0)], 'Aarav needs to keep going with focus.'], [[KID(2)], 'Mira did really well today.']]); await nothingKept(page);
});
test('Voice: what was heard is still there after a reload, with the name that was settled, and gone once it is sent', async ({ page }) => {
  await open(page, SUBJECTS[0], spoken(SUBJECTS[0])); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible(); await button(page, 'Mira K').last().click(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await page.reload(); await tab(page, 'Feedback'); await toParents(page); await expect(page.getByText(`“${heard}”`, { exact: true })).toBeVisible(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await button(page, 'Preview message').click(); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('Mira did really well');
});
test('Voice: words that wait on this phone wait on Home and in Notifications too, also after a reload, and go from there', async ({ page }) => {
  const setup = spoken(SUBJECTS[0]); Object.assign(setup.data, { ...Object.fromEntries(['list_message_inbox', 'list_academy_link_requests', 'get_coach_parent_requests', 'v6_role_requests', 'v6_waiting_for_owner', 'list_owner_notices', 'get_my_coach_page'].map(n => [`rpc ${n}`, [[]]])), visitor_requests: [], owner_notices: [], observations: [{ id: uuid(901), batch_id: BATCH, audience: 'batch', note: 'We drew.', status: 'recorded', recorded_at: at('2026-12-23', '17:20') }] }); // the class was told already, so Home asks for no review first
  await open(page, SUBJECTS[0], setup); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible();
  await page.reload(); await tab(page, 'Home'); await expect(button(page, 'Review one by one')).toBeVisible(); await page.getByRole('button', { name: /^Notifications/ }).first().click(); await expect(button(page, '2 updates need approval')).toBeVisible();
  await tab(page, 'Home'); await button(page, 'Review one by one').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await button(page, 'Back').first().click();
  await tab(page, 'Feedback'); await toParents(page); await button(page, 'Mira K').last().click(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await tab(page, 'Home'); await button(page, /^Approve .*all/).first().click(); await expect.poll(async () => (await sent(page, 'save_observation')).map(x => [x[1].recipient_ids, x[1].note_text])).toEqual([[[KID(0)], 'Aarav needs to keep going with focus.'], [[KID(2)], 'Mira did really well today.']]);
  await nothingKept(page); await page.reload(); await tab(page, 'Home'); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(button(page, 'Review one by one')).toHaveCount(0);
});
test('Voice: a line about harm stays on this phone, marked, when the other notes are sent, and goes with the coach’s own Remove', async ({ page }) => {
  const who = SUBJECTS[0], text = 'Aarav kicked the ball well. Kabir fell and hurt his hand.', setup = spoken(who, { text, parts: [{ at: 0, text }] }); Object.assign(setup.data, { observations: [{ id: uuid(901), batch_id: BATCH, audience: 'batch', note: 'We drew.', status: 'recorded', recorded_at: at('2026-12-23', '17:20') }] });
  const harm = page.getByText('Kabir fell and hurt his hand.', { exact: true }), stays = page.getByText('It stays on this phone until you remove it, and is deleted after 24 hours.', { exact: true });
  await open(page, who, setup); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText(`“${text}”`, { exact: true })).toBeVisible(); await button(page, 'Preview message').click(); await expect(harm).toBeVisible(); await expect(stays).toBeVisible();
  await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); expect((await sent(page, 'save_observation')).map(x => [x[1].recipient_ids, x[1].note_text])).toEqual([[[KID(0)], 'Aarav kicked the ball well.']]);
  await page.reload(); await tab(page, 'Home'); await button(page, 'Review one by one').click(); await expect(harm).toBeVisible(); await expect(page.getByText('Only for you', { exact: true })).toBeVisible(); await expect(stays).toBeVisible(); await expect(button(page, 'Approve and send')).toHaveCount(0);
  // It stands in nobody's way (P358): what is said next goes from Home, and one by one, while it waits.
  await page.evaluate(() => { const d = (window as any).__data; d['fn review-words'] = [{ text: 'Diya drew a lovely house.', parts: [{ at: 0, text: 'Diya drew a lovely house.' }] }]; }); const goes = async () => (await sent(page, 'save_observation')).map(x => x[1].note_text);
  await tab(page, 'Feedback'); await toParents(page); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('“Diya drew a lovely house.”', { exact: true })).toBeVisible();
  await tab(page, 'Home'); await button(page, 'Review one by one').click(); await expect(page.getByText('Diya drew a lovely house.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toBeVisible();
  await tab(page, 'Home'); await button(page, 'Approve and send all').click(); await expect.poll(goes).toEqual(['Diya drew a lovely house.']); await button(page, 'Back to Home').click(); await button(page, 'Review one by one').click(); await expect(harm).toBeVisible();
  await button(page, 'Remove').click(); await expect(harm).toHaveCount(0); await tab(page, 'Home'); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(button(page, 'Review one by one')).toHaveCount(0); expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('hurt his hand'); expect(await goes()).toHaveLength(1); await nothingKept(page);
});
test('Voice: a second recording in the same class leaves the first waiting, and both go (P358)', async ({ page }) => {
  const who = SUBJECTS[0], say = (text: string) => [{ text, parts: [{ at: 0, text }] }], one = 'Aarav sang the whole song.', two = 'Diya drew a lovely house.', setup = { data: people(who, { 'fn review-words': say(one), observations: [{ id: uuid(901), batch_id: BATCH, audience: 'batch', note: 'We drew.', status: 'recorded', recorded_at: at('2026-12-23', '17:20') }] }) };
  await open(page, who, setup); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText(`“${one}”`, { exact: true })).toBeVisible();
  await page.evaluate(a => { (window as any).__data['fn review-words'] = a; }, say(two)); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400); await button(page, 'Stop recording').click(); await expect(page.getByText(`“${two}”`, { exact: true })).toBeVisible();
  await tab(page, 'Home'); for (const text of [one, two]) await expect(page.getByTestId('v6-today').getByText(text, { exact: true })).toBeVisible(); await button(page, 'Approve and send all').click();
  await expect.poll(async () => (await sent(page, 'save_observation')).map(x => x[1].note_text).sort()).toEqual([one, two]); await nothingKept(page);
});
test('Voice: a line about harm that waits does not hide what an invited coach saved for the owner', async ({ page }) => {
  const who = SUBJECTS[0], text = 'Kabir fell and hurt his hand.', setup = spoken(who, { text, parts: [{ at: 0, text }] }); Object.assign(setup.data, { observations: [{ id: uuid(901), batch_id: BATCH, audience: 'batch', note: 'We drew.', status: 'recorded', recorded_at: at('2026-12-23', '17:20') }], v6_waiting_for_owner: [{ id: uuid(950), batch_id: BATCH, note: 'We mixed greens today.', audience: 'batch', student_ids: [KID(0), KID(4)] }] });
  await open(page, who, setup); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText(`“${text}”`, { exact: true })).toBeVisible(); await button(page, 'Preview message').click(); await expect(button(page, 'Remove')).toBeVisible(); await expect(button(page, 'Approve and send')).toHaveCount(0);
  await tab(page, 'Home'); await button(page, 'Review one by one').click(); await expect(page.getByText('We mixed greens today.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toBeVisible(); await expect(page.getByText(text, { exact: true })).toBeVisible();
});
test('Voice: with the app in the background the recording stops and nothing is sent; the next tap reads it (P357)', async ({ page }) => {
  await open(page, SUBJECTS[0], spoken(SUBJECTS[0])); await button(page, '🎙 Voice').click(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400);
  const hide = (hidden: boolean) => page.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, hidden); await hide(true); await expect(button(page, WAITS)).toBeVisible(); await hide(false);
  await expect(page.getByText('The recording stopped by itself. What was recorded is here', { exact: true })).toBeVisible(); await page.waitForTimeout(500); expect(await sent(page, 'review-words')).toEqual([]); await expect(page.getByText(GOES, { exact: true })).toBeVisible();
  await button(page, WAITS).click(); await expect(page.getByText(`“${heard}”`, { exact: true })).toBeVisible(); expect(await sent(page, 'review-words')).toHaveLength(1); await expect(button(page, 'Record feedback')).toBeVisible();
});
test('Voice of an invited coach: the words wait for the owner, one message for each child, and nothing goes to a family (QA-DEF-14206)', async ({ page }) => {
  await open(page, SUBJECTS[0], { ...spoken(SUBJECTS[0]), role: 'coach' }); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible(); await button(page, 'Mira K').last().click(); await button(page, 'Preview message').click();
  await expect(page.getByText('Your academy’s owner sends messages to parents. Yours is saved for them.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toHaveCount(0); await button(page, 'Approve and save for the owner').click();
  await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible(); await expect(page.getByText('No parent has seen it.', { exact: false })).toBeVisible(); await expect(page.getByTestId('v6-sent')).toHaveCount(0);
  const all = await sent(page), names = all.map(x => x[0]); expect(names).not.toContain('queue_parent_feedback'); const saved = all.filter(x => x[0] === 'save_observation').map(x => x[1]); expect(saved.map(x => [x.audience_kind, x.recipient_ids, x.target_batch])).toEqual([['student', [KID(0)], BATCH], ['student', [KID(2)], BATCH]]);
  expect(all.filter(x => x[0] === 'v6_ask_owner').map(x => x[1].target_observation)).toEqual(saved.map(x => x.target_observation)); await nothingKept(page);
});
const OFF = 'Voice isn’t available right now. Type it instead.';
test('Voice that is switched off says so and promises no words; the recording is read again at the coach’s own Try again, not lost, and writing works (15061)', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { 'fn review-words': [{ status: 503, body: { code: 'OFF' } }] }) }); await button(page, '🎙 Voice').click(); await button(page, 'Preview message').click(); await expect(page.getByText('Record what you saw first', { exact: true })).toBeVisible();
  await record(page); await expect(page.getByText(OFF, { exact: true })).toBeVisible(); await expect(button(page, WAITS)).toHaveCount(0); await expect(page.getByText(WAITS, { exact: true })).toHaveCount(0); await expect(page.getByText('Your recording stays here until you leave Voice.', { exact: true })).toBeVisible();
  await button(page, 'Try again').click(); await expect.poll(async () => (await sent(page, 'review-words')).length).toBe(2); await expect(button(page, 'Stop recording')).toHaveCount(0); await expect(page.getByText(OFF, { exact: true })).toBeVisible(); await nothingKept(page);
  // Opened again: it is known to be off, so it is said before the coach talks, and no recording is offered.
  await button(page, '⌨ Type').click(); await button(page, '🎙 Voice').click(); await expect(page.getByText(OFF, { exact: true })).toBeVisible(); await expect(button(page, 'Record feedback')).toBeDisabled(); await expect(page.getByText('Tap and talk', { exact: true })).toHaveCount(0); await expect(button(page, 'Stop recording')).toHaveCount(0); expect((await sent(page, 'review-words')).length).toBe(2);
  await button(page, '⌨ Type').click(); await page.getByLabel('Write feedback', { exact: true }).fill('we drew cats'); await button(page, 'Preview message').click(); await expect(page.getByText('We drew cats.', { exact: true })).toBeVisible();
});
test('Type: nothing written opens no preview; the words are tidied and nothing is added (V6-R-27)', async ({ page }) => {
  await open(page); await button(page, '⌨ Type').click(); await button(page, 'Preview message').click(); await expect(page.getByText('Write or pick something first', { exact: true })).toBeVisible();
  await page.getByLabel('Write feedback', { exact: true }).fill('we drew  cats together'); await button(page, 'Preview message').click(); await expect(page.getByText('We drew cats together.', { exact: true })).toBeVisible();
});
test('what was chosen is still there after Edit, and nothing was sent (V6-R-24)', async ({ page }) => {
  await open(page); await button(page, 'Confidence').click(); await page.getByLabel('Topic covered', { exact: true }).fill('Circles'); await expect(page.getByLabel('Next step', { exact: true })).toHaveAttribute('placeholder', 'Practise circles');
  await button(page, 'Preview message').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await button(page, 'Edit').click();
  await expect(button(page, 'Confidence')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByLabel('Topic covered', { exact: true })).toHaveValue('Circles'); expect(await sent(page)).toEqual([]);
});
const DR = SUBJECTS[0], note = (id: number, audience: string, text: string) => ({ id: uuid(id), batch_id: BATCH, audience, note: text, status: 'recorded', recorded_at: '2026-12-21T12:00:00Z' });
const chipsShown = (page: Page, skills: readonly string[]) => page.getByTestId('v6-feedback').evaluate((e, all) => [...e.querySelectorAll('[role=button],button')].map(b => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).filter(x => all.includes(x)), [...skills, 'Focus']);
test('for one child, what was noted lately comes last and what was said lately is not offered again; another child’s past changes nothing', async ({ page }) => {
  await open(page, DR, { data: people(DR, { feedback_facts: [{ student_id: KID(0), skills: ['Colour use'], milestone: 'Chooses colours with a reason', recorded_at: '2026-12-21T12:00:00Z' }],
    observations: [note(900, 'student', 'Aarav worked on lines. Milestone: Chooses colours with a reason. Next: Try a light and a dark shade.')], observation_recipients: [{ observation_id: uuid(900), student_id: KID(0) }] }) });
  expect(await chipsShown(page, DR.skills)).toEqual(DR.skills); await button(page, 'Aarav').click(); expect(await chipsShown(page, DR.skills)).toEqual(['Confidence', 'Composition', 'Line control', 'Imagination', 'Colour use']);
  const next = page.getByLabel('Next step', { exact: true }), mile = page.getByLabel('Milestone (optional)', { exact: true });
  await button(page, 'Colour use').click(); await expect(mile).toHaveAttribute('placeholder', 'Colours evenly'); await expect(next).toHaveAttribute('placeholder', 'Practise confidence and colour use');
  await button(page, 'Mira S').click(); await expect(mile).toHaveAttribute('placeholder', 'Chooses colours with a reason'); await expect(next).toHaveAttribute('placeholder', 'Try a light and a dark shade'); await expect(page.getByText('worked on lines', { exact: false })).toHaveCount(0);
});
test('nothing in grey goes out: an untouched topic, next step and milestone are not in the message (V6-R-24, V6-R-27, V6.6-CHG-52)', async ({ page }) => {
  await open(page); await button(page, 'Aarav').click(); await button(page, 'Colour use').click(); for (const f of ['Topic covered', 'Milestone (optional)', 'Next step']) await expect(page.getByLabel(f, { exact: true })).toHaveValue('');
  const home = await page.getByLabel('Try at home', { exact: true }).inputValue(); await button(page, 'Preview message').click();
  await expect(page.getByText(`Skills we saw: colour use.${home && ` Try at home: ${home}`}`, { exact: true })).toBeVisible(); expect(await sent(page)).toEqual([]);
});
for (const how of ['a tap', 'Enter']) test(`${how} takes the grey topic and next step, and then they are in the message`, async ({ page }) => {
  await open(page); await button(page, 'Aarav').click(); await button(page, 'Colour use').click();
  for (const f of ['Next step', 'Topic covered']) { const field = page.getByLabel(f, { exact: true }), offer = (await field.getAttribute('placeholder'))!; if (how === 'Enter') { await field.focus(); await expect(field).toHaveValue(''); await field.press('Enter'); } else await field.click(); await expect(field).toHaveValue(offer); }
  const next = await page.getByLabel('Next step', { exact: true }).inputValue(), home = await page.getByLabel('Try at home', { exact: true }).inputValue(); await button(page, 'Preview message').click();
  await expect(page.getByText(`Aarav worked on confidence and colour use. Skills we saw: colour use. Next: ${next}.${home && ` Try at home: ${home}`}`, { exact: true })).toBeVisible(); expect(await sent(page)).toEqual([]);
});
test('a taken topic that is cleared stays empty', async ({ page }) => { await open(page); const topic = page.getByLabel('Topic covered', { exact: true }); await topic.click(); await topic.fill(''); await topic.blur(); await topic.click(); await expect(topic).toHaveValue(''); });
for (const [name, id, skill] of [['Cricket', 'cricket', 'Moving to the ball'], ['Maths', 'maths', 'Number sense'], ['Singing', 'singing', 'Tune'], ['Chess', 'chess', 'Focus']]) test(`a ${name} class gets the words of its own course`, async ({ page }) => {
  const own = people(DR); await open(page, { ...DR, id } as unknown as Who, { data: { ...own, batches: [{ ...(own.batches![0] as object), name: `${name} beginners` }] } });
  await expect(button(page, skill)).toBeVisible(); await expect(page.getByLabel('Topic covered', { exact: true })).toHaveAttribute('placeholder', /\S/); for (const s of ['Line control', 'Colour use', 'Ball control', 'Blending']) await expect(button(page, s)).toHaveCount(0);
});
test('past messages that cannot be read do not keep Feedback closed', async ({ page }) => { await open(page, DR, { fail: ['observations', 'feedback_facts'] }); await expect(button(page, 'Line control')).toBeVisible(); });
test('no class, and a class with nobody in it, each say what to do', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { batches: [], class_sessions: [] }) }); await expect(page.getByText('Start with a class', { exact: true })).toBeVisible();
  await page.evaluate(b => { (window as any).__data.batches = [b]; (window as any).__data.enrolments = []; }, { id: BATCH, name: 'Beginners', archived_at: null }); await tab(page, 'Students'); await tab(page, 'Feedback');
  await expect(page.getByText('Add the children in this class first.', { exact: true })).toBeVisible();
});
test('a class on another day says which day', async ({ page }) => { await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: SESSIONS.slice(0, 4) }) }); await expect(page.getByText('Beginners · Mon', { exact: true })).toBeVisible(); });
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size }); expect(await cutOff(page, 'feedback', width)).toEqual([]);
});

// ---------- After class (V6.6-CHG-50) ----------
const memory = (...rows: unknown[]) => ({ 'rpc class_memory': [rows] });
const past = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, setup); await afterClass(page); };
const [, , W16, M21, W23] = SESSIONS, note1 = (section: 'class' | 'next', body: string) => line({ section, body });
/** V6 with its two classes on the app's dates, and these reviews: [day of December, aim, notes]. */
const V6_AFTER = (recs: [number, string, number][] = []) => `S.fbpane='rev';S.hist=false;ctxToday=()=>({cls:mainCls(),n:23,id:'r23'});ctxLast=()=>({cls:mainCls(),n:21,id:'r21'});S.recs=${JSON.stringify(recs.map(([n, aim, notes]) => ({ id: `r${n}`, n, aim, wk: 0, here: [], away: [], notes: Array.from({ length: notes }, () => ({ sec: 'class', t: 'x', src: 'said' })) })))}.map(r=>({...r,cls:mainCls()}));`;
const three = [klass(M21, { aim: 'part', notes: [note1('class', 'a')] }), klass(W16, { aim: null, notes: [note1('class', 'a'), note1('next', 'b')] })], reviewedToday = klass(W23, { notes: [note1('class', 'a'), note1('class', 'b')] });
/** V6 on those dates. Its rows are read as one run of signs and words; the app says the day, then the rest, without the sign and the arrow. */
const v6After = async (...a: Parameters<typeof v6On>) => { const v6 = await v6On(...a); await v6.evaluate(() => document.querySelectorAll('#p1 .li.rvli[data-a]').forEach(e => e.setAttribute('aria-label', [e.querySelector('b')!, e.querySelector('.m')!].map(x => x.textContent).join('. ')))); return v6; };
for (const who of SUBJECTS) test(`After class matches V6: a class to review and what came before, ${who.id}`, async ({ page, browser }, info) => {
  await past(page, who, { data: people(who, memory(...three)) }); expect(await same(page, await v6After(browser, who, 'feedback', V6_AFTER([[21, 'part', 1], [16, '', 2]])), 'feedback', n => info.outputPath(n))).toEqual([]);
});
test('After class with two classes to review and no history matches V6', async ({ page, browser }, info) => { await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory()) }); expect(await same(page, await v6After(browser, SUBJECTS[0], 'feedback', V6_AFTER()), 'feedback', n => info.outputPath(n))).toEqual([]); });
test('After class with everything reviewed matches V6, and each way leads on', async ({ page, browser }, info) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory(reviewedToday, ...three)) }); expect(await same(page, await v6After(browser, SUBJECTS[0], 'feedback', V6_AFTER([[23, 'yes', 2], [21, 'part', 1], [16, '', 2]])), 'feedback', n => info.outputPath(n))).toEqual([]);
  await button(page, 'Add more to this review').click(); await expect(page.getByTestId('v6-review-sheet')).toBeVisible(); await page.getByTestId('v6-review-sheet').getByRole('button', { name: /^Close/ }).first().click();
  for (const [name, id] of [[/^✓ Class reviewed/, 'crec'], [/^Class history/, 'chist'], [/^My teaching/, 'teach'], [/Recordings/, 'recs'], [/^Mon, 21 Dec\./, 'crec']] as const) { await button(page, name).first().click(); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); await button(page, 'Back').click(); await expect(button(page, 'After class')).toHaveAttribute('aria-pressed', 'true'); }
});
test('Review opens the review of that class', async ({ page }) => { await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory(...three)) }); await page.getByText('Review Beginners', { exact: true }).click(); await expect(page.getByTestId('v6-review-sheet')).toContainText('23 Dec'); });
test('no class yet matches V6; the owner is led on', async ({ page, browser }, info) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], { ...memory(), batches: [], class_sessions: [], enrolments: [], students: [] }) }); expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.fbpane='rev';S.f.b=S.f.s=S.f.c=false;S.sessions=[];S.kids=[];`), 'feedback', n => info.outputPath(n))).toEqual([]);
  await button(page, 'Add my schedule').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
test('an invited coach without a class is told who adds it, without a button they may not use', async ({ page }) => { await past(page, SUBJECTS[0], { role: 'coach', data: people(SUBJECTS[0], { ...memory(), batches: [], class_sessions: [], enrolments: [], students: [], 'rpc staff_batch_list': [[]] }) }); await expect(page.getByText('No class is assigned to you yet. Your academy can add one.', { exact: true })).toBeVisible(); await expect(button(page, 'Add my schedule')).toHaveCount(0); });
test('an owner is not asked to review a staff coach’s class, and a staff coach’s review is not among their own', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], { ...memory(klass(W16, { mine: false, coach_id: 'other' })), academy_staff: [{ user_id: 'other', role: 'coach', batch_ids: [BATCH], granted_at: null }] }) });
  await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0); await expect(page.getByText('0 reviews', { exact: true })).toBeVisible(); await expect(page.getByText('Earlier reviews', { exact: true })).toHaveCount(0);
});
test('when what was kept cannot be read, no class is offered as if it were not reviewed; the ways on and To parents work', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory()), fail: ['class_memory'] }); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0); await expect(button(page, /^My teaching/)).toBeVisible();
  await toParents(page); await expect(button(page, 'Preview message')).toBeVisible();
  await button(page, 'After class').click(); await page.evaluate(() => { (window as any).__broken = []; }); await button(page, 'Try again').click(); await expect(page.getByText('Review Beginners', { exact: true }).first()).toBeVisible();
});
test('without a connection After class shows what it had', async ({ page, context }) => { await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory(...three)) }); await tab(page, 'Students'); await context.setOffline(true); await afterClass(page); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(); await expect(page.getByText('2 reviews', { exact: true })).toBeVisible(); await context.setOffline(false); });
test('the part the coach chose stays while they go elsewhere', async ({ page }) => { await open(page); await tab(page, 'Students'); await afterClass(page); await expect(button(page, 'To parents')).toHaveAttribute('aria-pressed', 'true'); });
for (const [size, width] of SIZES) test(`After class, ${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await past(page, SUBJECTS[3], { size, data: people(SUBJECTS[3], memory(...three)) }); expect(await cutOff(page, 'feedback', width)).toEqual([]); });

// ---------- a message that starts from a review (V6.6-CHG-52) ----------
const KEPT = klass(W23, { notes: [line({ section: 'student', student: KID(0), student_name: 'Aarav', body: 'More willing to try' }), line({ section: 'student', student: KID(0), body: 'Helped Mira with the paint' }), line({ section: 'student', student: KID(0), body: 'Cut a finger', safety: 'injury' as never }), line({ section: 'student', student: KID(0), body: 'आरव कबीर के साथ खेला' }), line({ section: 'student', student: KID(3), body: 'Quiet today' }), line({ section: 'student', student: KID(0), body: 'Confident by the end' })] });
/** Reviews today's class with these words and takes "Write to a parent", as a coach does. From Save on the server has `KEPT`, unless told otherwise. */
const fromReview = async (page: Page, setup: Setup = {}, before = async () => {}, kept = KEPT) => {
  await past(page, SUBJECTS[0], { ...setup, data: { ...people(SUBJECTS[0], memory(...three)), 'rpc save_class_review': [{ id: 'r', revision: 1, saved_at: at('2026-12-23', '17:20'), joined: 0 }], ...setup.data } });
  await page.getByText('Review Beginners', { exact: true }).click(); const sheet = page.getByTestId('v6-review-sheet'); await sheet.getByRole('button', { name: 'Write', exact: true }).click(); await sheet.getByRole('textbox').fill('Aarav was more willing to try.');
  await sheet.getByRole('button', { name: 'Prepare my review', exact: true }).click(); await page.evaluate(k => { (window as any).__data['rpc class_memory'] = [[k]]; }, kept); await before(); await page.getByTestId('v6-review-sheet').getByRole('button', { name: /^Save 1 note$/ }).click();
  await page.getByTestId('v6-review-sheet').getByRole('button', { name: 'Write to a parent', exact: true }).click(); await expect(page.getByTestId('v6-feedback')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
};
const WORDS = 'Aarav: more willing to try. Aarav: confident by the end.', box = (page: Page) => page.getByLabel('Write feedback', { exact: true });
test('from a review the message starts with that child’s kept notes, another child, a safety word and Hindi names stay out; nothing goes before the coach approves', async ({ page }) => {
  await fromReview(page); await expect(box(page)).toHaveValue(WORDS); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, 'To parents')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Preview message').click(); await expect(page.getByText(WORDS, { exact: true })).toBeVisible(); await expect(page.getByText(/^Private to Aarav’s parent/)).toBeVisible(); expect((await sent(page)).filter(x => /save_observation|queue_parent/.test(x[0]))).toEqual([]);
  await button(page, 'Edit').click(); await expect(box(page)).toHaveValue(WORDS); await box(page).fill('Aarav was brave'); await button(page, 'Preview message').click(); await button(page, 'Edit').click(); await expect(box(page)).toHaveValue('Aarav was brave'); await button(page, 'Preview message').click(); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
  expect((await sent(page, 'save_observation')).map(x => [x[1].note_text, x[1].recipient_ids])).toEqual([['Aarav was brave.', [KID(0)]]]);
});
/** V6 has no lines that were kept back (PROVISIONAL, 05-DECISIONS, P438), so it is compared where there are none. */
test('from a review with nothing kept back the message stands as V6 draws it', async ({ page, browser }, info) => {
  await fromReview(page, {}, undefined, { ...KEPT, notes: KEPT.notes.filter(n => /^(?:More willing|Confident by)/.test(n.body)) }); await expect(box(page)).toHaveValue(WORDS); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.fb.mode='type';S.fb.who='Aarav';S.fb.text=${JSON.stringify(WORDS)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
});
test('what is kept back from the message is shown: a line that may name another child is added by one tap, a line about harm is only for the coach and never goes', async ({ page }, info) => {
  await fromReview(page); const add = (name: RegExp) => page.getByRole('button', { name }); await expect(box(page)).toHaveValue(WORDS); await expect(page.getByText('Not in the message yet. Only about Aarav?', { exact: true })).toBeVisible(); await expect(add(/^Add: /)).toHaveCount(2);
  await expect(page.getByText('Only for you', { exact: true })).toBeVisible(); await expect(page.getByText('Cut a finger', { exact: true })).toBeVisible(); await expect(page.getByText(/^This is about a child’s safety. It is never sent to parents/)).toBeVisible(); await expect(add(/finger/)).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('held.png'), fullPage: true });
  await add(/^Add: .*Mira/).click(); await expect(box(page)).toHaveValue(`${WORDS} Aarav: helped Mira with the paint.`); await expect(add(/^Add: /)).toHaveCount(1); await expect(page.getByText('Cut a finger', { exact: true })).toBeVisible();
  await button(page, 'Diya').click(); await expect(page.getByText('Cut a finger', { exact: true })).toHaveCount(0); await expect(add(/^Add: /)).toHaveCount(0); expect((await sent(page)).filter(x => /save_observation|queue_parent/.test(x[0]))).toEqual([]);
});
test('what is kept back follows the draft: Home and the Feedback tab, the app started again, and Voice (P454)', async ({ page }, info) => {
  await fromReview(page); const add = page.getByRole('button', { name: /^Add: / }), harm = page.getByText('Cut a finger', { exact: true }), there = async () => { await expect(box(page)).toHaveValue(WORDS); await expect(add).toHaveCount(2); await expect(harm).toBeVisible(); }; await there();
  await tab(page, 'Home'); await tab(page, 'Feedback'); await toParents(page); await there();
  await page.addInitScript(k => { (window as any).__data['rpc class_memory'] = [[k]]; }, KEPT); /* the server still has the review */ await page.reload(); await tab(page, 'Feedback'); await toParents(page); await there(); await page.screenshot({ path: info.outputPath('kept-draft.png'), fullPage: true });
  await button(page, '🎙 Voice').click(); await expect(harm).toBeVisible(); await expect(page.getByText('Some lines of your review are not in the message yet. See them under Type.', { exact: true })).toBeVisible(); await expect(add).toHaveCount(0); await page.screenshot({ path: info.outputPath('kept-voice.png'), fullPage: true });
});
test('words cleared by the coach stay cleared after a look elsewhere', async ({ page }) => { await fromReview(page); await box(page).fill(''); await button(page, 'After class').click(); await toParents(page); await expect(box(page)).toHaveValue(''); });
test('what the coach had begun for this child stays', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...people(SUBJECTS[0], memory(...three)), 'rpc save_class_review': [{ id: 'r', revision: 1, saved_at: at('2026-12-23', '17:20'), joined: 0 }] } }); await tab(page, 'Feedback'); await button(page, 'Aarav').click(); await button(page, '⌨ Type').click(); await box(page).fill('My own words'); await button(page, 'After class').click();
  await page.getByText('Review Beginners', { exact: true }).click(); const sheet = page.getByTestId('v6-review-sheet'); await sheet.getByRole('button', { name: 'Write', exact: true }).click(); await sheet.getByRole('textbox').fill('Aarav was calm.'); await sheet.getByRole('button', { name: 'Prepare my review', exact: true }).click(); await sheet.getByRole('button', { name: 'Save 1 note', exact: true }).click(); await sheet.getByRole('button', { name: 'Write to a parent', exact: true }).click();
  await expect(box(page)).toHaveValue('My own words');
});
test('when what was kept cannot be read, the plain form of V6.5 opens for that child', async ({ page }) => {
  await fromReview(page, {}, async () => { await page.evaluate(() => { (window as any).__broken = ['class_memory']; }); }); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, 'Confidence')).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
});
test('an unfinished review is offered first: Continue opens it, Discard takes it away', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory(...three)) }); await page.getByText('Review Beginners', { exact: true }).click(); const sheet = page.getByTestId('v6-review-sheet'); await sheet.getByRole('button', { name: 'Write', exact: true }).click(); await sheet.getByRole('textbox').fill('Aarav was calm.'); await sheet.getByRole('button', { name: /^Close/ }).first().click(); await button(page, 'Finish later').click();
  await expect(page.getByText('Unfinished review', { exact: true })).toBeVisible(); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0); await button(page, 'Continue').click(); await expect(sheet).toBeVisible(); await sheet.getByRole('button', { name: /^Close/ }).first().click(); await button(page, 'Finish later').click(); await expect(sheet).toHaveCount(0);
  await button(page, 'Discard').click(); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible();
});
test('an administrator is offered no class to review, and whose classes they are not known offers none', async ({ page }) => {
  await past(page, SUBJECTS[0], { role: 'admin', data: people(SUBJECTS[0], memory(...three)) }); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0); await expect(button(page, /^Class history/)).toBeVisible();
});
test('the staff list could not be read: no class is offered as this owner’s, in To parents neither, until it can (P413, B1)', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], memory(...three)), fail: ['academy_staff'] }); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0);
  await button(page, 'To parents').click(); const again = page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true }); await expect(again).toBeVisible(); await expect(button(page, 'Preview message')).toHaveCount(0); await expect(page.getByText(/^Beginners · /)).toHaveCount(0);
  await page.evaluate(() => { (window as any).__broken = []; }); await again.click(); await expect(page.getByText(/^Beginners · /)).toBeVisible(); await expect(button(page, 'Preview message')).toBeVisible();
});
test('two classes of one name on one day are told apart by their time (V6-GAP-25)', async ({ page }) => {
  const own = people(SUBJECTS[0], memory()), twin = { ...SESSIONS[4], id: uuid(71), batch_id: uuid(33), starts_at: at('2026-12-23', '14:00'), ends_at: at('2026-12-23', '15:00') };
  await past(page, SUBJECTS[0], { data: { ...own, batches: [...own.batches!, { ...(own.batches![0] as object), id: uuid(33) }], class_sessions: [...SESSIONS, twin] } });
  await expect(page.getByText('Review Beginners, 4 – 5 PM', { exact: true })).toBeVisible(); await expect(page.getByText('Review Beginners, 2 – 3 PM', { exact: true })).toBeVisible();
});
test('Recordings says how many were kept; not read, it says only what is there', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: people(SUBJECTS[0], { ...memory(...three), 'rpc my_captures': [[{ id: uuid(960), revision: 1, session_id: null, batch_id: null, class_name: null, starts_at: null, students: [{ id: KID(0), name: 'Aarav' }], mode: 'text', purpose: 'student', title: 'Drew with Kabir', words: 'x', points: [], seconds: null, activity_key: null, activity_name: null, has_sound: false, from_file: false, share: null, created_at: '2026-12-21T12:00:00Z' }]] }) }); await expect(page.getByText('1 kept by you', { exact: true })).toBeVisible();
});
// A new coach (P366, finding 2): the class is there but has not begun, so there is nothing to review yet (V6.6-CHG-51). The app says that, and leads to writing.
const LATER = SESSIONS.slice(-1), ahead = () => people(SUBJECTS[0], { ...memory(), class_sessions: LATER });
test('a class that has not begun: Class history says there is nothing to review yet, never "Add a class first", and leads to writing', async ({ page }) => {
  await past(page, SUBJECTS[0], { data: ahead() }); await button(page, /^Class history/).click(); await button(page, 'Review a class').click(); const sheet = page.getByTestId('v6-review-sheet');
  await expect(sheet.getByText('No class to review yet', { exact: true })).toBeVisible(); await expect(sheet.getByText('You can review a class once it has started.', { exact: true })).toBeVisible(); await expect(page.getByText('Add a class first', { exact: true })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Write to a parent', exact: true }).click(); await expect(sheet).toHaveCount(0); await expect(button(page, 'To parents')).toHaveAttribute('aria-pressed', 'true'); await button(page, '⌨ Type').click(); await expect(page.getByLabel('Write feedback', { exact: true })).toBeVisible();
});
test('a class that has not begun: Record Feedback on Home leads to a page with a way to write', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: ahead() }); await button(page, 'Record Feedback').click(); await expect(page.getByText('After your next class, talk for a minute. It waits for you here.', { exact: true })).toBeVisible();
  await button(page, 'Write to a parent').click(); await expect(button(page, 'To parents')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, '⌨ Type')).toBeVisible();
});
