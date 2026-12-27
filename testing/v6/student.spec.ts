// V6-SCR-27 Student compared with the locked prototype, and its rules. V6-ACT-49.
import { expect, test, type Page } from '@playwright/test';
import { KID, uuid, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, v6On, type Setup, type Who } from './studentsBackend';

const seen = (who: Who) => people(who, { feedback_facts: [{ student_id: KID(0), skills: NOTED(who), milestone: who.mile, recorded_at: '2026-12-21T12:00:00Z' }, { student_id: KID(1), skills: ['Confidence'], milestone: 'Another child', recorded_at: '2026-12-22T12:00:00Z' }] });
const NOTED = (who: Who) => [who.skills[0], ...who.skills.slice(-2)];
const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, { data: seen(who), ...setup }); await tab(page, 'Students'); await page.getByText(who.kids[0], { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const parentCard = (page: Page) => button(page, /Connect Aarav’s parent$/);

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who);
  // The name row (05-DECISIONS section 7) and the doors to kept screens (section 1, ruling 3) stand below everything V6 draws; nothing V6 draws may move for it.
  // The Parent card is also the way to invite: V6 draws it but has no place to do it. Only that button is extra, and its words are compared.
  expect(await same(page, await v6On(browser, who, 'student'), 'student', n => info.outputPath(n), [/^Parent, Not connected yet, Invite with consent\. We never message without you\. Connect .+’s parent$/, /^(Correct the name|Safety card|Pause, move or leave a class|Families connected)›?$/, /^›$/], ['Safety card›', 'Correct the name›', 'Pause, move or leave a class›', 'Families connected›'])).toEqual([]);
});
test('progress is this child’s own; with none it says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { feedback_facts: [{ student_id: KID(1), skills: ['Focus'], milestone: 'Another child', recorded_at: '2026-12-22T12:00:00Z' }] }) });
  await expect(page.getByText('No progress noted yet', { exact: true })).toBeVisible(); await expect(page.getByText('0 of 5 skills growing', { exact: true })).toBeVisible();
});
test('a skill of a lesson that is not a main area of the course counts too; the line holds V6’s words and no more', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0], { feedback_facts: [{ student_id: KID(0), skills: ['Curiosity', 'Focus'], milestone: '', recorded_at: '2026-12-22T12:00:00Z' }] }) });
  await expect(page.getByText('2 of 6 skills growing', { exact: true })).toBeVisible();
});
test('Share feedback opens Feedback for this child (V6-ACT-49)', async ({ page }) => {
  await open(page); await button(page, 'Share feedback for Aarav').click(); await expect(page.getByTestId('v6-feedback')).toBeVisible();
  await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
test('a child without a class: put in one here, and only then feedback', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), enrolments: [] } });
  await button(page, 'Share feedback for Aarav').click(); await expect(page.getByText('Add Aarav to a class first', { exact: true })).toBeVisible();
  await button(page, 'Add to a class').click(); await page.getByTestId('v6-sheet').getByText('Beginners', { exact: true }).click();
  await expect(button(page, 'Add to a class')).toHaveCount(0); expect((await sent(page, 'add_batch_students'))[0][1].student_ids).toEqual([KID(0)]);
});
const away = (...who: number[]) => ({ enrolment_pauses: who.map(i => ({ id: uuid(300 + i), enrolment_id: uuid(200 + i), paused_from: '2026-12-20', paused_until: null, cancelled_at: null })) });
test('the page of a paused child says why there is no feedback now', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0) } }); await button(page, 'Share feedback for Aarav').click();
  await expect(page.getByText('Aarav is paused. Resume first, under Pause, move or leave a class', { exact: true })).toBeVisible();
});
test('Feedback leaves a paused child out', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0) } }); await tab(page, 'Feedback'); await expect(button(page, 'Mira S')).toBeVisible(); await expect(button(page, 'Aarav')).toHaveCount(0);
});
test('a class where everyone is paused says so in Feedback', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0, 1, 2, 3, 4, 5) } }); await tab(page, 'Feedback');
  await expect(page.getByText('Everyone in this class is paused', { exact: true })).toBeVisible(); await expect(page.getByText('No students yet', { exact: true })).toHaveCount(0);
});
test('an invitation needs the coach’s check, goes to one e-mail and says nothing about the child', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page); await parentCard(page).click();
  const make = button(page, 'Make the invitation'); await page.getByLabel('Parent’s email', { exact: true }).fill('parent@example.test'); await expect(make).toBeDisabled();
  await page.getByRole('checkbox').click(); await make.click(); await button(page, 'Copy the invitation').click(); await expect(page.getByText('Invitation copied', { exact: true })).toBeVisible();
  const ink = (text: RegExp) => page.getByText(text).evaluate(e => getComputedStyle(e).color); expect(await ink(/^Invitation copied$/)).toBe(await ink(/^Ready\. Share it only/)); // done, not a warning (QA-DEF-13399)
  expect((await sent(page, 'issue_parent_link_invite'))[0][1]).toMatchObject({ target_student: KID(0), guardian_email: 'parent@example.test' });
  expect(await page.evaluate(() => navigator.clipboard.readText())).not.toMatch(/Aarav|Beginners|circle|Focus/i);
});
test('a parent who asked is connected only after the coach checked', async ({ page }) => {
  const data = seen(SUBJECTS[0]); data.families = [{ student_id: KID(0), student_name: 'Aarav', status: 'requested', held_count: 0 }]; data.requests = [{ id: 'r1', student_id: KID(0), student_name: 'Aarav', parent_user_id: 'p', guardian_email: 'parent@example.test', parent_name: 'Fictional Priya', child_name: 'Aarav', born_on: null }, { id: 'r2', student_id: KID(1), student_name: 'Mira S', parent_user_id: 'q', guardian_email: 'other@example.test', parent_name: 'Fictional Other', child_name: 'Mira', born_on: null }];
  await open(page, SUBJECTS[0], { data }); await expect(page.getByText('Waiting for your yes', { exact: true })).toBeVisible(); await parentCard(page).click();
  await expect(page.getByText('Fictional Other', { exact: false })).toHaveCount(0); const yes = button(page, 'Yes, connect them'); await expect(yes).toBeDisabled();
  await page.getByRole('checkbox', { name: 'I checked that this is Aarav’s parent.' }).click(); await yes.click();
  await expect.poll(() => sent(page, 'review_parent_connection_request')).toEqual([['review_parent_connection_request', { target_request: 'r1', approve: true }]]);
});
const connected = () => { const data = seen(SUBJECTS[0]); data.families = [{ student_id: KID(0), student_name: 'Aarav', status: 'connected', link_id: 'l1', held_count: 0 }, { student_id: KID(1), student_name: 'Mira S', status: 'connected', link_id: 'l2', held_count: 0 }]; data.family_thread_states = []; data.family_messages = [{ id: 'm1', link_id: 'l1', sender: 'parent', body: 'Will there be class on Friday?', created_at: '2026-12-21T03:00:00Z' }, { id: 'm2', link_id: 'l2', sender: 'parent', body: 'Another family’s words', created_at: '2026-12-22T03:00:00Z' }]; return data; };
test('a connected family’s conversation opens from the Parent card, this family’s only, and Back returns to the child', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: connected() }); await expect(page.getByText('Connected', { exact: true })).toBeVisible(); await expect(page.getByText('Updates you approve reach them in Parent Plus. Tap for messages.', { exact: true })).toBeVisible(); await button(page, /Messages with Aarav’s family$/).click();
  await expect(page.getByText('Will there be class on Friday?', { exact: true })).toBeVisible(); await expect(page.getByText('Another family’s words', { exact: true })).toHaveCount(0);
  await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible();
  expect((await sent(page, 'send_family_message')).map(x => x[1])).toEqual([{ target_link: 'l1', body_in: 'Yes, at 4 PM.' }]);
  await button(page, 'Back').click(); await expect(button(page, 'Share feedback for Aarav')).toBeVisible();
});
test('a private message: a word that may be a child’s name is asked first, then it goes (V6-R-27)', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...connected(), 'rpc v6_message_words_to_ask': [['Kabirbhai']] } }); await button(page, /Messages with Aarav’s family$/).click(); await page.getByLabel('Message', { exact: true }).fill('He danced with Kabirbhai.'); await button(page, 'Send message').click();
  await expect(page.getByText('Is “Kabirbhai” another child’s name? This family must not read it.', { exact: true })).toBeVisible(); expect(await sent(page, 'send_family_message')).toEqual([]); await button(page, 'No, not another child').click(); await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible();
  expect((await sent(page)).map(x => x[0]).filter(n => /v6_ordinary|send_family/.test(n))).toEqual(['v6_ordinary_words', 'send_family_message']);
});
test('"Tap for messages" stands only where a tap opens them: not for the administrator (QA-DEF-13567)', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'admin', data: connected() }); await expect(page.getByText('Connected', { exact: true })).toBeVisible(); await expect(page.getByText('Updates you approve reach them in Parent Plus.', { exact: true })).toBeVisible(); await expect(page.getByText(/Tap for messages/)).toHaveCount(0); await expect(button(page, /Messages with Aarav’s family$/)).toHaveCount(0);
});
test('a coach who is not the owner is offered no conversation: the server gives it to the owner only', async ({ page }) => { await open(page, SUBJECTS[0], { role: 'coach', data: { ...connected(), families: null } }); await expect(page.getByText('Ask your academy', { exact: true })).toBeVisible(); await expect(button(page, /Messages with Aarav’s family$/)).toHaveCount(0); });
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { size }); expect(await cutOff(page, 'student', width)).toEqual([]);
});
test('a child’s name can be corrected: only the name is sent, and the screen shows it', async ({ page }) => {
  await open(page); await button(page, /^Correct the name/).click(); const box = page.getByLabel('Name', { exact: true }); await expect(box).toHaveValue('Aarav'); await expect(button(page, 'Save the name')).toBeDisabled();
  await box.fill('  Aarav   K '); await button(page, 'Save the name').click(); await expect(page.getByText('Name saved', { exact: true })).toBeVisible(); await expect(page.getByText('Aarav K', { exact: true }).first()).toBeVisible();
  expect((await sent(page, 'v6_rename_student')).map(x => x[1])).toEqual([{ target_student: KID(0), was: 'Aarav', new_name: 'Aarav K' }]);
});
test('a name that could not be saved stays in the box, and the screen says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { fail: ['v6_rename_student'] }); await button(page, /^Correct the name/).click(); await page.getByLabel('Name', { exact: true }).fill('Aarav K'); await button(page, 'Save the name').click();
  await expect(page.getByText('That could not be saved. Try again.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Aarav K');
});
for (const [role, may] of [['coach', 1], ['admin', 0]] as const) test(`${role}: ${may ? 'may' : 'may not'} correct the name`, async ({ page }) => { await open(page, SUBJECTS[0], { role, data: people(SUBJECTS[0], { families: null }) }); await expect(button(page, /^Correct the name/)).toHaveCount(may); });
test('a class that could not be saved says so in the sheet, where the coach is looking (QA-DEF-13393)', async ({ page }) => {
  const data = seen(SUBJECTS[0]); data.enrolments = []; await open(page, SUBJECTS[0], { data, fail: ['add_batch_students'] }); await button(page, 'Add to a class').click();
  const sheet = page.getByTestId('v6-sheet'); await sheet.getByRole('button', { name: /^Beginners/ }).click(); await expect(sheet.getByText('That could not be saved. Try again.', { exact: true })).toBeVisible();
});
test('before the database can save a name, the coach reads that it is not possible yet, not "try again"', async ({ page }) => {
  await open(page); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, o: any) => String(i.url ?? i).includes('v6_rename_student') ? new Response(JSON.stringify({ code: 'PGRST202', message: 'no function' }), { status: 404, headers: { 'Content-Type': 'application/json' } }) : inner(i, o); });
  await button(page, /^Correct the name/).click(); await page.getByLabel('Name', { exact: true }).fill('Aarav K'); await button(page, 'Save the name').click();
  await expect(page.getByText('Names cannot be changed here yet. Nothing was changed.', { exact: true })).toBeVisible(); await expect(page.getByText('Name saved', { exact: true })).toHaveCount(0);
});
test('how the owner wrote a name stands: an invited coach reads it and cannot change it, their own answer they can (QA-DEF-13764)', async ({ page }) => {
  const id = KID(0), data = { ...connected(), families: null, 'rpc v6_child_spellings': [{ scripts: ['devanagari', 'gujarati'], said: [{ student: id, script: 'devanagari', written: 'आरव', kept: true }, { student: id, script: 'gujarati', written: 'આરવ' }] }] } as any;
  await open(page, SUBJECTS[0], { role: 'coach', data }); await expect(page.getByText('In your language: आरव. Only the owner of the academy can change it.', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: /आरव/ })).toHaveCount(0); await expect(page.getByRole('button', { name: /આરવ/ })).toBeVisible();
  // Written by the owner while this screen was open: refused, and the reason is the true one.
  await page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/v6_save_child_spelling') ? new Response(JSON.stringify({ code: 'P0409', message: 'This name has an answer already' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await page.getByRole('button', { name: /આરવ/ }).click(); await button(page, 'Take it away').click(); await expect(page.getByText('This name is written already. Ask the owner of the academy to change it.', { exact: true })).toBeVisible();
});
test('a private message: whose names could not be checked is said, not the child’s own; a refusal shows the word (QA-DEF-13758, 13765)', async ({ page }) => {
  const spelt = (written: string | null) => [{ scripts: ['devanagari'], said: written ? [{ student: '00000000-0000-4000-8000-000000000103', script: 'devanagari', written }] : [] }]; await open(page, SUBJECTS[0], { data: { ...connected(), 'rpc v6_child_spellings': spelt(null) } }); await button(page, /Messages with Aarav’s family$/).click(); const box = page.getByLabel('Message', { exact: true });
  await box.fill('He sang well'); await expect(page.getByText(/^We could not check/)).toHaveCount(0); await box.fill('कब्बू ने आज अच्छा गाया'); const line = page.getByText(/^We could not check these names in your language: /); await expect(line).toBeVisible(); await expect(line).not.toContainText('Aarav');
  await page.evaluate(s => { const w = window as any; w.__data['rpc v6_child_spellings'] = s; const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/send_family_message') ? new Response(JSON.stringify({ code: '22023', message: 'This message names another child. Take that name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); }, spelt('कब्बू'));
  await button(page, 'Send message').click(); await expect(page.getByText(/^About “कब्बू”: /)).toBeVisible();
});
test('a private message only the server refuses, for a last name two children share: the word is shown (QA-DEF-14910)', async ({ page }) => {
  const mine = connected() as any, students = mine.students.map((s: any, i: number) => ({ ...s, name: i === 0 ? 'Kiran Patel' : i === 1 ? 'Riya Patel' : s.name }));
  await signIn(page, SUBJECTS[0], { data: { ...mine, students, 'rpc v6_child_spellings': [{ scripts: ['devanagari'], said: [{ student: students[1].id, script: 'devanagari', written: 'रिया पटेल' }] }] } }); await tab(page, 'Students'); await page.getByText('Kiran Patel', { exact: true }).click(); await page.getByRole('button', { name: /^Messages with / }).click();
  await page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/send_family_message') ? new Response(JSON.stringify({ code: '22023', message: 'This message names another child. Take that name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await page.getByLabel('Message', { exact: true }).fill('किरण पटेल ने अच्छा गाया'); await button(page, 'Send message').click(); await expect(page.getByText(/^About “पटेल”: /)).toBeVisible();
});
