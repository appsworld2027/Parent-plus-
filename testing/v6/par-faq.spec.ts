// V6-SCR-53, route `par_faq`: Ask & learn. V6-ACT-53, V6-ACT-54, V6-R-31, V6-R-32.
import { expect, test } from '@playwright/test';
import { guestAnswers, guestCalls, nothingCut, openGuest, publicFor, sameAs } from './parent-support';
import { SUBJECTS, button } from './w6-support';

const open = async (page: import('@playwright/test').Page, answers = guestAnswers(SUBJECTS[0])) => { await openGuest(page, answers); await button(page, 'Ask a question').click(); await expect(page.getByTestId('v6-par_faq')).toBeVisible(); };
const UNKNOWN = 'The coach will answer this one directly. Use Express interest to ask.';
for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => { await open(page, guestAnswers(who)); await sameAs(page, browser, info, 'par_faq', who, () => undefined); });
test('an answered question looks as in V6', async ({ page, browser }, info) => {
  await open(page); await button(page, 'What age is it for?').click();
  await sameAs(page, browser, info, 'par_faq', SUBJECTS[0], () => undefined, null, `S.asked=[{q:'What age is it for?',a:'This programme is planned for ages 5 – 12 years.'}]`);
});
test('the ready questions use the coach’s facts; fees, trial and safety are the coach’s to answer', async ({ page }) => {
  await open(page); const body = page.getByTestId('v6-par_faq');
  await button(page, 'What are the timings?').click(); await expect(body).toContainText('Classes run Mon, Wed, Fri at 4 PM, 5 PM, 6 PM.');
  await button(page, 'Where are the classes?').click(); await expect(body).toContainText('Classes are at Indiranagar, Bengaluru.');
  await button(page, 'What age is it for?').click(); await expect(body).toContainText('planned for ages 5 – 12 years');
  await expect(body).not.toContainText(UNKNOWN);
  for (const [i, q] of ['What are the fees?', 'Can we try a class?', 'Is it safe?'].entries()) { await button(page, q).click(); await expect(body.getByText(UNKNOWN, { exact: true })).toHaveCount(i + 1); }
  await expect(body).not.toContainText(/supervise|trial class is available/i);
  const kinds = (await guestCalls(page)).filter(c => c[1].p_kind === 'question'); expect(kinds).toHaveLength(6); expect(JSON.stringify(kinds)).not.toMatch(/safe\?|try a class/); // counted by kind, never the words
});
test('a published fee is said as the coach wrote it', async ({ page }) => {
  await open(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: { ...publicFor(SUBJECTS[0]), price_note: '₹2,000 a month' } }); await button(page, 'What are the fees?').click(); await expect(page.getByText('₹2,000 a month', { exact: false })).toBeVisible();
});
test('own words: Ask and Enter work, an empty box does nothing, and an unanswered one goes to Express interest with the question', async ({ page }) => {
  await open(page); const box = page.getByLabel('Your question', { exact: true });
  await button(page, 'Ask').click(); await expect(page.getByText(UNKNOWN)).toHaveCount(0);
  await box.fill('kab hai class?'); await box.press('Enter'); await expect(page.getByText('Classes run Mon, Wed, Fri', { exact: false })).toBeVisible(); await expect(box).toHaveValue('');
  await box.fill('Do you allow parents to watch?'); await button(page, 'Ask').click(); await expect(page.getByText(UNKNOWN)).toBeVisible();
  await page.waitForTimeout(500); // read first: a tap in the first 0.4 seconds is the second of two quick ones (QA-DEF-14201)
  await button(page, 'Ask the coach with Express interest: Do you allow parents to watch?').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible();
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Do you allow parents to watch?');
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, guestAnswers(SUBJECTS[1], size)); await button(page, 'Is it safe?').click(); await nothingCut(page, 'par_faq'); });
// V6-R-31: the course knows an answer the coach never gave. The parent is sent to the coach, in every subject.
for (const [i, [q, never]] of ([['What should we buy?', /eraser/], ['My child guesses words from pictures. What should I do?', /Cover the picture/], ['What should they wear?', /grip socks/], ['Is heading taught?', /slide tackling/]] as const).entries()) test(`a parent reads no course words the coach did not save, ${SUBJECTS[i].id}`, async ({ page }) => {
  await open(page, guestAnswers(SUBJECTS[i])); await page.getByLabel('Your question', { exact: true }).fill(q); await button(page, 'Ask').click(); await page.waitForTimeout(500);
  await expect(page.getByText(UNKNOWN, { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-par_faq')).not.toContainText(never);
});
test('QA-DEF-14201: two quick taps on Ask show the answer once and open nothing; a tap on it later does', async ({ page }) => {
  await open(page); await page.getByLabel('Your question', { exact: true }).fill('Do you allow parents to watch?'); const ask = button(page, 'Ask'), box = (await ask.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 6); await page.waitForTimeout(100); const card = button(page, 'Ask the coach with Express interest: Do you allow parents to watch?'); await card.click({ timeout: 250 }).catch(() => undefined); // the card has moved under the finger
  await page.waitForTimeout(600); await expect(page.getByTestId('v6-par_faq')).toBeVisible(); await expect(card).toHaveCount(1); await card.click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible();
});
