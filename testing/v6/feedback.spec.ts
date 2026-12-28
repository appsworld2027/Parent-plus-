// V6-SCR-28 Feedback compared with the locked prototype, its three ways, and its rules. V6-ACT-43 to 50, V6-R-24, V6-R-27.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, at, SESSIONS, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, uuid, v6On, type Setup, type Who } from './studentsBackend';

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, setup); await tab(page, 'Feedback'); };
const NOTE = '00000000-0000-4000-8000-000000000901', item = (id: number, student_id: string | null, text: string, more = {}) => ({ id: uuid(id), student_id, name_unclear: !student_id, text, status: 'pending', scope: 'student', flag_category: null, ...more });
const heard = 'Mira did really well today. Aarav needs to keep going with focus.';
const spoken = (who: Who) => ({ data: people(who, { voice_drafts: [{ id: uuid(800), created_at: '2026-12-23T11:50:00Z', academy_id: 'academy-test', voice_note_id: NOTE, voice_notes: { batch_id: BATCH }, voice_draft_items: [item(801, null, 'Mira did really well today.'), item(802, KID(0), 'Aarav needs to keep going with focus.')] }] }), voice: { draftId: uuid(800), transcript: heard, items: [], unassigned: '' } });
const record = async (page: Page) => { await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400); await button(page, 'Stop recording').click(); };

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
    expect(await same(page, await v6On(browser, who, 'feedback', `S.fb.mode='voice'`), 'feedback', n => info.outputPath(n))).toEqual([]);
  });
}
test('during a class started early, Feedback is about that class, and Quick note opens Record', async ({ page }) => {
  const early = { ...SESSIONS[4], id: uuid(70), batch_id: uuid(32), starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') }, own = people(SUBJECTS[0]);
  await open(page, SUBJECTS[0], { data: { ...own, batches: [...own.batches!, { ...(own.batches![0] as object), id: uuid(32), name: 'Advanced' }], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }],
    enrolments: [...own.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: uuid(32), starts_on: '2026-01-01', ends_on: null }] } });
  await expect(page.getByText('Advanced · today', { exact: true })).toBeVisible(); await expect(button(page, 'Aarav')).toHaveCount(0);
  await tab(page, 'Home'); await button(page, '✎ Quick note').click(); await expect(page.getByTestId('v6-record-sheet')).toBeVisible();
});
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
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.f.fbq=1;S.fb.mode='voice';S.fb.amb=true;S.fb.tr=${JSON.stringify(heard)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
  expect(await sent(page, 'assign_voice_draft_item')).toEqual([]);
  await button(page, 'Mira K').last().click(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await button(page, 'Preview message').click(); await expect(page.getByText('Private to Mira K’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText('Private to Aarav’s parent.', { exact: false })).toBeVisible();
  expect(await sent(page, 'save_observation')).toEqual([]);
});
test('Voice of an invited coach: the words wait for the owner, one message for each child, and nothing goes to a family (QA-DEF-14206)', async ({ page }) => {
  await open(page, SUBJECTS[0], { ...spoken(SUBJECTS[0]), role: 'coach' }); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible(); await button(page, 'Mira K').last().click(); await button(page, 'Preview message').click();
  await expect(page.getByText('Your academy’s owner sends messages to parents. Yours is saved for them.', { exact: true })).toBeVisible(); await expect(button(page, 'Approve and send')).toHaveCount(0); await button(page, 'Approve and save for the owner').click();
  await expect(page.getByText('Saved for the owner', { exact: true })).toBeVisible(); await expect(page.getByText('No parent has seen it.', { exact: false })).toBeVisible(); await expect(page.getByTestId('v6-sent')).toHaveCount(0);
  const all = await sent(page), names = all.map(x => x[0]); expect(names).not.toContain('queue_parent_feedback'); expect(all.filter(x => x[0] === 'save_observation').map(x => [x[1].audience_kind, x[1].recipient_ids, x[1].target_batch])).toEqual([['student', [KID(2)], BATCH], ['student', [KID(0)], BATCH]]);
  expect(all.filter(x => x[0] === 'v6_ask_owner').map(x => x[1].target_observation)).toEqual([uuid(801), uuid(802)]); expect(names.lastIndexOf('v6_ask_owner')).toBeLessThan(names.indexOf('finish_voice_draft')); // closed only when the owner can see them
});
test('Voice that is away says so, and the recording is read again, not lost', async ({ page }) => {
  await open(page); await button(page, '🎙 Voice').click(); await button(page, 'Preview message').click(); await expect(page.getByText('Record what you saw first', { exact: true })).toBeVisible();
  await record(page); await expect(page.getByText('Voice isn’t available right now. Type it instead.', { exact: true })).toBeVisible();
  await button(page, 'Record feedback').click(); await expect.poll(async () => (await sent(page, 'voice-draft')).length).toBe(2); expect((await sent(page, 'create_voice_note')).length).toBe(1);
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
