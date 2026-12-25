// "How do you write it in your language?" (05-DECISIONS, names): asked once per child, in Add students and on the child's screen, never holding anything up; Review says which children nobody answered for.
import { expect, test, type Page } from '@playwright/test';
import { KID, SIZES, SUBJECTS, button, cutOff, people, sent, signIn, tab, type Data } from './studentsBackend';

const WRITES = 'rpc v6_child_spellings', SAVES = 'rpc v6_save_child_spelling';
const known = (scripts: string[], said: { student: string; script: string; written: string | null }[] = []): Data => people(SUBJECTS[0], { [WRITES]: [{ scripts, said }], [SAVES]: [null] });
const HINDI = ['latin', 'devanagari'], ask = (page: Page, name: string) => page.getByText(`How do you write ${name} in your language?`, { exact: true });
const answers = async (page: Page) => (await sent(page, 'v6_save_child_spelling')).map(([, b]) => [b.target_student, b.script_in, b.written_in]);
const student = async (page: Page, name: string) => { await tab(page, 'Students'); await page.getByText(name, { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const write = async (page: Page, name: string, written: string) => { await page.getByLabel(`${name} in your language`, { exact: true }).fill(written); await button(page, 'Save').click(); };
/** Opens the field where the question shows a suggestion first. */
const own = async (page: Page) => { const other = button(page, 'Another way'); if (await other.count()) await other.click(); else await button(page, 'Write it').click(); };

test('a child: asked, answered, saved, and never asked again; the answer can be corrected', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await expect(ask(page, 'Kabir')).toBeVisible();
  await own(page); await write(page, 'Kabir', 'कबीर'); await expect(ask(page, 'Kabir')).toHaveCount(0); expect(await answers(page)).toEqual([[KID(3), 'devanagari', 'कबीर']]);
  await expect(page.getByText('कबीर', { exact: true })).toBeVisible(); await page.getByRole('button', { name: /In your language/ }).click(); await expect(page.getByLabel('Kabir in your language', { exact: true })).toHaveValue('कबीर'); await write(page, 'Kabir', 'कबिर'); await expect.poll(async () => (await answers(page)).at(-1)).toEqual([KID(3), 'devanagari', 'कबिर']);
});
test('a corrected name: the old spelling is gone at once, here and on Review, and the new name is asked about', async ({ page }) => {
  // The server counts an answer only for the name it was given for (202612252300).
  const others = ['आरव', 'मीरा', 'मीरा', '', 'दिया', 'रोहन'].flatMap((written, i) => (written ? [{ student: KID(i), script: 'devanagari', written }] : []));
  await signIn(page, SUBJECTS[0], { data: known(HINDI, [...others, { student: KID(3), script: 'devanagari', written: 'कबीर' }]) }); await student(page, 'Kabir'); await expect(page.getByText('कबीर', { exact: true })).toBeVisible();
  await page.evaluate(said => { const w = window as any, inner = w.fetch; let renamed = false; w.fetch = async (i: any, o: any) => { const url = String(i.url ?? i); if (url.includes('v6_rename_student')) renamed = true; return renamed && url.includes('v6_child_spellings') ? new Response(JSON.stringify({ scripts: ['latin', 'devanagari'], said }), { status: 200, headers: { 'Content-Type': 'application/json' } }) : inner(i, o); }; }, others);
  await button(page, /^Correct the name/).click(); await page.getByLabel('Name', { exact: true }).fill('Tanvi'); await button(page, 'Save the name').click();
  await expect(ask(page, 'Tanvi')).toBeVisible(); await expect(page.getByText('कबीर', { exact: true })).toHaveCount(0);
  await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await page.getByLabel('Write feedback', { exact: true }).fill('आज सबने अच्छा काम किया'); await button(page, 'Preview message').click(); await expect(page.getByText(/could not check Tanvi’s name|could not check .*Tanvi/)).toBeVisible();
});
test('left out: saved as left out, not asked again, and still possible later', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await button(page, 'Skip').click(); await expect(ask(page, 'Kabir')).toHaveCount(0); expect(await answers(page)).toEqual([[KID(3), 'devanagari', null]]);
  await expect(page.getByRole('button', { name: /In your language/ })).toBeVisible();
});
test('not asked: a coach who writes in English only, a server without the answer, a child answered for', async ({ page }) => {
  for (const data of [known(['latin']), people(SUBJECTS[0]), known(HINDI, [{ student: KID(3), script: 'devanagari', written: 'कबीर' }])]) { const p = await page.context().browser()!.newPage(); await signIn(p, SUBJECTS[0], { data }); await student(p, 'Kabir'); await p.waitForTimeout(300); await expect(ask(p, 'Kabir')).toHaveCount(0); await p.close(); }
});
test('an answer in English letters, or one the server refuses, says so and stays to be corrected', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await own(page); await write(page, 'Kabir', 'Kabeer'); await expect(page.getByText('Write it in the letters you use for parents.', { exact: true })).toBeVisible(); expect(await answers(page)).toEqual([]);
  await page.evaluate(() => { (window as any).__broken = ['v6_save_child_spelling']; }); await write(page, 'Kabir', 'कबीर'); await expect(page.getByText('That could not be saved. Try again.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Kabir in your language', { exact: true })).toHaveValue('कबीर');
});
test('Add students: one child at a time, after the typing; the button is never held back and each answer goes to its child', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await tab(page, 'Students'); await button(page, /^(\+ )?Add students$/).click(); const box = page.getByLabel('Student names', { exact: true });
  await box.fill('Tara\nतारा\nVed\nVed\nIra'); await expect(ask(page, 'Tara')).toBeVisible(); await own(page); await write(page, 'Tara', 'तारा'); await expect(page.getByText('How do you write तारा in English letters?', { exact: true })).toBeVisible(); await button(page, 'Skip').click(); await expect(ask(page, 'Ved')).toBeVisible(); await button(page, 'Skip').click(); await expect(ask(page, 'Ira')).toBeVisible();
  expect(await answers(page)).toEqual([]); await button(page, 'Add these students').click(); await expect(page.getByTestId('v6-students')).toBeVisible();
  const kids = (await sent(page, 'save_student_profile')).map(([, b]) => [b.student_name, b.target_student]); await expect.poll(async () => (await answers(page)).length).toBe(4);
  expect((await answers(page)).map(a => [kids.find(k => k[1] === a[0])![0], a[2]])).toEqual([['Tara', 'तारा'], ['तारा', null], ['Ved', null], ['Ved', null]]); // both children named Ved; Ira is asked on her own screen
});
test('Add students without another script is V6’s screen, with no question', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(['latin']) }); await tab(page, 'Students'); await button(page, /^(\+ )?Add students$/).click(); await page.getByLabel('Student names', { exact: true }).fill('Tara'); await page.waitForTimeout(1200); await expect(page.getByText(/in your language/)).toHaveCount(0);
});
test('Review: a quiet line for the children nobody answered for, and Approve works all the same', async ({ page }) => {
  const said = [0, 1, 2].map(i => ({ student: KID(i), script: 'devanagari', written: 'आरव' })), data = known(HINDI, said); (data.families as { status: string }[]).forEach(f => { f.status = 'connected'; });
  await signIn(page, SUBJECTS[0], { data }); await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await page.getByRole('textbox').last().fill('आज सबने बहुत अच्छा काम किया'); await button(page, 'Preview message').click();
  await expect(page.getByText('We could not check these names in your language: Kabir, Diya and Rohan. Please read once more. You can write them on the child’s page.', { exact: true })).toBeVisible(); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
});
test('Review: said also to a coach who has sent nothing yet; not where the server has no such question', async ({ page }) => {
  for (const [data, lines] of [[known([]), 1], [people(SUBJECTS[0]), 0]] as const) { const p = await page.context().browser()!.newPage(); await signIn(p, SUBJECTS[0], { data }); await tab(p, 'Feedback'); await button(p, '⌨ Type').click(); await p.getByRole('textbox').last().fill('आज सबने बहुत अच्छा काम किया'); await button(p, 'Preview message').click(); await expect(button(p, 'Approve and send')).toBeVisible(); await p.waitForTimeout(300); await expect(p.getByText('We could not check these names in your language: Aarav, Mira S, Mira K and 3 more. Please read once more. You can write them on the child’s page.', { exact: true })).toHaveCount(lines); await p.close(); }
});
test('Review: nothing is said about a message in English', async ({ page }) => {
  const data = known(HINDI); await signIn(page, SUBJECTS[0], { data }); await tab(page, 'Feedback'); await button(page, 'Steady').click(); await button(page, 'Preview message').click(); await expect(button(page, 'Approve and send')).toBeVisible(); await page.waitForTimeout(300); await expect(page.getByText(/could not check/)).toHaveCount(0);
});
/** From now on the server's answers about spellings come three seconds late. */
const slow = (page: Page) => page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith('/rpc/v6_child_spellings')) await new Promise(done => setTimeout(done, 3000)); return inner(i, o); }; });
const place = async (page: Page, name: string | RegExp) => { const b = (await button(page, name).boundingBox())!; return [Math.round(b.y), Math.round(b.height)]; };
const HINDI_TEXT = 'आज सबने बहुत अच्छा काम किया', review = async (page: Page) => { await tab(page, 'Feedback'); await button(page, '⌨ Type').click(); await page.getByRole('textbox').last().fill(HINDI_TEXT); await button(page, 'Preview message').click(); };
test('Review: a late answer never moves Approve or Edit; the line then stands under them, and a tap where Edit was is Edit (P284 on #873)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await slow(page);
  await review(page); await expect(button(page, 'Edit')).toBeVisible(); const before = [await place(page, 'Approve and send'), await place(page, 'Edit')], edit = (await button(page, 'Edit').boundingBox())!;
  const line = page.getByText(/^We could not check these names/); await expect(line).toBeVisible({ timeout: 6000 }); expect([await place(page, 'Approve and send'), await place(page, 'Edit')]).toEqual(before); expect((await line.boundingBox())!.y).toBeGreaterThan(edit.y + edit.height);
  await page.mouse.click(edit.x + edit.width / 2, edit.y + edit.height / 2 - 6); await expect(page.getByTestId('v6-feedback')).toBeVisible(); for (const name of ['save_observation', 'queue_parent_feedback']) expect(await sent(page, name)).toEqual([]);
});
test('Review: in time, the line stands above the buttons before they are drawn, and coming back online moves nothing', async ({ page, context }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await review(page); await expect(button(page, 'Edit')).toBeVisible(); const before = await place(page, 'Edit'), line = page.getByText(/^We could not check these names/); expect((await line.boundingBox())!.y).toBeLessThan(before[0]);
  await context.setOffline(true); await page.waitForTimeout(200); await page.evaluate(() => { (window as any).__data['rpc v6_child_spellings'] = [{ scripts: ['devanagari'], said: [100, 101, 102, 103, 104, 105].map(n => ({ student: `00000000-0000-4000-8000-000000000${n}`, script: 'devanagari', written: 'अ' })) }]; }); await context.setOffline(false); await page.waitForTimeout(800); expect(await place(page, 'Edit')).toEqual(before);
});
test('Add students: the question comes under V6’s two buttons, so none of them moves', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await tab(page, 'Students'); await button(page, /^(\+ )?Add students$/).click(); await page.getByLabel('Student names', { exact: true }).fill('Tara'); const all = async () => [await place(page, 'Add these students'), await place(page, '📷 Import from a photo')], before = await all();
  await expect(ask(page, 'Tara')).toBeVisible(); expect(await all()).toEqual(before); await own(page); expect(await all()).toEqual(before);
});
test('a child’s screen: a late question comes last, so a tap for the safety card is never an answer', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await slow(page);
  await student(page, 'Kabir'); const before = await place(page, /^Safety card/); await expect(ask(page, 'Kabir')).toBeVisible({ timeout: 6000 }); expect(await place(page, /^Safety card/)).toEqual(before);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await signIn(page, SUBJECTS[0], { data: known(HINDI), size }); await student(page, 'Kabir'); await ask(page, 'Kabir').scrollIntoViewIfNeeded(); expect(await cutOff(page, 'student', width)).toEqual([]);
  await own(page); expect(await cutOff(page, 'student', width)).toEqual([]);
});
const K3 = (script: string, written: string | null) => ({ student: KID(3), script, written }), line = (page: Page) => page.getByRole('button', { name: /^In your language/ });
test('the question says why it is asked, that parents do not see it, and what Skip means (QA-DEF-13769)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await expect(page.getByText('So that other families never read this name by mistake. Parents do not see this. If you skip it, we cannot check the name.', { exact: true })).toBeVisible();
});
test('two languages: each saved spelling can be seen and corrected; one can be taken away (QA-DEF-13766, 13767)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(['devanagari', 'gujarati'], [K3('devanagari', 'कबीर'), K3('gujarati', 'કબીર')]) }); await student(page, 'Kabir'); await expect(line(page)).toHaveCount(2); await expect(page.getByText('કબીર', { exact: true })).toBeVisible();
  await line(page).nth(1).click(); await button(page, 'Take it away').click(); await expect(page.getByText('કબીર', { exact: true })).toHaveCount(0); expect(await answers(page)).toEqual([[KID(3), 'gujarati', null]]); await expect(page.getByText('कबीर', { exact: true })).toBeVisible();
});
test('an everyday word is saved only after a second look; each mistake has its own sentence (QA-DEF-13763, 13774)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await own(page); const field = page.getByLabel('Kabir in your language', { exact: true }); await expect(field).toBeFocused(); // QA-DEF-13776
  for (const [w, says] of [['क', 'Write the whole name, not one letter.'], ['कबीर2', 'Write only the name, without numbers or signs.'], ['Kabir', 'Write it in the letters you use for parents.'], ['क'.repeat(61), 'Write a shorter name, up to 60 letters.']]) { await write(page, 'Kabir', w); await expect(page.getByText(says, { exact: true })).toBeVisible(); }
  await write(page, 'Kabir', 'और'); await expect(page.getByText(/^“और” does not sound like Kabir\. Every message with this word will be stopped\./)).toBeVisible(); expect(await answers(page)).toEqual([]); await button(page, 'Save it').click(); await expect.poll(() => answers(page)).toEqual([[KID(3), 'devanagari', 'और']]);
});
const at = (page: Page) => page.evaluate(() => { const e = document.activeElement; return e === document.body || !e ? 'nowhere' : e.closest('[data-testid=v6-spelling]') ? 'at the question' : e.getAttribute('aria-label') ?? e.tagName; });
const add = async (page: Page, names: string) => { await tab(page, 'Students'); await button(page, /^(\+ )?Add students$/).click(); await page.getByLabel('Student names', { exact: true }).fill(names); await expect(ask(page, names.split('\n')[0])).toBeVisible(); };
test('Add students: a typed spelling that is not taken is said, never dropped in silence; the child is added all the same (QA-DEF-13775)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await add(page, 'Nandni'); await own(page); await page.getByLabel('Nandni in your language', { exact: true }).fill('चिड़िया'); await button(page, 'Add these students').click();
  await expect(page.getByText('Added. How you write Nandni was not saved. Open Nandni to write it there.', { exact: true })).toBeVisible(); expect(await answers(page)).toEqual([]);
});
test('the keyboard and a screen reader keep their place after an answer, on the child’s page and in Add students (QA-DEF-13776)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await student(page, 'Kabir'); await own(page); await page.getByLabel('Kabir in your language', { exact: true }).fill('कबीर'); await button(page, 'Save').focus(); await page.keyboard.press('Enter'); await expect(page.getByText('कबीर', { exact: true })).toBeVisible(); expect(await at(page)).toBe('at the question');
  await page.keyboard.press('Tab'); expect(await page.evaluate(() => (document.activeElement as HTMLElement).innerText)).toContain('कबीर');
});
test('in Add students an answer leaves the keyboard at the next question', async ({ page }) => { await signIn(page, SUBJECTS[0], { data: known(HINDI) }); await add(page, 'Kabir\nRohan'); await button(page, 'Skip').focus(); await page.keyboard.press('Enter'); await expect(page.getByText('How do you write Rohan in your language?', { exact: true })).toBeVisible(); expect(await at(page)).toBe('at the question'); });
test('typed and not saved: the sheet asks before it is lost, and in Add students it goes with the child (QA-DEF-13775)', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: known(HINDI, [K3('devanagari', 'कबीर')]) }); await student(page, 'Kabir'); await line(page).click(); await page.getByLabel('Kabir in your language', { exact: true }).fill('कबिर'); await page.keyboard.press('Escape'); await expect(page.getByLabel('Kabir in your language', { exact: true })).toHaveValue('कबिर'); expect(await answers(page)).toEqual([]);
  const p = await page.context().browser()!.newPage(); await signIn(p, SUBJECTS[0], { data: known(HINDI) }); await tab(p, 'Students'); await button(p, /^(\+ )?Add students$/).click(); await p.getByLabel('Student names', { exact: true }).fill('Nandni'); await expect(ask(p, 'Nandni')).toBeVisible(); await own(p);
  await p.getByLabel('Nandni in your language', { exact: true }).fill('नन्दनी'); await button(p, 'Add these students').click(); await expect.poll(async () => (await answers(p)).map(a => a[2])).toEqual(['नन्दनी']); await p.close();
});
test('Review does not say that no child is named where names could not be checked (QA-DEF-13769)', async ({ page }) => {
  const data = known(HINDI); (data.families as { status: string }[]).forEach(f => { f.status = 'connected'; }); await signIn(page, SUBJECTS[0], { data }); await review(page); await expect(button(page, 'Edit')).toBeVisible(); await expect(page.getByText(/^We could not check these names/)).toBeVisible(); await expect(page.getByText(/No child is named/)).toHaveCount(0); await expect(page.getByText('Group message. Parents must have consented to updates.', { exact: true })).toBeVisible();
});
