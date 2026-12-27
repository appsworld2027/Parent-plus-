// V6-SCR-54, route `par_enq`: Express interest. V6-ACT-55, V6-R-32. V6's three fields keep their places; the phone number and the agreement under them are ours (a coach could not reply otherwise).
import { expect, test, type Page } from '@playwright/test';
import { TOKEN, guestAnswers, guestCalls, nothingCut, openGuest, sameAs, setAnswer } from './parent-support';
import { SUBJECTS, button } from './w6-support';

const open = async (page: Page, answers = guestAnswers(SUBJECTS[0])) => { await openGuest(page, answers); await button(page, 'Enquire now').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible(); };
const box = (page: Page, name: string) => page.getByLabel(name, { exact: true });
const agree = (page: Page) => page.getByRole('checkbox', { name: 'I agree to share these details with Coach Ananya only.' });
const fill = async (page: Page) => { await box(page, 'Your name').fill('Priya'); await box(page, 'Child age').fill('6'); await box(page, 'Message').fill('Is there a trial class on Saturday?'); await box(page, 'Phone number').fill('98765 43210'); await agree(page).click(); };
const sends = async (page: Page) => (await guestCalls(page)).filter(c => c[0] === 'submit_page_enquiry');
/** In the prototype: the two added rows as empty space of the same height, so everything else is compared where it stands. */
const added = () => { const send = [...document.querySelectorAll('#p1 .btn')].find(b => b.textContent === 'Send to the coach')!, space = document.createElement('div'); space.style.height = '127.2px'; send.before(space); };
const OURS = ['Phone number', 'I agree to share these details with', 'only.'];
for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, guestAnswers(who)); await box(page, 'Your name').fill('Priya (parent)'); await box(page, 'Child age').fill('6'); await box(page, 'Message').fill('Is there a trial class on Saturday?');
  await page.screenshot({ path: info.outputPath(`real-${who.id}.png`) });
  await page.evaluate(ours => { (document.activeElement as HTMLElement)?.blur(); // our own rows keep their space but are not measured
    const phone = document.querySelector<HTMLElement>(`[aria-label="${ours[0]}"]`)!.closest('div')!.parentElement!, tick = document.querySelector<HTMLElement>('[role=checkbox]')!; phone.style.visibility = 'hidden'; phone.querySelectorAll<HTMLElement>('*').forEach(e => e.style.visibility = 'hidden'); tick.style.visibility = 'hidden'; tick.querySelectorAll<HTMLElement>('*').forEach(e => e.style.visibility = 'hidden'); }, OURS);
  await sameAs(page, browser, info, 'par_enq', who, added);
});
test('nothing is filled in for the parent, and nothing is sent until it can be answered', async ({ page }) => {
  await open(page); for (const f of ['Your name', 'Child age', 'Message', 'Phone number']) await expect(box(page, f)).toHaveValue('');
  await button(page, 'Send to the coach').click();
  for (const why of ['Enter your first name', 'Enter the child’s age, 2 to 17.', 'Enter a phone number the coach can call.', 'Tick the line above']) await expect(page.getByText(why, { exact: false })).toBeVisible();
  await box(page, 'Child age').fill('1a9'); await expect(box(page, 'Child age')).toHaveValue('19'); await box(page, 'Message').fill('write to p@example.test'); await button(page, 'Send to the coach').click(); await expect(page.getByText('Please leave out e-mails', { exact: false })).toBeVisible();
  expect(await sends(page)).toEqual([]);
});
test('two quick taps send one enquiry to that coach only, then V6’s thank you', async ({ page, browser }, info) => {
  await open(page, { ...guestAnswers(SUBJECTS[0]), submit_page_enquiry: 'slow' }); await fill(page);
  await button(page, 'Send to the coach').evaluate(b => { (b as HTMLElement).click(); (b as HTMLElement).click(); });
  await expect(page.getByText('Thank you.', { exact: true })).toBeVisible();
  expect(await sends(page)).toEqual([['submit_page_enquiry', { p_ref: TOKEN, parent_in: 'Priya', age_in: 6, phone_in: '9876543210', message_in: 'Is there a trial class on Saturday?' }]]);
  await sameAs(page, browser, info, 'par_enq', SUBJECTS[0], () => undefined, null, `S.enq=['Priya (parent)'];S.f.enqDone=true`);
});
for (const [name, answer] of [['a refusal', false], ['a failed request', { fail: 500 }], ['no connection', 'offline']] as const) test(`${name} keeps the words, and trying again works`, async ({ page }) => {
  await open(page, { ...guestAnswers(SUBJECTS[0]), submit_page_enquiry: answer }); await fill(page); await button(page, 'Send to the coach').click();
  await expect(page.getByText('This could not be sent.', { exact: false })).toBeVisible(); await expect(box(page, 'Message')).toHaveValue('Is there a trial class on Saturday?');
  await setAnswer(page, 'submit_page_enquiry', true); await button(page, 'Send to the coach').click(); await expect(page.getByText('Thank you.', { exact: true })).toBeVisible();
});
test('the coach switched the page off meanwhile: the parent reads that, not "try again" (QA-DEF-14207)', async ({ page }) => {
  await open(page, { ...guestAnswers(SUBJECTS[0]), submit_page_enquiry: false }); await fill(page); await setAnswer(page, 'public_coach_page_v2', null); await button(page, 'Send to the coach').click();
  await expect(page.getByText('This page is closed at the moment. Ask the coach when it opens again.', { exact: true })).toBeVisible(); await expect(page.getByText('This could not be sent.', { exact: false })).toHaveCount(0); await expect(box(page, 'Message')).toHaveValue('Is there a trial class on Saturday?');
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, guestAnswers(SUBJECTS[0], size)); await button(page, 'Send to the coach').click(); await nothingCut(page, 'par_enq'); });
