// What a coach sees when a file of the app does not come: on a bad line, or because a new version was published while the page stood open and the old files are gone (PR #965, which made more files and fetches the later ones only once Home stands).
// Two promises: never a blank page, and never lost words. The published build on a small site of its own (productionSite.ts); fictional data.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { openHome, sheet } from './class-review.support';
import { test, type Site } from './productionSite';
import { button } from './w6-support';

const JS = '_expo/static/js/web', files = (site: Site) => readdirSync(join(site.dir, JS)).filter(f => f.endsWith('.js'));
const file = (site: Site, name: string) => { const found = files(site).filter(f => new RegExp(`^${name}-[0-9a-f]+\\.js$`).test(f)); expect(found, name).toHaveLength(1); return found[0]; };
/** The one file with all words of the app. */
const allWords = (site: Site) => { const found = files(site).filter(f => readFileSync(join(site.dir, JS, f), 'utf8').includes('Kept only if you say so.')); expect(found).toHaveLength(1); return found[0]; };
/** `down`: these files fail, as on a line that breaks. */
async function broken(page: Page, ...names: string[]) { const line = { down: true, asked: 0 }; for (const n of names) await page.route(`**/${n}`, r => { line.asked++; return line.down ? r.abort() : r.fallback(); }); return line; }
/** Looks ten times a second, over every reload, whether the page ever stands empty once it has shown something. */
async function watch(page: Page) {
  await page.addInitScript(() => { const w = window as any; w.__blank = 0; let shown = false; setInterval(() => { const said = /\S/.test(document.getElementById('root')?.innerText ?? ''); if (said) shown = true; else if (shown) w.__blank++; }, 100); });
  return async () => expect(await page.evaluate(() => (window as any).__blank), 'moments with an empty page').toBe(0);
}
const card = (page: Page) => page.getByText('We couldn’t load this', { exact: true }), tryAgain = (page: Page) => page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true });
const tab = (page: Page, name: string) => page.getByTestId('v6-bottombar').getByRole('button', { name: new RegExp(`^${name}`) }).click();
const mark = (page: Page) => page.evaluate(() => { (window as any).__same = true; }), same = (page: Page) => page.evaluate(() => !!(window as any).__same);
const EMAIL = 'coach@example.test', email = (page: Page) => page.getByLabel('Email', { exact: true });
async function typeSignIn(page: Page, academy: boolean) {
  await backend(page, { academy }); await page.goto('/'); await button(page, 'I already have an account').click();
  await email(page).fill(EMAIL); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
}
const named = (page: Page) => expect(page.getByLabel('Name', { exact: true })).toBeVisible();

test('a new coach, the file of the set-up fails: the card, and Try again opens the set-up; the coach is still signed in', async ({ page, site }) => {
  const whole = await watch(page), line = await broken(page, file(site, 'setUp')); await typeSignIn(page, false);
  await expect.poll(() => line.asked).toBeGreaterThan(0); await expect(email(page)).toHaveValue(EMAIL); // it failed behind their back, and the typed words stand
  await button(page, 'Sign in').click(); await expect(card(page)).toBeVisible(); await whole();
  line.down = false; await tryAgain(page).click(); await named(page); await whole();
});
test('a new coach, a new version published before the set-up came: the card, and Try again opens the new version in the set-up', async ({ page, site }) => {
  const whole = await watch(page), line = await broken(page, file(site, 'setUp')); await typeSignIn(page, false); await mark(page); site.gone = true; line.down = false;
  await expect(email(page)).toHaveValue(EMAIL); await button(page, 'Sign in').click(); await expect(card(page)).toBeVisible(); expect(await same(page)).toBe(true); await whole(); // never by itself
  await tryAgain(page).click(); await named(page); expect(await same(page)).toBe(false); await whole();
});
for (const [what, name] of [['the gate', 'inside'], ['Home', 'V6Shell']] as const) test(`a new version published while a coach types the sign-in, the file of ${what} is gone: the typed words stand, then the card, then Home`, async ({ page, site }) => {
  const whole = await watch(page), line = await broken(page, file(site, name)); await typeSignIn(page, true); await mark(page); site.gone = true; line.down = false;
  await expect(email(page)).toHaveValue(EMAIL); await button(page, 'Sign in').click(); await expect(card(page)).toBeVisible(); expect(await same(page)).toBe(true); await whole();
  await tryAgain(page).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect(await same(page)).toBe(false); await whole();
});
test('the file with all words fails: Home stands with its own, another screen shows the card and no empty words, and Try again opens it', async ({ page, site }) => {
  const whole = await watch(page), line = await broken(page, allWords(site)); await openHome(page); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible();
  await tab(page, 'Classes'); await expect(card(page)).toBeVisible(); await tab(page, 'Home'); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible();
  for (const b of await page.getByRole('button').all()) expect(((await b.getAttribute('aria-label')) ?? '') + (await b.innerText())).toMatch(/\S/);
  await tab(page, 'Classes'); line.down = false; await tryAgain(page).click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await whole();
});
test('the review sheet fails to come: it says so over Home, and Try again opens it', async ({ page, site }) => {
  const whole = await watch(page), line = await broken(page, file(site, 'review')); await openHome(page); await page.getByText('Review Beginners', { exact: true }).click();
  await expect(card(page)).toBeVisible(); line.down = false; await tryAgain(page).click(); await expect(sheet(page).getByText('How did it go?', { exact: true })).toBeVisible(); await whole();
});
test('a new version published while a coach writes a review: the words stand, the page is not opened again by itself, and after Try again elsewhere they are found again', async ({ page, site }) => {
  const WORDS = 'The gallery walk worked really well.', words = page.getByLabel('Your words about the class'), whole = await watch(page), line = await broken(page, file(site, 'growth')); await openHome(page);
  await page.getByText('Review Beginners', { exact: true }).click(); await expect(sheet(page).getByText('How did it go?', { exact: true })).toBeVisible(); await button(page, 'Write').click(); await words.fill('The gallery walk'); await mark(page); site.gone = true; line.down = false;
  await words.fill(WORDS); await page.waitForTimeout(2000); await expect(words).toHaveValue(WORDS); expect(await same(page)).toBe(true);
  await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0);
  await button(page, 'Menu').click(); await expect(card(page)).toBeVisible(); await tryAgain(page).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect(await same(page)).toBe(false);
  await button(page, 'Continue').click(); await expect(words).toHaveValue(WORDS); await whole();
});
test('a new version published while a coach writes a review: it is still prepared and saved', async ({ page, site }) => {
  const whole = await watch(page); await openHome(page); await expect(page.locator('html[data-parts="here"]')).toHaveCount(1, { timeout: 20_000 }); await page.getByText('Review Beginners', { exact: true }).click(); await button(page, 'Write').click();
  site.gone = true; await page.getByLabel('Your words about the class').fill('The gallery walk worked really well.'); await button(page, 'Prepare my review').click(); await expect(sheet(page)).toContainText('Check your review'); await expect(sheet(page)).toContainText('gallery walk'); await whole();
});
