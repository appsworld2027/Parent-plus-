// The states every screen shares, whole screen beside the locked prototype: loading, no connection, could not load, and the short message (V6-R-33, V6-ACT-02). In all four subjects.
import { expect, test, type Page } from '@playwright/test';
import * as C from './classesFixture';
import { differences, measure } from './compare';
import { SUBJECTS, button, openToday, same } from './w6-support';

/** From now on the app's reads never end. */
const hold = (page: Page) => page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = (input: any, init: any) => (String(input?.url ?? input).includes('/rest/v1/') ? new Promise(() => undefined) : inner(input, init)); });
const toClasses = (page: Page) => page.getByTestId('v6-bottombar').getByText('Classes', { exact: true }).click();

for (const who of SUBJECTS) {
  test(`loading matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await openToday(page, who); await hold(page); await toClasses(page); await expect(page.getByTestId('v6-loading')).toBeVisible();
    await same(page, browser, info, 'classes', who, { state: "S.sim='loading'" });
  });
  test(`could not load matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await openToday(page, who); await page.evaluate(() => { (window as any).__data.tables.class_sessions = { fail: 500 }; }); await toClasses(page); await expect(page.getByTestId('v6-error')).toBeVisible();
    await same(page, browser, info, 'classes', who, { state: "S.sim='error'", refused: true });
  });
  test(`no connection matches V6, ${who.id}`, async ({ page, browser }, info) => {
    await openToday(page, who); await button(page, /^Growth/).click(); await expect(page.getByTestId('v6-growth')).toBeVisible(); await page.waitForLoadState('networkidle');
    await page.context().setOffline(true); await expect(page.getByTestId('v6-offline')).toBeVisible();
    // Nothing waits here, so the app does not promise V6's "sync later" (src/v6/outbox/README.md); place, size and colour are V6's. Its own sentence is compared in parts.spec.ts.
    await same(page, browser, info, 'growth', who, { state: "S.sim='offline'", edit: () => { document.querySelector('#p1 .banner')!.textContent = '📡 You’re offline.'; } });
  });
}
// The message leaves after 2.3 seconds; for the photograph that one timer never ends.
for (const [subject, key] of C.SUBJECTS) test(`the short message matches V6, ${subject}`, async ({ page, browser }) => {
  await C.open(page, { subject }); await C.press(page, 'Explore Class Activities', 'ideas');
  await page.evaluate(() => { const later = window.setTimeout.bind(window); (window as any).setTimeout = (f: () => void, ms?: number, ...rest: []) => (ms === 2300 ? 0 : later(f, ms, ...rest)); });
  await page.getByText((await C.lesson(subject)).more[2].title, { exact: true }).click(); await expect(page.getByTestId('v6-toast')).toBeVisible();
  const v6 = await C.v6At(browser, 'ideas', key, "S.toast={l:1,m:'Saved to your ideas'};"), { idea, more: first, after } = await C.lesson(subject), more = after(first[2].id); await expect(page.getByText(more[2].title, { exact: true })).toBeVisible(); // the saved one has given its place to another (QA-DEF-13574)
  await C.rewrite(v6, [['.art h3', 0, idea.title], ['.art .m', 0, idea.objective], ...more.flatMap((a, i): [string, number, string][] => [['.scr>button.c:not(.art) h3', i, a.title], ['.scr>button.c:not(.art) .m', i, a.objective]])]);
  await C.draftNotice(v6, subject, '.scr>button.c');
  await v6.evaluate(async () => { document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()); await Promise.all(document.querySelector('#p1 .toast')!.getAnimations().map(a => a.finished)); }); // it has risen into place
  // Saving the first idea also brings the card "Your saved ideas", which V6 does not draw (05-DECISIONS section 10; retest-p280.spec.ts tests it). It must be there; all the rest is compared without it.
  const card = page.getByRole('button', { name: /^Your saved ideas/ }); await expect(card).toHaveCount(1); await card.evaluate(e => e.remove());
  // Its place in the document may differ: a live region is read out when it arrives, wherever it stands.
  const all = differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-ideas]'), C.PHONE_OWN);
  expect(all.filter(d => d !== '"Today" reading order: V6 has it after "Saved to your ideas", the app before')).toEqual([]);
});
