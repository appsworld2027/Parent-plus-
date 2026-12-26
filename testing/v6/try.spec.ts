// V6-SCR-18, route `try`: compared with the locked prototype in all four subjects, with the day's real activity; it joins the next class's plan once.
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SUBJECTS, draftNotice, fits, lesson, open, press, same, sent, v6At, week } from './classesFixture';

const toTry = async (page: Page) => { await press(page, 'Try this today', 'try'); };
for (const [subject, key] of SUBJECTS) test(`matches V6, ${subject}`, async ({ page, browser }, info) => {
  // The one activity of the course that V6's picture shows, with every other one put aside for good: a saved idea does not lead every day (QA-DEF-14999).
  const { whole } = await lesson(subject), idea = whole.activities.find(a => a.tags?.pictureId === `activity/${subject}`)!; const data = week(subject); if (subject === 'gymnastics') { const mon = data.class_sessions[0], back = (iso: string) => new Date(Date.parse(iso) - 7 * 864e5).toISOString(), line = whole.sessionTemplates.find(t => t.id === 'gy-tiptoe-paths')!; data.class_sessions.unshift({ ...mon, id: 'mon0', starts_at: back(mon.starts_at), ends_at: back(mon.ends_at) }); // the beam comes after a line on the floor (QA-DEF-14018)
    data.session_plans = [{ id: 'p0', session_id: 'mon0', status: 'approved', version: 1, source_plan_id: null, created_at: back(mon.starts_at), updated_at: back(mon.starts_at), plan: { pack: 'gymnastics', curriculumVersion: 1, templateId: line.id, title: line.title, objective: line.objective, minutes: 60, stages: line.stages.map(s => ({ ...s, minutes: 15 })), materials: [], observe: [] } }]; }
  await open(page, { subject, data: { ...data, class_kit: idea.equipment.filter(e => e !== 'open floor space').map(item => ({ batch_id: 'b1', item, have: true })), coach_saved_items: whole.activities.filter(a => a.id !== idea.id).map(a => ({ item_id: a.id, state: 'not_relevant', state_on: '2026-11-20', saved_on: null, times_aside: 2 })) } });
  await toTry(page); await expect(page.getByTestId('v6-try').locator('img')).toHaveCount(1); const v6 = await v6At(browser, 'try', key);
  await v6.evaluate(idea => {
    const q = (s: string) => [...document.querySelectorAll<HTMLElement>(`#p1 ${s}`)], card = q('.scr>.c')[1], row = q('.li')[0].outerHTML, sub = idea.objective, ready = idea.preparation.filter(x => !/^(None|No materials)\.$/.test(x)).join(' '), steps = [ready && `Get ready: ${ready}`, ...idea.steps].filter(Boolean); // what it is under the title; what to get ready opens the steps (QA-DEF-14002)
    q('.pt small')[0].textContent = `${idea.minutes} minutes`; q('.art h3')[0].textContent = idea.title; q('.art .m')[0].textContent = sub;
    q('.li').forEach(e => e.remove()); card.insertAdjacentHTML('beforeend', steps.map(() => row).join('')); q('.li').forEach((e, i) => { e.querySelector('.ic')!.textContent = String(i + 1); e.querySelector('.g')!.textContent = steps[i]; });
    q('.scr>.c')[2].querySelector('p')!.textContent = idea.objective;
  }, idea);
  // What the app says further down (make it easier, make it harder) is not in V6: as empty space of its height, so that both decide on the same length how close the cards are.
  const [low, end] = await page.getByTestId('v6-body').last().evaluate(b => { const notForMe = [...b.querySelectorAll('[role=button]')].find(e => e.textContent === 'Not for me')!; return [notForMe.getBoundingClientRect().bottom, b.firstElementChild!.getBoundingClientRect().bottom]; });
  if (subject === 'drawing' || subject === 'phonetics' /* V6's own words fill the screen of the other two */) await v6.evaluate(h => { const space = document.createElement('div'); space.style.height = `${h}px`; document.querySelector('#p1 .scr')!.append(space); }, Math.max(0, end - low - 20));
  await draftNotice(v6, subject, '.scr>.c'); await same(page, v6, 'try', info);
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, { subject: 'gymnastics', size }); await toTry(page); await fits(page, 'try', width); });
test('Add to my next class puts it into that plan once and names the day', async ({ page }) => {
  await open(page); await toTry(page); const { idea } = await lesson('drawing'); await press(page, 'Add to my next class'); await expect(page.getByText('Added to Monday’s plan')).toBeVisible(); await press(page, 'Add to my next class'); await expect(page.getByText('Added to Monday’s plan')).toBeVisible();
  const saves = await sent(page, 'save_session_plan'); expect(saves.length).toBe(1); expect(saves[0].session).toBe('mon1'); expect(JSON.stringify(saves[0].plan.stages)).toContain(`Try this: ${idea.title}`);
  expect(saves[0].plan.stages.reduce((n: number, s: any) => n + s.minutes, 0)).toBe(60);
});
test('words saved on another phone in the very moment the idea is added are kept, with the idea', async ({ page }) => {
  await open(page); await toTry(page);
  // The other phone saves between this phone's read and its write.
  await page.evaluate(() => { const w = window as any, inner = window.fetch.bind(window); let done = false; window.fetch = async (i: any, o?: any) => { if (!done && String(i?.url ?? i).includes('/session_plans') && o?.method === 'POST') { done = true; w.__data.session_plans = [{ id: 'p', session_id: 'mon1', status: 'approved', version: 1, plan: { pack: 'drawing', stages: [], own: 'Other phone' }, source_plan_id: null }]; } return inner(i, o); }; });
  await press(page, 'Add to my next class'); await expect.poll(() => page.evaluate(() => (window as any).__data.session_plans.map((p: any) => [p.version, p.plan.own, JSON.stringify(p.plan.stages).includes('Try this: ')]))).toEqual([[2, 'Other phone', true]]);
});
test('a subject V6 does not draw gets its own idea, and no other subject’s lesson or picture (V6-R-07, course library section 9)', async ({ page, browser }) => {
  await open(page, { subject: 'chess', data: week() }); await toTry(page); await expect(page.getByText((await lesson('chess', week())).idea.title, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-try').locator('img')).toHaveCount(0); await fits(page, 'try', 390);
  const other = await browser.newPage(); await open(other, { subject: 'cricket', data: week() }); await toTry(other); await expect(other.getByText((await lesson('cricket', week())).idea.title, { exact: true })).toBeVisible(); await fits(other, 'try', 390); await expect(other.getByTestId('v6-try').locator('img')).toHaveCount(0); await other.close();
});
test('with no class to come it says what to do; a failed save says so', async ({ page }) => {
  await open(page, { data: { ...week(), class_sessions: [] } }); await toTry(page); await expect(page.getByTestId('v6-try').getByText('How to run it', { exact: true })).toBeVisible(); await expect(page.getByText('New for your next class')).toHaveCount(0); /* there is none (QA-DEF-13855) */ await press(page, 'Add to my next class'); await expect(page.getByText('Add a class first, then add this to it')).toBeVisible(); expect(await sent(page, 'save_session_plan')).toEqual([]);
});
test('"Not for me" puts the idea aside and shows another at once; put aside twice it is not offered again; a failure says so (V6-R-38)', async ({ page, browser }) => {
  const { idea } = await lesson('drawing'); await open(page); await toTry(page); const now = page.getByTestId('v6-try'); await expect(now.getByText(idea.title, { exact: true })).toBeVisible(); await press(page, 'Not for me');
  await expect(page.getByText('Put aside. Here is another one')).toBeVisible(); await expect(now.getByText(idea.title, { exact: true })).toHaveCount(0); await expect(now.getByText('How to run it', { exact: true })).toBeVisible(); expect((await sent(page, 'coach_saved_item_mark')).map(a => [a.item, a.new_state])).toEqual([[idea.id, 'not_relevant']]);
  const other = await browser.newPage(); await open(other, { refuse: { coach_saved_item_mark: '57014' } }); await toTry(other); await press(other, 'Not for me'); await expect(other.getByText('That did not save. Please try again')).toBeVisible(); await expect(other.getByTestId('v6-try').getByText(idea.title, { exact: true })).toBeVisible(); await other.close();
});
test('the picture stands beside the activity it shows and beside no other (V6-R-07, QA-DEF-13355)', async ({ browser }) => {
  for (const [subject] of SUBJECTS) { const { idea } = await lesson(subject); expect(idea.tags?.pictureId, subject).toBeUndefined(); const page = await browser.newPage(); await open(page, { subject }); await toTry(page); const now = page.getByTestId('v6-try'); await expect(now.getByText(idea.title, { exact: true })).toBeVisible(); await expect(now.locator('img')).toHaveCount(0); await page.close(); }
});
test('every idea says how to make it easier and harder, from the course (QA-DEF-13419)', async ({ page }) => {
  const { idea } = await lesson('drawing'); await open(page); await toTry(page); const ways = page.getByTestId('v6-ways'); expect((await ways.boundingBox())!.y, 'below everything V6 draws').toBeGreaterThan((await page.getByRole('button', { name: 'Add to my next class', exact: true }).boundingBox())!.y); for (const words of ['Make it easier', idea.easier, 'Make it harder', idea.harder]) await expect(ways.getByText(words, { exact: true })).toBeVisible();
});
test('when nothing else is left the words do not promise another idea (QA-DEF-13586)', async ({ page }) => {
  const { idea, whole } = await lesson('drawing'), data = { ...week(), coach_saved_items: whole.activities.filter(a => a.id !== idea.id).map(a => ({ item_id: a.id, state: 'not_relevant', state_on: '2026-12-20', saved_on: null, times_aside: 2 })) };
  await open(page, { data }); await toTry(page); await press(page, 'Not for me'); await expect(page.getByText('Put aside. There is no other idea today', { exact: true })).toBeVisible(); await expect(page.getByText('Put aside. Here is another one')).toHaveCount(0);
});
test('every idea put aside once already: the words always say what stands there now (QA-DEF-13586)', async ({ page }) => {
  const { whole } = await lesson('drawing'), now = async () => { const text = await page.getByTestId('v6-try').innerText(); return whole.activities.filter(a => text.includes(a.title)).map(a => a.title).join(); };
  await open(page, { data: { ...week(), coach_saved_items: whole.activities.map(a => ({ item_id: a.id, state: 'not_relevant', state_on: '2026-12-21', saved_on: null, times_aside: 1 })) } }); await toTry(page);
  for (let i = 0; i < 4; i++) {
    const was = await now(); expect(was).not.toBe(''); await press(page, 'Not for me'); const said = page.getByText(/^Put aside\. /); await expect(said).toBeVisible(); const words = await said.innerText(); await expect(said).toHaveCount(0, { timeout: 5000 });
    expect(await now() !== was, `${was}: ${words}`).toBe(words.endsWith('Here is another one'));
  }
});
const NO_IDEAS = 'Written for younger children. Change it to suit your class.';
for (const [years, said] of [[10, 1], [6, 0]] as const) test(`QA-DEF-14460: phonetics for children of ${years}: ideas of another age ${said ? 'are named as such' : 'are not spoken of'}, on Try this today and on Ideas`, async ({ page }) => {
  const data = week('phonetics'); data.students.forEach(s => { s.age_years = years; }); await open(page, { subject: 'phonetics', data }); await toTry(page);
  const now = page.getByTestId('v6-try'); await expect(now.getByText('How to run it', { exact: true })).toBeVisible(); await expect(now.getByText(NO_IDEAS, { exact: true })).toHaveCount(said); await fits(page, 'try', 390);
  await press(page, 'Back'); await press(page, /Explore Class Activities/, 'ideas'); await expect(page.getByTestId('v6-ideas').getByText(NO_IDEAS, { exact: true })).toHaveCount(said); await fits(page, 'ideas', 390);
  if (said) { const ideas = page.getByTestId('v6-ideas'), y = async (words: string) => (await ideas.getByText(words, { exact: true }).boundingBox())!.y; expect(await y(NO_IDEAS), 'above every idea').toBeLessThan(await y('Try this today')); }
});
test('QA-DEF-14423: when the coach has put every idea aside the app says so, and does not speak of safety', async ({ page }) => {
  const { whole } = await lesson('phonetics'); await open(page, { subject: 'phonetics', data: { ...week('phonetics'), coach_saved_items: whole.activities.map(a => ({ item_id: a.id, state: 'not_relevant', state_on: '2026-12-20', saved_on: null, times_aside: 2 })) } }); await toTry(page);
  for (const id of ['try', 'ideas']) { const now = page.getByTestId(`v6-${id}`); await expect(now.getByText('You have put every idea for this class aside.', { exact: true })).toBeVisible(); await expect(now.getByText(/safe/)).toHaveCount(0); if (id === 'try') { await press(page, 'Back'); await press(page, /Explore Class Activities/, 'ideas'); } }
});
