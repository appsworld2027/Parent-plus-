// V6-SCR-52, route `par_open`: the coach page a parent opens from a link (V6-R-32), and the coach's own preview of it. V6-FIX-07, V6-R-44, V6-R-46.
import { expect, test } from '@playwright/test';
import { SLUG, TOKEN, guestAnswers, guestCalls, nothingCut, openGuest, publicFor, sameAs, setAnswer } from './parent-support';
import { SUBJECTS, button } from './w6-support';

/** `bar`: the address of the coach's preview; '' for a guest, whose browser already shows one (V6-FIX-07). */
const truth = (bar: string) => {
  const bars = [...document.querySelectorAll('#p1 .brw')] as HTMLElement[]; bars[1].remove(); if (bar) bars[0].querySelector('span')!.textContent = bar; else bars[0].remove();
  document.querySelectorAll('#p1 .m').forEach(e => { if (e.textContent!.startsWith('🛡')) e.remove(); }); // a promise nobody checked is not made to parents (QA-DEF-13434)
  const last = document.querySelectorAll('#p1 .facts div')[2]; last.lastChild!.textContent = 'Studio'; // the one word a coach's facts support, as on the page snapshot
  document.querySelectorAll('#p1 .pub .chip:not(.on)').forEach(c => { c.textContent = c.textContent!.split(' · ')[0]; }); // the ages of a class are not published
  document.querySelector('#p1 .wh .chip')!.setAttribute('role', 'button'); // it leads somewhere in the app
};
for (const who of SUBJECTS) test(`a guest sees V6's page, ${who.id}`, async ({ page, browser }, info) => {
  await openGuest(page, guestAnswers(who)); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
  await sameAs(page, browser, info, 'par_open', who, truth, '');
});
// The coach's own preview is reached from Your coaching page (lane identity, not in this branch): tests/component/V6ParentPreview covers it; its look is NOT RUN (TRACE V6-SCR-52).
test('facts that are not known are left out, and the coach’s typed words are not shown (V6-R-44)', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), v6_page_extra: { fail: 404 }, public_coach_page_v2: { ...publicFor(SUBJECTS[0]), age_group: '', area: '', timings: [] } });
  const body = page.getByTestId('v6-par_open'); await expect(body).toContainText('About the programme');
  for (const word of ['Age group', 'Studio', 'batches', 'typed in the earlier editor', 'Indiranagar', '12 years']) await expect(body).not.toContainText(word);
});
test('unknown, switched off and never published say the same', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: null }); await expect(page.getByTestId('public-unavailable')).toContainText('This page is not open'); await expect(page).toHaveTitle('Coach page');
  expect((await guestCalls(page)).filter(c => /event/.test(c[0]))).toEqual([]);
});
test('no connection: says so, and Try again opens the page; one view is counted', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: 'offline' }, SLUG); await expect(page.getByTestId('v6-error')).toBeVisible();
  await setAnswer(page, 'public_coach_page_v2', publicFor(SUBJECTS[0])); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
  const sent = await guestCalls(page); expect(sent.filter(c => c[0] === 'record_page_event_by_ref')).toHaveLength(1); expect(sent.every(c => !('p_ref' in c[1]) || c[1].p_ref === SLUG)).toBe(true); expect(TOKEN).toHaveLength(64);
});
test('no account, and the browser’s own Back works between the screens', async ({ page }) => {
  await openGuest(page, guestAnswers(SUBJECTS[0]));
  await button(page, 'Ask a question').click(); await expect(page.getByTestId('v6-par_faq')).toBeVisible(); await page.goBack(); await expect(page.getByTestId('v6-par_open')).toBeVisible();
  await button(page, 'Enquire now').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-par_open')).toBeVisible();
  await button(page, 'Enquire now →').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible();
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openGuest(page, guestAnswers(SUBJECTS[2], size)); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme'); await nothingCut(page, 'par_open');
});
test('a coach who never said where they teach is not called a studio; one who teaches at families’ homes or online is called that (QA-DEF-13441)', async ({ page }) => {
  for (const [modes, word] of [[[], null], [['home'], 'Home'], [['online'], 'Online']] as const) {
    await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: { ...publicFor(SUBJECTS[0]), teaching_modes: modes } }); const body = page.getByTestId('v6-par_open'); await expect(body.getByText('Indiranagar', { exact: true })).toBeVisible();
    await expect(body).not.toContainText('Studio'); if (word) await expect(body.getByText(new RegExp(`^${word}`)).first()).toBeVisible();
  }
});
