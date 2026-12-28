// V6-SCR-60, route `chist` (V6.6-CHG-37): Class history beside the locked prototype, four subjects, three tabs, and its states.
import { expect, test } from '@playwright/test';
import { fourWeeks } from '../../src/v6/classes/month';
import { loadPack } from '../../src/curriculum';
import { SIZES, SUBJECTS, asked, fits, goTo, keptIn, lessonOf, openMemory, ready, rewrite, same, v6With } from './memoryFixture';

const B1 = { batch: 'b1' };
for (const [subject, key] of SUBJECTS) for (const [tab, name] of [['o', 'Overview'], ['m', 'Moments'], ['a', 'Activities']] as const) test(`matches V6, ${subject}, ${name}`, async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'chist', key, `S.chtab='${tab}';`), { kept, data } = await keptIn(v6, subject); data.session_plans = [await lessonOf(v6, subject)];
  await openMemory(page, 'chist', B1, { subject, kept, data }); await ready(page); if (tab !== 'o') await page.getByRole('button', { name, exact: true }).click();
  if (tab === 'o') { const month = fourWeeks(await loadPack(subject), { ageBand: '6-8' })!; await rewrite(v6, month.weeks.map((w, i) => ['.c:has(.eb) .li .ic + .g > b', i, w.theme])); }
  await same(page, v6, 'chist', info);
});
test('nothing yet: as in V6, and Review a class opens the class review', async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'chist', 'drawing', 'S.hist=false;'); await openMemory(page, 'chist', B1, { kept: { rows: [], teaching: [] } }); await ready(page); await same(page, v6, 'chist', info);
  await page.getByRole('button', { name: 'Review a class', exact: true }).click(); await expect(page.getByRole('dialog')).toBeVisible();
});
test('a database without the new tables shows the empty page, never an error', async ({ page }) => {
  await openMemory(page, 'chist', B1, { kept: { rows: [], teaching: [], missing: true } }); await expect(page.getByText('No reviews yet')).toBeVisible();
});
test('one class: the words speak of one', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept: { ...kept, rows: kept.rows.slice(-1) }, data });
  await expect(page.getByText('Last 1 class', { exact: true })).toBeVisible(); await expect(page.getByText('In 1 class where you said', { exact: false })).toBeVisible();
});
test('a class that is not reviewed yet says so, and does not count as covered', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept: { ...kept, rows: kept.rows.slice(-1).map(r => ({ ...r, review: null })) }, data }); await ready(page);
  await expect(page.getByText(/^Not reviewed yet · \d notes$/)).toBeVisible(); await expect(page.getByText('where you said the aim', { exact: false })).toHaveCount(0);
});
test('needs attention: only after three classes of needs practice, and it opens the child', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'), hard = [{ pack: 'drawing', skill: 'Colour mixing', value: 'work' as const }];
  const rows = kept.rows.slice(-3).map(r => ({ ...r, notes: r.notes.slice(0, 1).map(n => ({ ...n, section: 'student' as const, student: 'k4', student_name: 'Diya', activity_key: null, activity_name: null, worked: null, skills: hard })) }));
  await openMemory(page, 'chist', B1, { kept: { ...kept, rows }, data }); await expect(page.getByText('Needs attention')).toBeVisible(); await expect(page.getByText('Needed practice in 3 classes')).toBeVisible();
  await page.getByRole('button', { name: /^Diya, colour mixing/ }).click(); await expect(page.getByTestId('v6-student')).toBeVisible();
});
test('another class: its own history, asked by its id; a class date opens the saved review', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept, data }); await ready(page);
  await page.getByRole('button', { name: 'Advanced', exact: true }).click(); await expect(page.getByText('No reviews yet')).toBeVisible(); expect((await asked(page, 'class_memory')).at(-1).p_batch).toBe('b3');
  await page.getByRole('button', { name: 'Beginners', exact: true }).click(); await page.getByRole('button', { name: /^Wed, 16 Dec/ }).click(); await expect(page.getByTestId('v6-crec')).toBeVisible();
});
test('Back returns to the tab and the class the coach was looking at', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', { batch: 'b2' }, { kept, data }); await ready(page);
  await page.getByRole('button', { name: 'Beginners', exact: true }).click(); await page.getByRole('button', { name: 'Moments', exact: true }).click(); await page.getByRole('button', { name: /Good energy/ }).click(); await expect(page.getByTestId('v6-crec')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await expect(page.getByRole('button', { name: 'Moments', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('button', { name: 'Beginners', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
test('two classes with one name are told apart by day and time', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); data.batches[2].name = 'Intermediate'; await openMemory(page, 'chist', B1, { kept, data }); await ready(page);
  await expect(page.getByRole('button', { name: 'Intermediate · Mon, 17:00', exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Intermediate · Mon, 18:00', exact: true })).toBeVisible();
});
test('could not be read: the error card, and Try again reads it', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept: { ...kept, fails: true }, data }); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(() => { (window as any).__memory.fails = false; }); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByText('Last 4 classes', { exact: true })).toBeVisible();
});
test('no score, percentage or rank stands anywhere on it', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept, data }); await ready(page);
  for (const name of ['Overview', 'Moments', 'Activities']) { await page.getByRole('button', { name, exact: true }).click(); expect(await page.getByTestId('v6-chist').innerText()).not.toMatch(/%|\bscore|\brank|master|\d+ of \d+/i); }
});
for (const [size, width] of SIZES) test(`no word is cut or covered, ${width}`, async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'gym'), 'gymnastics'); await page.setViewportSize({ width, height: 812 }); await openMemory(page, 'chist', B1, { subject: 'gymnastics', size, kept, data }); await ready(page);
  for (const name of ['Overview', 'Moments', 'Activities']) { await page.getByRole('button', { name, exact: true }).click(); await fits(page, 'chist', width); }
});
test('an owner reads a staff coach’s answers: never "you said"', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept: { ...kept, rows: kept.rows.map(r => ({ ...r, mine: false, coach_id: 'c2', coach_name: 'Meera Iyer', reflections: [] })) }, data }); await ready(page);
  await expect(page.getByText('In 4 classes where the coach said the aim was reached or partly reached')).toBeVisible(); await expect(page.getByText(/you said/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'Moments', exact: true }).click(); await expect(page.getByText('The coach said', { exact: true }).first()).toBeVisible();
});
test('needs attention judges a child from all their classes, and lists only children of this one', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'), line = (r: (typeof kept.rows)[number], id: string, student: string, value: 'up' | 'work') => ({ ...r.notes[0], id, section: 'student' as const, student, student_name: student === 'k4' ? 'Diya' : 'Zoya', activity_key: null, activity_name: null, worked: null, skills: [{ pack: 'drawing', skill: 'Colour mixing', value }] });
  const rows = kept.rows.slice(-3).map((r, i) => ({ ...r, notes: [line(r, `d${i}`, 'k4', 'work'), line(r, `z${i}`, 'gone', 'work')] })), other = [18, 19].map(n => ({ ...rows[2], session_id: `o${n}`, batch_id: 'b3', starts_at: `2026-12-${n}T10:30:00.000Z`, notes: [line(rows[2], `o${n}`, 'k4', 'up')] }));
  await openMemory(page, 'chist', B1, { kept: { ...kept, rows }, data }); await expect(page.getByText('Diya, colour mixing')).toBeVisible(); await expect(page.getByText('Zoya, colour mixing')).toHaveCount(0); await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.evaluate(more => { (window as any).__memory.rows.push(...more); }, other); await goTo(page, 'chist', B1); await ready(page); await expect(page.getByText('Curriculum covered')).toBeVisible(); await expect(page.getByText('Needs attention')).toHaveCount(0);
});
test('a line about a child’s safety is marked among the moments', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); await openMemory(page, 'chist', B1, { kept: { ...kept, rows: kept.rows.slice(-1).map(r => ({ ...r, notes: [{ ...r.notes[0], body: 'Aarav was hit and cried', safety: 'harm' as const }] })) }, data }); await ready(page);
  await page.getByRole('button', { name: 'Moments', exact: true }).click(); await expect(page.getByText('About a child’s safety. Never sent to parents.')).toBeVisible();
});
test('a class taught before the course was confirmed does not count as covered', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); data.batch_teaching_paths = data.batch_teaching_paths.map(p => ({ ...p, created_at: '2026-12-20T03:30:00.000Z' })); await openMemory(page, 'chist', B1, { kept, data }); await ready(page);
  await expect(page.getByText('Curriculum covered')).toBeVisible(); await expect(page.getByText('Not yet', { exact: true })).toHaveCount(4);
});
test('a course that nobody confirmed: no week is called "Not yet", the card is not there (P358)', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'chist', 'drawing'), 'drawing'); data.batch_teaching_paths = []; await openMemory(page, 'chist', B1, { kept, data }); await ready(page);
  await expect(page.getByText('All classes', { exact: true })).toBeVisible(); await expect(page.getByText('Curriculum covered')).toHaveCount(0); await expect(page.getByText('Not yet', { exact: true })).toHaveCount(0);
});
