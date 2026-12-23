// Setup steps 5 to 8 and the invited steps while they load and when they cannot load (QA-DEF-13396). V6 draws neither for them: its shimmer stands under the step's own title, its card
// under "Something went wrong", and because these steps have no bottom bar, Back and the way on stay. Never a ring.
import { expect, test, type Page } from '@playwright/test';
import { invited, shown } from './invitedBackend';
import { button, SAMPLE, atStepThree } from './week-support';

/** From now on the coach's profile, or the assigned classes, does not answer or is refused; `again` answers. */
async function answer(page: Page, how: 'never' | 'fail', ...ends: string[]) {
  await page.evaluate(([a, e]) => { const w = window as any, inner = w.fetch; w.__again = () => { w.fetch = inner; }; w.fetch = (i: any, o: any) => (e.some(x => new URL(String(i?.url ?? i), location.origin).pathname.endsWith(x)) ? a === 'never' ? new Promise(() => undefined) : Promise.resolve(new Response('{"message":"Fictional failure"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : inner(i, o)); }, [how, ends] as const);
}
const again = (page: Page) => page.evaluate(() => (window as any).__again());
const COACH = ['/coach_profile', '/profiles'], sees = (page: Page, words: string) => expect(page.getByText(words, { exact: true }).first()).toBeVisible();
const blocks = (page: Page) => page.getByTestId('v6-loading').evaluate(e => [...e.children].map(c => { const r = c.getBoundingClientRect(); return [r.x, r.width, r.height].map(Math.round); }));
async function shimmer(page: Page, title: string) { if (title) await sees(page, title); await expect(page.getByTestId('v6-loading')).toBeVisible(); await expect(page.getByRole('progressbar')).toHaveCount(1); expect(await blocks(page)).toEqual([[16, 358, 90], [16, 358, 150], [16, 358, 90], [16, 358, 90]]); }
async function failed(page: Page) { await sees(page, 'Something went wrong'); await sees(page, 'We couldn’t load this'); await expect(page.getByRole('progressbar')).toHaveCount(0); }

/** From "Tell us when you teach" to each later step, and its title. */
const STEPS: [string, string, (page: Page, stop: () => Promise<void>) => Promise<unknown>][] = [
  ['b_review', 'Your week', async (page, stop) => { await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill(SAMPLE); await stop(); await button(page, 'Read my schedule').click(); }],
  ['build', '', async (page, stop) => { await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill(SAMPLE); await button(page, 'Read my schedule').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible(); await stop(); await button(page, 'Confirm my week').click(); }],
  ['profprev', 'Your coaching page is ready', async (page, stop) => { await button(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill(SAMPLE); await button(page, 'Read my schedule').click(); await button(page, 'Confirm my week').click(); const on = page.getByRole('button', { name: /profile is ready/ }); await on.waitFor(); await stop(); await on.click(); }],
];
for (const [route, title, go] of STEPS) {
  test(`${route}: the shimmer under its own title`, async ({ page }, info) => { await atStepThree(page); await go(page, () => answer(page, 'never', ...COACH)); await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await shimmer(page, title); await page.screenshot({ path: info.outputPath('app.png') }); });
  test(`${route}: could not load, Try again opens it`, async ({ page }, info) => {
    await atStepThree(page); await go(page, () => answer(page, 'fail', ...COACH)); await failed(page); await page.screenshot({ path: info.outputPath('app.png') }); await expect(button(page, 'I’ll add this later')).toBeVisible();
    await again(page); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-error')).toHaveCount(0); if (title) await sees(page, title); else await expect(page.getByTestId('v6-tick-0')).toBeVisible();
  });
}
test('b_schedule: could not load; the coach can add this later', async ({ page }) => {
  await atStepThree(page); await page.addInitScript(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => (/\/(coach_profile|profiles)(\?|$)/.test(String(i?.url ?? i)) ? Promise.resolve(new Response('{}', { status: 500 })) : inner(i, o)); });
  await page.reload(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible(); await failed(page); await button(page, 'I’ll add this later').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('invited, Your profile: shimmer, then the card; Back and Try again work', async ({ page }) => {
  await invited(page, { saved: [], step: 'role' }); await shown(page, 'v6-role'); await page.waitForLoadState('networkidle'); await answer(page, 'never', '/v6_invite_state', ...COACH); await page.reload(); await shown(page, 'v6-role');
  await page.addInitScript(() => { const w = window as any, inner = w.fetch; w.__how = 'never'; w.fetch = (i: any, o: any) => (/\/(coach_profile|profiles)(\?|$)/.test(String(i?.url ?? i)) && w.__how ? w.__how === 'never' ? new Promise(r => { (w.__ends ??= []).push(() => r(new Response('{"message":"x"}', { status: 500 }))); }) : Promise.resolve(new Response('{}', { status: 500 })) : inner(i, o)); });
  await page.reload(); await shown(page, 'v6-role'); await button(page, 'Looks right').click(); await shown(page, 'v6-profile-wait'); await shimmer(page, 'Your profile');
  await page.evaluate(() => { const w = window as any; w.__how = 'fail'; w.__ends.splice(0).forEach((f: () => void) => f()); }); await failed(page);
  await button(page, 'Back').click(); await shown(page, 'v6-role'); await button(page, 'Looks right').click(); await shown(page, 'v6-profile-wait');
  await page.evaluate(() => { (window as any).__how = ''; }); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
});
test('invited, Your classes: shimmer, then the card; the coach may go on', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__how = 'never'; });
  await invited(page, { saved: [], step: 'classes', classes: [{ name: 'Beginners', days: [1], sessions: 1, age_min: 4, age_max: 6 }] });
  await shown(page, 'v6-assigned'); await page.waitForLoadState('networkidle');
  await page.addInitScript(() => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => (String(i?.url ?? i).endsWith('/v6_invited_classes') && w.__how ? w.__how === 'never' ? new Promise(r => { (w.__ends ??= []).push(() => r(new Response('{"message":"x"}', { status: 500 }))); }) : Promise.resolve(new Response('{}', { status: 500 })) : inner(i, o)); });
  await page.reload(); await shown(page, 'v6-assigned'); await shimmer(page, 'Your classes');
  await page.evaluate(() => { const w = window as any; w.__how = 'fail'; w.__ends.splice(0).forEach((f: () => void) => f()); }); await failed(page); await expect(button(page, 'Set up my space')).toBeVisible();
  await page.evaluate(() => { (window as any).__how = ''; }); await button(page, 'Try again').click(); await sees(page, 'Beginners');
});
test('invited, the invitation cannot be checked: V6’s card, and Try again opens it', async ({ page }) => {
  await invited(page); await shown(page, 'v6-invite'); await page.addInitScript(() => { const w = window as any, inner = w.fetch; w.__how = 'fail'; w.fetch = (i: any, o: any) => (String(i?.url ?? i).endsWith('/v6_invite_state') && w.__how ? Promise.resolve(new Response('{}', { status: 500 })) : inner(i, o)); });
  await page.reload(); await shown(page, 'v6-invite-bad'); await failed(page); await expect(button(page, 'Close')).toBeVisible(); await page.evaluate(() => { (window as any).__how = ''; }); await button(page, 'Try again').click(); await shown(page, 'v6-invite');
});
