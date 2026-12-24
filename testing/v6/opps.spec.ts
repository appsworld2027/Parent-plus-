// V6-SCR-44, route `opps`: compared with the locked prototype in all four subjects; the steps follow the coach's course and numbers, and the tapped one is really saved.
import { expect, test, type Page } from '@playwright/test';
import { DRAFT_NOTICE_EN, loadPack } from '../../src/curriculum';
import { BATCHES, SESSIONS, button, calls, fits, openToday, same, SUBJECTS, type Data, type Subject } from './w6-support';

const open = async (page: Page, who: Subject = SUBJECTS[0], data: Data = {}) => { await openToday(page, who, data); await button(page, /^Growth/).click(); await button(page, /expansion opportunities/).click(); await expect(page.getByTestId('v6-opps')).toBeVisible(); };
/** The course's own idea on the workshop card: one of this subject's, never another's. */
const idea = async (page: Page, who: Subject) => {
  const screen = page.getByTestId('v6-opps'); await expect(screen.getByText('Suggestions, never promises.', { exact: true })).toBeVisible();
  const own = (await loadPack(who.id)).growthIdeas!, words = (await screen.innerText()).split('\n'), at = own.filter(g => words.includes(`${g.title}. ${g.text}`));
  expect(at.length, `${who.id}: ${words}`).toBe(1); return at[0];
};
for (const who of SUBJECTS) test(`Expansion opportunities matches V6 around the course’s own idea, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who); const own = await idea(page, who);
  await same(page, browser, info, 'opps', who, { arg: [`${own.title}. ${own.text}`, ['gymnastics', 'football'].includes(who.id) ? DRAFT_NOTICE_EN : ''], edit: ([line, notice]) => {
    const cards = document.querySelectorAll('#p1 .scr>button.c'), put = (i: number, words: string) => { cards[i].querySelector('.m')!.textContent = words; };
    put(0, 'You have no weekend class yet'); put(1, line); if (notice) cards[2].insertAdjacentHTML('afterend', `<div class="banner">${notice}</div>`);
  } });
});
test('a tap saves that step to the coach and says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { coach_saved_item_mark: null } }); const own = await idea(page, SUBJECTS[0]);
  for (const [name, item] of [[/weekend batch/, 'growth.weekend-batch'], [/skills workshop/, own.id], [/trial session/, 'growth.trial-session']] as const) {
    await button(page, name).click(); await expect(page.getByText('Saved. We’ll help you plan it', { exact: true })).toBeVisible();
    expect((await calls(page)).filter(c => c[0] === 'coach_saved_item_mark').pop()![1]).toEqual({ item, new_state: 'saved', on_date: '2026-12-21' });
  }
});
test('the coach’s own numbers: free places are counted; a weekend class ends that suggestion', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { batches: BATCHES.map(b => ({ ...b, capacity: 4 })), trial_requests: [], class_sessions: SESSIONS.map(s => s.batch_id === 'b3' ? { ...s, starts_at: new Date(Date.parse(s.starts_at) + 86_400_000).toISOString(), ends_at: new Date(Date.parse(s.ends_at) + 86_400_000).toISOString() } : s) } });
  const lines = page.getByTestId('v6-opps').getByText(/places are free|weekend batch/); await expect(lines).toHaveText(['8 places are free in your classes']); await idea(page, SUBJECTS[0]);
});
test('no classes planned: V6’s empty state, not three suggestions', async ({ page }) => {
  await open(page, SUBJECTS[0], { tables: { class_sessions: [], batches: [], enrolments: [] } }); await expect(page.getByText('No schedule yet', { exact: true })).toBeVisible(); await expect(page.getByText(/batch|trial|workshop/)).toHaveCount(0);
  await button(page, 'Add my schedule').click(); await expect(page.getByTestId('v6-opps')).toHaveCount(0);
});
test('when it cannot be saved it never says "Saved"', async ({ page }) => {
  await open(page, SUBJECTS[0], { rpcs: { coach_saved_item_mark: { fail: 500 } } });
  await button(page, /weekend batch/).click(); await expect(page.getByText('That wasn’t saved. Try again.', { exact: true })).toBeVisible();
  await expect(page.getByText('Saved.', { exact: false })).toHaveCount(0);
});
for (const [size, width] of [['S', 390], ['L', 390], ['L', 320], ['M', 430]] as const) test(`${size} text on a ${width}-wide phone: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], { size }); await fits(page, 'opps');
});
