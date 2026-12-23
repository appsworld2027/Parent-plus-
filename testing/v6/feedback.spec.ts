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
test('during a class started early, Quick note is about that class', async ({ page }) => {
  const early = { ...SESSIONS[4], id: uuid(70), batch_id: uuid(32), starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') }, own = people(SUBJECTS[0]);
  await open(page, SUBJECTS[0], { data: { ...own, batches: [...own.batches!, { ...(own.batches![0] as object), id: uuid(32), name: 'Advanced' }], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }],
    enrolments: [...own.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: uuid(32), starts_on: '2026-01-01', ends_on: null }] } });
  await expect(page.getByText('Advanced · today', { exact: true })).toBeVisible(); await expect(button(page, 'Aarav')).toHaveCount(0);
  await tab(page, 'Today' as 'Feedback'); await button(page, '✎ Quick note').click(); await expect(page.getByText('Advanced · today', { exact: true })).toBeVisible();
});
test('two children with the same name can be told apart in the chips and in the review; the message keeps the plain name (V6-R-25)', async ({ page }) => {
  const own = people(SUBJECTS[0]), kids = own.students as { name: string; created_at?: string }[]; kids[1].name = 'Aarav'; kids[0].created_at = '2026-11-03T10:00:00Z'; kids[1].created_at = '2026-12-21T10:00:00Z';
  await open(page, SUBJECTS[0], { data: own }); await button(page, 'Aarav, added 21 Dec 2026').click(); await button(page, 'Focus').click(); await button(page, 'Preview message').click();
  await expect(page.getByText('Private to Aarav, added 21 Dec 2026’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText(/^Aarav worked on/)).toBeVisible();
});
test('Quick with choices made matches V6', async ({ page, browser }, info) => {
  await open(page); for (const b of ['Mira S', 'Focus', 'Fine motor', 'Strong', 'Effort: Great']) await button(page, b).click();
  const topic = SUBJECTS[0].topic;
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.fb.who='Mira S';S.fb.skills=['Focus','Fine motor'];S.fb.conf='Strong';S.fb.eff='Great';S.fb.topic=${JSON.stringify(topic)};S.fb.next=${JSON.stringify(`Practise ${topic.toLowerCase()}`)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
});
test('Voice: an unclear name is asked as V6 asks it, never guessed (V6-ACT-48)', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], spoken(SUBJECTS[0])); await button(page, '🎙 Voice').click(); await record(page); await expect(page.getByText('Which Mira?', { exact: true })).toBeVisible();
  expect(await same(page, await v6On(browser, SUBJECTS[0], 'feedback', `S.f.fbq=1;S.fb.mode='voice';S.fb.amb=true;S.fb.tr=${JSON.stringify(heard)}`), 'feedback', n => info.outputPath(n))).toEqual([]);
  expect(await sent(page, 'assign_voice_draft_item')).toEqual([]);
  await button(page, 'Mira K').last().click(); await expect(page.getByText('Which Mira?', { exact: true })).toHaveCount(0);
  await button(page, 'Preview message').click(); await expect(page.getByText('Private to Mira K’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText('Private to Aarav’s parent.', { exact: false })).toBeVisible();
  expect(await sent(page, 'save_observation')).toEqual([]);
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
  await open(page); await button(page, 'Focus').click(); await page.getByLabel('Topic covered', { exact: true }).fill('Circles'); await expect(page.getByLabel('Next step', { exact: true })).toHaveValue('Practise circles');
  await button(page, 'Preview message').click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await button(page, 'Edit').click();
  await expect(button(page, 'Focus')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByLabel('Topic covered', { exact: true })).toHaveValue('Circles'); expect(await sent(page)).toEqual([]);
});
test('no class, and a class with nobody in it, each say what to do', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { batches: [], class_sessions: [] }) }); await expect(page.getByText('Start with a class', { exact: true })).toBeVisible();
  await page.evaluate(b => { (window as any).__data.batches = [b]; (window as any).__data.enrolments = []; }, { id: BATCH, name: 'Beginners', archived_at: null }); await tab(page, 'Students'); await tab(page, 'Feedback');
  await expect(page.getByText('Add the children in this class first.', { exact: true })).toBeVisible();
});
test('a class on another day says which day', async ({ page }) => { await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: SESSIONS.slice(0, 4) }) }); await expect(page.getByText('Beginners · Mon', { exact: true })).toBeVisible(); });
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[3], { size }); expect(await cutOff(page, 'feedback', width)).toEqual([]);
});
