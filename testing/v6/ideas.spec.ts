// V6-SCR-19, route `ideas`: compared with the locked prototype in all four subjects; a tap saves an idea to the coach's account.
import { expect, test, type Page } from '@playwright/test';
import { DRAFT_NOTICE_EN, getPack } from '../../src/curriculum';
import { SIZES, SUBJECTS, draftNotice, fits, lesson, open, press, rewrite, same, sent, v6At, week } from './classesFixture';

const toIdeas = async (page: Page) => { await press(page, 'Explore Class Activities', 'ideas'); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  await open(page, { subject }); await toIdeas(page); const v6 = await v6At(browser, 'ideas', key), { idea, more } = await lesson(subject); expect(more).toHaveLength(3);
  await rewrite(v6, [['.art h3', 0, idea.title], ['.art .m', 0, idea.objective], ...more.flatMap((a, i): [string, number, string][] => [['.scr>button.c:not(.art) h3', i, a.title], ['.scr>button.c:not(.art) .m', i, a.objective]])]);
  await draftNotice(v6, subject, '.scr>button.c'); await same(page, v6, 'ideas', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { size }); await toIdeas(page); await fits(page, 'ideas', width); });
test('a tap saves the idea, a real one of the course with its steps; a failed save never says saved', async ({ page }) => {
  const { more } = await lesson('drawing'); await open(page); await toIdeas(page); await page.getByText(more[1].title, { exact: true }).click(); await expect(page.getByText('Saved to your ideas', { exact: true })).toBeVisible(); expect(await sent(page, 'coach_saved_item_mark')).toEqual([{ item: more[1].id, new_state: 'saved', on_date: '2026-12-21' }]);
  await page.evaluate(() => { (window as any).__refuse = { coach_saved_item_mark: 'P0001' }; }); await page.getByText(more[2].title, { exact: true }).click(); await expect(page.getByText(/That did not save/)).toBeVisible();
  await page.getByRole('button', { name: /^Your saved ideas/ }).click(); const list = page.getByTestId('v6-saved-ideas'); for (const words of [more[1].title, ...more[1].steps]) await expect(list.getByText(words, { exact: true })).toBeVisible(); await expect(list.getByText(more[2].title, { exact: true })).toHaveCount(0);
});
test('V6-R-38: a saved idea stays with the coach and does not take every day, one put aside is never offered, and Try shows the same one (QA-DEF-14999)', async ({ page }) => {
  const { idea } = await lesson('drawing'), row = (item_id: string, state: string, date: string) => ({ item_id, state, state_on: date, saved_on: state === 'saved' ? date : null });
  await open(page, { data: { ...week(), coach_saved_items: [row('dr-a-circle', 'saved', '2026-11-20'), row(idea.id, 'not_relevant', '2026-11-20')] } });
  await toIdeas(page); await expect(page.getByRole('button', { name: /^Your saved ideas/ })).toBeVisible(); await expect(page.getByText(idea.title, { exact: true })).toHaveCount(0);
  const card = page.getByTestId('v6-ideas').getByRole('button').filter({ hasText: 'Try this today' }), words = await card.innerText(), day = getPack('drawing').activities.find(a => words.includes(a.title))!; expect(day.id).not.toBe(idea.id);
  await card.click(); await expect(page.getByTestId('v6-try').getByText(day.title, { exact: true })).toBeVisible();
});
test('a subject nobody has read yet: general lessons, and one line says why', async ({ page }) => {
  await open(page, { subject: 'swimming', data: week() }); await press(page, 'Explore Class Activities'); await expect(page.getByTestId('v6-ideas').getByText('Your swimming course is still being checked. Until then you see general lessons.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-ideas').getByText((await lesson('general', week())).idea.title, { exact: true })).toBeVisible();
  const other = await page.context().browser()!.newPage(); await open(other); await press(other, 'Explore Class Activities'); await expect(other.getByTestId('v6-ideas')).toBeVisible(); await expect(other.getByText(/is still being checked/)).toHaveCount(0); await other.close();
});
test('saved ideas to grow are there for every course the coach teaches, the main one too when no class has its name', async ({ page }) => {
  const row = (item_id: string) => ({ item_id, state: 'saved', state_on: '2026-12-20', saved_on: '2026-12-20' }), data = week();
  await open(page, { data: { ...data, batches: (data.batches as { id: string }[]).map((b, i) => ({ ...b, name: ['Chess', 'Yoga', 'Chess two'][i] })), coach_saved_items: ['dr-grow-1', 'ch-grow-3', 'yo-g-1', 'mu-grow-1'].map(row) } });
  await toIdeas(page); await page.getByRole('button', { name: /^Your saved ideas/ }).click(); const list = page.getByTestId('v6-saved-ideas');
  for (const title of ['Comic club', 'Park board', 'Family calm evening']) await expect(list.getByText(title, { exact: true })).toBeVisible(); await expect(list).not.toContainText('Home concert');
  await list.getByRole('button', { name: /Comic club/ }).click(); await expect(page.getByTestId('v6-opps')).toBeVisible();
});
test('a saved gymnastics idea keeps its draft notice, ages and kit when the next class is drawing; a drawing idea alone has none (review P297)', async ({ page, browser }) => {
  const save = (item_id: string) => ({ item_id, state: 'saved', state_on: '2026-12-20', saved_on: '2026-12-20' }), data = week(); data.batches[1].name = 'Gymnastics'; data.coach_saved_items = [save('gy-a-balance'), save('dr-a-circle')];
  const see = async (p: Page) => { await toIdeas(p); await p.getByRole('button', { name: /^Your saved ideas/ }).click(); return p.getByTestId('v6-saved-ideas'); };
  await open(page, { data }); const list = await see(page); await expect(list.getByText(DRAFT_NOTICE_EN, { exact: true })).toBeVisible(); await expect(list.getByText(/^Made for ages .+ · .+/)).toHaveCount(1);
  const other = await browser.newPage(); await open(other, { data: { ...data, coach_saved_items: [save('dr-a-circle')] } }); const plain = await see(other); await expect(plain.getByText('One circle, five creations')).toBeVisible(); await expect(plain.getByText(DRAFT_NOTICE_EN, { exact: true })).toHaveCount(0); await expect(plain.getByText(/^Made for ages/)).toHaveCount(0); await other.close();
});
test('no list for everybody: a chess coach gets chess ideas, and none of the three every coach once had (QA-DEF-13443)', async ({ page }) => {
  await open(page, { subject: 'chess', data: week() }); await toIdeas(page); const { more } = await lesson('chess', week()), ideas = page.getByTestId('v6-ideas'); expect(more).toHaveLength(3);
  for (const a of more) await expect(ideas.getByText(a.title, { exact: true })).toBeVisible(); for (const old of ['Warm-up in 3 minutes', 'A calm closing ritual', 'Rainy-day backup']) await expect(ideas.getByText(old, { exact: true })).toHaveCount(0); await fits(page, 'ideas', 390);
});
test('one of those three that was saved before still opens', async ({ page }) => {
  await open(page, { data: { ...week(), coach_saved_items: [{ item_id: 'v6-closing-ritual', state: 'saved', state_on: '2026-12-20', saved_on: '2026-12-20' }] } }); await toIdeas(page); await page.getByRole('button', { name: /^Your saved ideas/ }).click();
  await expect(page.getByTestId('v6-saved-ideas').getByText('A calm closing ritual', { exact: true })).toBeVisible();
});
test('nothing in the course for the ages of the class: the page says so, as Try this today does (QA-DEF-13572)', async ({ page }) => {
  const data = week(); data.batches.forEach(b => { b.name = 'Ages 3-5'; }); data.students.forEach(s => { s.age_years = 4; }); await open(page, { subject: 'cricket', data }); await toIdeas(page);
  const ideas = page.getByTestId('v6-ideas'); await expect(ideas.getByText('Nothing to try yet', { exact: true })).toBeVisible(); await expect(ideas.getByText('This course has no ideas for these ages yet. You can write your own plan for this class.', { exact: true })).toBeVisible(); await expect(ideas.getByText(DRAFT_NOTICE_EN, { exact: true })).toHaveCount(0); await fits(page, 'ideas', 390);
});
test('a saved idea leaves the page at once and another comes last; the idea of the day stays (QA-DEF-13574, review P297)', async ({ page }) => {
  const { idea, more } = await lesson('chess', week()); await open(page, { subject: 'chess', data: week() }); await toIdeas(page); const ideas = page.getByTestId('v6-ideas'); await ideas.getByText(more[0].title, { exact: true }).click();
  await expect(ideas.getByText(more[0].title, { exact: true })).toHaveCount(0); for (const a of [idea, more[1], more[2]]) await expect(ideas.getByText(a.title, { exact: true })).toBeVisible(); await expect(ideas.getByRole('button')).toHaveCount(11); // Back, four ideas, Your saved ideas, the four tabs and Record
  await press(page, 'Back', 'today'); await press(page, 'Try this today', 'try'); await expect(page.getByTestId('v6-try').getByText(idea.title, { exact: true })).toBeVisible();
});
