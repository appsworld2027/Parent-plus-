// What the coach's spellings bring late never moves a button: a refusal, a question, a line that comes or goes, however many lines it needs (QA-DEF-13795, 13798; V6-R-24). Fictional names only.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, SUBJECTS, button, people, sent, signIn, tab, uuid, type Data } from './studentsBackend';
import { open as openWeek, press, toClasses, week } from './classesFixture';
import { openMenu, openToday } from './w6-support';

type Said = { student: string; script: string; written: string }[];
const WRITTEN = 'कब्बू', REFUSED = /^About “कब्बू”: /, spelt = (ids: string[], word = 'अनाम'): Said => ids.map(student => ({ student, script: 'devanagari', written: word }));
/** From now on nobody hears how names are written, until `arrive`. */
const hold = (page: Page) => page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window), wait = new Promise<unknown>(done => { w.__go = done; }); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/v6_child_spellings') ? new Response(JSON.stringify(await wait), { status: 200, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
const arrive = async (page: Page, said: Said) => { await page.evaluate(s => (window as any).__go({ scripts: ['devanagari'], said: s }), said); await page.waitForTimeout(500); };
const at = async (page: Page, names: (string | RegExp)[]) => Promise.all(names.map(async name => { const b = (await page.getByRole('button', { name, exact: typeof name === 'string' }).boundingBox())!; return [String(name), Math.round(b.y), Math.round(b.height)]; }));
const write = async (page: Page, text: string, child?: string) => { await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); if (child) await button(page, child).click(); await page.getByLabel('Write feedback', { exact: true }).fill(text); await button(page, 'Preview message').click(); await expect(button(page, 'Edit')).toBeVisible(); };
const TWO = ['Approve and send', 'Edit'], nothingSent = async (page: Page) => { for (const f of ['save_observation', 'queue_parent_feedback', 'send_batch_announcement']) expect(await sent(page, f)).toEqual([]); };

test('Review, a group note: a late refusal stands under the buttons, and a tap where Edit was is Edit', async ({ page }) => {
  await signIn(page); await hold(page); await write(page, `आज ${WRITTEN} ने अच्छा गाया`); const before = await at(page, TWO), edit = (await button(page, 'Edit').boundingBox())!;
  await arrive(page, spelt([KID(3)], WRITTEN)); await expect(page.getByText(REFUSED)).toBeVisible(); expect(await at(page, TWO)).toEqual(before); expect((await page.getByText(REFUSED).boundingBox())!.y).toBeGreaterThan(edit.y + edit.height);
  await page.mouse.click(edit.x + edit.width / 2, edit.y + edit.height / 2); await expect(page.getByTestId('v6-feedback')).toBeVisible(); await nothingSent(page);
});
for (const width of [320, 390]) test(`Review, a group note at ${width}: every name turns out to be written, and nothing moves`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await signIn(page, SUBJECTS[0], { size: 'M' }); await hold(page); await write(page, 'आज सबने अच्छा गाया'); const before = await at(page, TWO); await arrive(page, spelt([0, 1, 2, 3, 4, 5].map(i => KID(i)))); expect(await at(page, TWO)).toEqual(before);
});
test('Review, a child’s note: a late question stands under the buttons; answered, the note goes', async ({ page }) => {
  await signIn(page); await hold(page); await write(page, `${WRITTEN}सोबत छान गायले`, 'Aarav'); const before = await at(page, TWO); await arrive(page, spelt([KID(3)], WRITTEN));
  await expect(page.getByText(/another child’s name\?/)).toBeVisible(); expect(await at(page, TWO)).toEqual(before); await button(page, 'No, not another child').click(); expect(await at(page, TWO)).toEqual(before); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
});
const note = (id: number, student_id: string | null, text: string) => ({ id: uuid(id), student_id, name_unclear: false, text, status: 'pending', scope: student_id ? 'student' : 'batch', flag_category: null });
const draft = (...items: unknown[]) => ({ id: uuid(701), created_at: '2026-12-23T11:41:00Z', academy_id: 'academy-test', voice_note_id: uuid(751), voice_notes: { batch_id: BATCH }, voice_draft_items: items });
const waiting = async (page: Page, data: Data) => { await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: [], ...data }) }); await hold(page); };
test('Review, what was dictated: a late refusal moves nothing', async ({ page }) => {
  await waiting(page, { voice_drafts: [draft(note(711, null, `आज ${WRITTEN} ने अच्छा गाया`))] }); await button(page, 'Review one by one').click(); await expect(button(page, 'Edit')).toBeVisible(); const before = await at(page, TWO);
  await arrive(page, spelt([KID(3)], WRITTEN)); await expect(page.getByText(REFUSED)).toBeVisible(); expect(await at(page, TWO)).toEqual(before); await nothingSent(page);
});
test('Review, what an invited coach saved: a late refusal moves nothing', async ({ page }) => {
  await waiting(page, { voice_drafts: [draft(note(711, null, 'Today the group worked well.'))], v6_waiting_for_owner: [{ id: uuid(731), batch_id: BATCH, note: `${WRITTEN} ने अच्छा गाया`, revision: 2, audience: 'student', student_ids: [KID(1)], coach_name: 'Fictional Coach' }] });
  await page.evaluate(() => { (window as any).__data.voice_drafts = []; }); await button(page, 'Review one by one').click(); const both = ['Approve and send', 'Don’t send. Give it back']; await expect(button(page, 'Approve and send')).toBeVisible(); const before = await at(page, both);
  await arrive(page, spelt([KID(3)], WRITTEN)); await expect(page.getByText(REFUSED)).toBeVisible(); expect(await at(page, both)).toEqual(before); await nothingSent(page);
});
for (const [what, ids] of [['the line goes', [0, 1, 2, 3, 4, 5]], ['the line names children', [0]]] as const) test(`a private conversation: ${what}, and Block and Report stay where they are`, async ({ page }) => {
  const families = [{ student_id: KID(0), student_name: 'Aarav', status: 'connected', link_id: 'l1', held_count: 0 }]; await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { families, family_thread_states: [], family_messages: [{ id: 'm1', link_id: 'l1', sender: 'parent', body: 'Will there be class on Friday?', created_at: '2026-12-21T03:00:00Z' }] }) }); await hold(page);
  await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await button(page, 'Next steps').click(); await button(page, /Messages with Aarav’s family$/).click(); await page.getByLabel('Message', { exact: true }).fill('आज अच्छा गाया'); await expect(page.getByText(/^We could not check the children’s names/)).toBeVisible();
  const three = ['Send message', 'Block conversation', 'Report conversation'], before = await at(page, three); await arrive(page, spelt(ids.map(i => KID(i)))); await expect(page.getByText(/^We could not check the children’s names/)).toHaveCount(0); expect(await at(page, three)).toEqual(before);
});

/** A class sheet with a Hindi text in it, before the spellings are there. */
const sheet = async (page: Page, what: 'message' | 'cancel', { width = 390, size = 'M', names, text = 'आज सबने अच्छा गाया' }: { width?: number; size?: string; names?: string[]; text?: string } = {}) => {
  const data = week(); if (names) data.students.forEach((s, i) => { s.name = names[i]; }); await page.setViewportSize({ width, height: 812 }); await openWeek(page, { data, size }); await hold(page); await toClasses(page); await press(page, /, Beginners,/);
  await press(page, what === 'message' ? /^Send broadcast message/ : /^Cancel the class/); await page.getByLabel(what === 'message' ? 'Your message' : 'Reason (parents will read it)', { exact: true }).fill(text); await expect(page.getByText(/^We could not check the children’s names/)).toBeVisible(); return [what === 'message' ? 'Approve and send' : 'Cancel and tell parents', 'Not now'];
};
const EVERYDAY = ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'], LONG = ['Venkatasubramanian Krishnamurthy', 'Lakshminarayanan Ramachandran', 'Sivaramakrishnan Balasubramanian', 'Anantapadmanabhan Iyer', 'Om', 'Jo'];
for (const names of [EVERYDAY, LONG]) for (const size of ['M']) for (const width of [320, 360, 390]) test(`the line about ${names === LONG ? 'long' : 'everyday'} names at ${width}, text ${size}, moves no button of the message sheet`, async ({ page }) => {
  const two = await sheet(page, 'message', { width, size, names }), before = await at(page, two); await arrive(page, []); await expect(page.getByText(/^We could not check these names/)).toBeVisible(); expect(await at(page, two)).toEqual(before);
});
for (const what of ['message', 'cancel'] as const) for (const [how, said] of [['a late refusal', spelt(['k3'], WRITTEN)], ['the line going', spelt(['k0', 'k1', 'k2', 'k3', 'k4', 'k5'])]] as const) test(`${how} moves no button of the ${what} sheet`, async ({ page }) => {
  const [yes, no] = await sheet(page, what, { text: `${WRITTEN} बीमार है` }), before = await at(page, [no]); await arrive(page, said); expect(await at(page, [no])).toEqual(before); if (how === 'a late refusal') await expect(page.getByText(REFUSED)).toBeVisible(); else expect((await at(page, [yes]))[0][0]).toBe(yes);
});
test('a late refusal moves no button of the reply to an enquiry', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { visitor_requests: [{ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya' }] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: { scripts: [], said: [] } } }); await hold(page);
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, 'Reply to Priya').first().click(); await page.getByLabel('Your message', { exact: true }).fill(`नमस्ते, ${WRITTEN} को यह बहुत पसंद है।`); await expect(page.getByText(/^We could not check the children’s names/)).toBeVisible();
  const three = ['Approve and copy', /^Call /, 'Not now'], before = await at(page, three); await arrive(page, spelt(['k3'], WRITTEN)); await expect(page.getByText(REFUSED)).toBeVisible(); expect(await at(page, three)).toEqual(before);
});
