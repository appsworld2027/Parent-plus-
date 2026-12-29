// V6-SCR-26 Add students compared with the locked prototype, and its rules. V6-ACT-37, V6-R-25.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, uuid, v6On, type Setup, type Who } from './studentsBackend';

const NONE = (who: Who) => people(who, { students: [], enrolments: [] });
const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, { data: NONE(who), ...setup }); await tab(page, 'Students'); await button(page, /^(\+ )?Add students$/).click(); await expect(page.getByTestId('v6-addstudents')).toBeVisible(); };
const names = (page: Page) => page.getByLabel('Student names', { exact: true });
const PNG = { name: 'list.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]) };

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); await names(page).fill(who.kids.join('\n'));
  const v6 = await v6On(browser, who, 'addstudents'); await v6.evaluate(() => { const b = [...document.querySelectorAll('#p1 button')].find(x => x.textContent!.includes('Import from a photo'))!; b.textContent = '📷 Import from a photo'; });
  expect(await same(page, v6, 'addstudents', n => info.outputPath(n), [/^Google reads the photo for the names/])).toEqual([]); // said by the app, not drawn by V6 (QA-DEF-15049)
});
test('two children with one name are both kept, and the coach is told (V6-R-25)', async ({ page }) => {
  await open(page); await names(page).fill('Aarav\n\n2. Mira\nMira'); await button(page, 'Add these students').click();
  await expect(page.getByTestId('v6-students')).toBeVisible(); await expect(page.getByText('Two children named Mira. Both kept', { exact: true })).toBeVisible(); await expect(page.getByText('3 children', { exact: true })).toBeVisible();
  const saved = await sent(page, 'save_student_profile'); expect(saved.map(([, b]) => b.student_name)).toEqual(['Aarav', 'Mira', 'Mira']); expect(new Set(saved.map(([, b]) => b.target_student)).size).toBe(3);
  expect(saved.every(([, b]) => b.batch_ids.join() === BATCH)).toBe(true); // the only class there is
});
test('a name already on the list is kept too, with the same warning', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: people(SUBJECTS[0]) }); await names(page).fill('aarav'); await button(page, 'Add these students').click();
  await expect(page.getByText('Two children named aarav. Both kept', { exact: true })).toBeVisible(); await expect(page.getByText('7 children', { exact: true })).toBeVisible();
});
test('with several classes nobody is put in one by guessing', async ({ page }) => {
  const data = NONE(SUBJECTS[0]); (data.batches as unknown[]).push({ id: uuid(32), name: 'Advanced', room: '', monthly_fee_paise: 0, archived_at: null });
  await open(page, SUBJECTS[0], { data }); await names(page).fill('Aarav'); await button(page, 'Add these students').click();
  await expect(page.getByText('Not in a class yet', { exact: true })).toBeVisible(); await expect(page.getByText('1 student added', { exact: true })).toBeVisible();
});
test('names the server refuses stay in the box, and a second try does not add a child twice', async ({ page }) => {
  await open(page); await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); w.__ids = []; w.__no = true; window.fetch = async (i: any, o?: any) => { if (w.__no && String(i?.url ?? i).endsWith('/rpc/save_student_profile')) { w.__ids.push(JSON.parse(o.body).target_student); return new Response(JSON.stringify({ code: '22023', message: 'refused' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); } return inner(i, o); }; });
  await names(page).fill('Aarav\nMira'); await button(page, 'Add these students').click();
  await expect(page.getByText('2 names could not be saved. They are still here. Try again.', { exact: true })).toBeVisible(); await expect(names(page)).toHaveValue('Aarav\nMira');
  await page.evaluate(() => { (window as any).__no = false; }); await button(page, 'Add these students').click(); await expect(page.getByText('2 children', { exact: true })).toBeVisible();
  expect((await sent(page, 'save_student_profile')).map(x => x[1].target_student)).toEqual(await page.evaluate(() => (window as any).__ids));
});
test('a server without an answer: the names are kept and saved by themselves, once (QA-DEF-13304)', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__broken = ['save_student_profile']; }); await names(page).fill('Aarav\nMira'); await button(page, 'Add these students').click(); await expect(page.getByText('Not saved yet. Keep this page open: it’s tried again by itself', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__broken = []; }); await expect(page.getByText('2 children', { exact: true })).toBeVisible({ timeout: 9000 }); expect((await sent(page, 'save_student_profile')).map(([, b]) => b.student_name)).toEqual(['Aarav', 'Mira']);
});
test('nothing written is not saved; leaving with names asks first', async ({ page }) => {
  await open(page); await button(page, 'Add these students').click(); await expect(page.getByText('Write at least one name', { exact: true })).toBeVisible(); expect(await sent(page, 'save_student_profile')).toEqual([]);
  await names(page).fill('Aarav'); await button(page, 'Back').click(); await expect(page.getByTestId('v6-sheet')).toBeVisible();
});
const NOTE = 'Google reads the photo for the names. We do not keep the photo.';
test('what becomes of the photo is said under the button before it is tapped, and nothing leaves the phone before a photo is chosen (QA-DEF-15049, V6-R-79)', async ({ page }) => {
  const scans: string[] = []; await page.exposeFunction('__scan', (u: string) => { scans.push(u); });
  await open(page, SUBJECTS[0], { voice: { students: [], warnings: [], rawLines: ['Aarav'] } }); await page.evaluate(() => { const w = window as any, inner = w.fetch.bind(w); w.fetch = (i: any, o: any) => { const u = String(i?.url ?? i); if (u.includes('scan-roster')) w.__scan(u); return inner(i, o); }; });
  const add = button(page, '📷 Import from a photo'), note = page.getByText(NOTE, { exact: true }); await expect(note).toBeVisible(); const b = (await add.boundingBox())!, n = (await note.boundingBox())!; expect(n.y).toBeGreaterThanOrEqual(b.y + b.height); expect(n.y - b.y - b.height).toBeLessThan(16);
  const pick = page.waitForEvent('filechooser'); await add.click(); const chooser = await pick; await page.waitForTimeout(500); expect(scans).toEqual([]); await expect(note).toBeVisible();
  await chooser.setFiles(PNG); await expect(names(page)).toHaveValue('Aarav'); expect(scans.length).toBe(1);
});
test('a photo fills the box for the coach to check; nothing is saved by itself', async ({ page }) => {
  await open(page, SUBJECTS[0], { voice: { students: [], warnings: [], rawLines: ['1. Aarav', '2. Mira'] } });
  const pick = page.waitForEvent('filechooser'); await button(page, '📷 Import from a photo').click(); await (await pick).setFiles(PNG);
  await expect(names(page)).toHaveValue('Aarav\nMira'); expect(await sent(page, 'save_student_profile')).toEqual([]);
});
test('a photographed list with ages: every child is in the box, and a line that was not read is said (QA-DEF-15000)', async ({ page }) => {
  const read = async (voice: unknown) => { await open(page, SUBJECTS[0], { voice } as never); const pick = page.waitForEvent('filechooser'); await button(page, '📷 Import from a photo').click(); await (await pick).setFiles(PNG); };
  await read({ students: [], warnings: [], rawLines: ['1. Meera Test 7', '2. Kabir Rao 8', '3. Anantha Lakshmi Iyer'] }); await expect(names(page)).toHaveValue('Meera Test\nKabir Rao\nAnantha Lakshmi Iyer'); await expect(page.getByText('Check the names, then add them', { exact: true })).toBeVisible();
});
for (const [lines, said] of [[['Mira', 'Kabir 98765 43210'], 'Check the names. One line of the photo was left out: compare them with your list.'], [['Mira', 'Kabir 98765 43210', 'Om: 7'], 'Check the names. 2 lines of the photo were left out: compare them with your list.']] as const) test(`${lines.length - 1} not read from a photo: said, not dropped in silence (QA-DEF-15000)`, async ({ page }) => {
  await open(page, SUBJECTS[0], { voice: { students: [], warnings: [], rawLines: [...lines] } }); const pick = page.waitForEvent('filechooser'); await button(page, '📷 Import from a photo').click(); await (await pick).setFiles(PNG);
  await expect(page.getByText(said, { exact: true })).toBeVisible(); await expect(names(page)).toHaveValue('Mira');
});
test('a table longer than the reader takes: only the first fifty came, and the coach is told (QA-DEF-15000)', async ({ page }) => {
  const students = Array.from({ length: 50 }, (_, i) => ({ name: `Child ${String.fromCharCode(97 + i % 26)}${String.fromCharCode(97 + Math.floor(i / 26))}`, age: '', guardian: '', email: '', phone: '', proficiency: 'unassessed', warnings: [] }));
  await open(page, SUBJECTS[0], { voice: { students, warnings: ['Only the first 50 rows are shown. Scan the remaining section separately.'], rawLines: [] } }); const pick = page.waitForEvent('filechooser'); await button(page, '📷 Import from a photo').click(); await (await pick).setFiles(PNG);
  await expect(page.getByText('Check the names. Only the first 50 were read: take a photo of the rest too.', { exact: true })).toBeVisible();
});
test('a photo service that is away says so, and typing still works', async ({ page }) => {
  await open(page); const pick = page.waitForEvent('filechooser'); await button(page, '📷 Import from a photo').click(); await (await pick).setFiles(PNG);
  await expect(page.getByText('Photo reading isn’t available right now. Type the names instead.', { exact: true })).toBeVisible();
});
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size }); expect(await cutOff(page, 'addstudents', width)).toEqual([]);
});
