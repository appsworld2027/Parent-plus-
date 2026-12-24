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
  await button(page, 'Ask the coach with Express interest: Do you allow parents to watch?').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible();
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Do you allow parents to watch?');
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, guestAnswers(SUBJECTS[1], size)); await button(page, 'Is it safe?').click(); await nothingCut(page, 'par_faq'); });
// V6-R-31, P294: after the coach's own facts, the course of the page's subject answers, says so, and never speaks for another subject.
const COURSE = [['drawing', 'What should we buy?', 'From the Drawing course: Plain paper, two pencils, an eraser and crayons are enough to begin.', 'Is heading taught?'], ['phonetics', 'My child guesses words from pictures. What should I do?', 'Cover the picture, ask for the first sound', 'What should we buy?'],
  ['gymnastics', 'What should they wear?', 'Close-fitting comfortable clothes', 'Are shin pads needed?'], ['football', 'Do you teach heading?', 'No. The ball stays on the ground', 'When do children learn cartwheels?']] as const;
for (const [i, [subject, q, answer, foreign]] of COURSE.entries()) test(`the ${subject} course answers its own questions only`, async ({ page }) => {
  await open(page, guestAnswers(SUBJECTS[i])); const box = page.getByLabel('Your question', { exact: true }), body = page.getByTestId('v6-par_faq'), ask = async (words: string) => { await box.fill(words); await box.press('Enter'); };
  await ask(q); await expect(body).toContainText(answer); await expect(body).toContainText(/From the .+ course: /); await expect(body).not.toContainText(UNKNOWN);
  await expect(body.getByText(/^Draft content/)).toHaveCount(i > 1 ? 1 : 0); // sport nobody qualified has read yet
  await ask(foreign); await expect(body.getByText(UNKNOWN, { exact: true })).toHaveCount(1); await nothingCut(page, 'par_faq');
});
test('a course’s answer looks as V6’s answers do', async ({ page, browser }, info) => {
  await open(page); const box = page.getByLabel('Your question', { exact: true }); await box.fill('What should we buy?'); await box.press('Enter');
  await sameAs(page, browser, info, 'par_faq', SUBJECTS[0], () => undefined, null, `S.asked=[{q:'What should we buy?',a:'${COURSE[0][2]}'}]`);
});
test('a subject without a course of its own: words that hold for most classes, under no subject’s name', async ({ page }) => {
  const who = guestAnswers(SUBJECTS[0]); await open(page, { ...who, public_coach_page_v2: { ...who.public_coach_page_v2, pack: 'pottery' }, v6_page_extra: { ...who.v6_page_extra, subject: 'pottery' } });
  await page.getByLabel('Your question', { exact: true }).fill('What happens in a class?'); await button(page, 'Ask').click(); await expect(page.getByTestId('v6-par_faq')).toContainText('In most classes: A short warm-up');
});
