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
  await expect(page.getByText('Not checked in your language: Kabir, Diya and Rohan', { exact: true })).toBeVisible(); await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
});
test('Review: said also to a coach who has sent nothing yet; not where the server has no such question', async ({ page }) => {
  for (const [data, lines] of [[known([]), 1], [people(SUBJECTS[0]), 0]] as const) { const p = await page.context().browser()!.newPage(); await signIn(p, SUBJECTS[0], { data }); await tab(p, 'Feedback'); await button(p, '⌨ Type').click(); await p.getByRole('textbox').last().fill('आज सबने बहुत अच्छा काम किया'); await button(p, 'Preview message').click(); await expect(button(p, 'Approve and send')).toBeVisible(); await p.waitForTimeout(300); await expect(p.getByText('Not checked in your language: Aarav, Mira S, Mira K and 3 more', { exact: true })).toHaveCount(lines); await p.close(); }
});
test('Review: nothing is said about a message in English', async ({ page }) => {
  const data = known(HINDI); await signIn(page, SUBJECTS[0], { data }); await tab(page, 'Feedback'); await button(page, 'Steady').click(); await button(page, 'Preview message').click(); await expect(button(page, 'Approve and send')).toBeVisible(); await page.waitForTimeout(300); await expect(page.getByText(/Not checked/)).toHaveCount(0);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await signIn(page, SUBJECTS[0], { data: known(HINDI), size }); await student(page, 'Kabir'); await ask(page, 'Kabir').scrollIntoViewIfNeeded(); expect(await cutOff(page, 'student', width)).toEqual([]);
  await own(page); expect(await cutOff(page, 'student', width)).toEqual([]);
});
