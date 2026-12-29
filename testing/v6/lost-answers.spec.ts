// QA-DEF-14603 and 14604 on screen: the answer to a tap is lost on the way back. The app reads the state again and claims nothing it does not know. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { button, calls, go, open, SUBJECTS } from './identityFixture';

/** From now on: `after` is carried out but its answer is lost; `dead` gets no answer and is not carried out. */
const lose = (page: Page, after: string[], dead: string[] = []) => page.evaluate(([after, dead]) => {
  const w = window as any; w.__inner ??= window.fetch.bind(window);
  window.fetch = async (input: any, init?: any) => { const url = typeof input === 'string' ? input : input.url ?? String(input), has = (all: string[]) => all.some(n => url.includes(`/rpc/${n}`)); if (has(dead)) throw new TypeError('Failed to fetch'); const r = await w.__inner(input, init); if (has(after)) throw new TypeError('Failed to fetch'); return r; };
}, [after, dead]);
const said = (page: Page, words: string) => expect(page.getByText(words, { exact: true }).first()).toBeVisible();

test('Publish: the page went live although the answer was lost, and the coach reads that', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await lose(page, ['publish_coach_page']); await button(page, 'Publish my page').click();
  await expect(page.getByTestId('v6-published')).toBeVisible(); await button(page, 'Share it now').click(); await button(page, 'Back').click(); await expect(button(page, 'Unpublish')).toBeVisible(); expect((await calls(page)).filter(c => c.name === 'publish_coach_page').length).toBe(1);
});
test('Publish never arrived: the page was not changed', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await lose(page, [], ['publish_coach_page']); await button(page, 'Publish my page').click(); await said(page, 'Your page was not changed. Try again.'); await expect(button(page, 'Publish my page')).toBeVisible();
});
test('Publish, and nothing can be read either: not known', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await lose(page, ['publish_coach_page'], ['get_my_coach_page']); await button(page, 'Publish my page').click();
  await said(page, 'We don’t know yet if your page changed. Check it here once you are back online.'); await expect(page.getByText('Your page was not changed. Try again.', { exact: true })).toHaveCount(0);
});
test('Unpublish: the page went off although the answer was lost', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page'); await lose(page, ['unpublish_coach_page']); await button(page, 'Unpublish').click(); await said(page, 'Your page is off. Its link opens again when you publish.');
});
test('"Your page was not changed" stays until it is dismissed, does not cover the button, and goes with the next try and with the screen (QA-DEF-15083)', async ({ page }) => {
  const words = page.getByText('Your page was not changed. Try again.', { exact: true }), again = () => button(page, 'Publish my page').click(), dismiss = button(page, 'Dismiss notification');
  await open(page, SUBJECTS[0]); await go(page, 'page'); await lose(page, [], ['publish_coach_page']); await again(); await expect(words).toBeVisible();
  await page.waitForTimeout(3500); await expect(words).toBeVisible(); await dismiss.click(); await expect(words).toHaveCount(0);
  await again(); await expect(words).toBeVisible(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-page')).toHaveCount(0); await expect(words).toHaveCount(0);
  await go(page, 'page'); await again(); await expect(words).toBeVisible(); await lose(page, [], []); await again(); await expect(page.getByTestId('v6-published')).toBeVisible(); await expect(words).toHaveCount(0);
});
