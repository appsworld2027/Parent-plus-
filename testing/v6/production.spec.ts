// What SS-12 (e2e/acceptance/login-session-stability.spec.ts) promises for the earlier sign-in, for the V6 screens in a real production build:
// no developer preview, no preview data and no words that belong to the prototype's review tool.
// And what QA-DEF-1101 asks of the same build: a small first download for each way in, and an app that keeps working when a part of it comes late, not at all, or from a version that is gone.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { openHome } from './class-review.support';
import { open } from './classesFixture';
import { guestAnswers, openGuest } from './parent-support';
import { test } from './productionSite';
import { SUBJECTS } from './w6-support';

test('a production build opens on Welcome with no developer or prototype content', async ({ page }) => {
  const clean = async () => { await expect(page.getByRole('button', { name: /preview/i })).toHaveCount(0); await expect(page.getByText(/Development preview|interface preview|SIMULATED|Prototype|Fictional|Demo|Sample/i)).toHaveCount(0); };
  await page.goto('/');
  await expect(page.getByTestId('v6-welcome')).toBeVisible(); await clean();
  await page.getByRole('button', { name: 'Get started', exact: true }).click(); await expect(page.getByTestId('v6-account')).toBeVisible(); await clean();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible(); await clean();
});

const whole = (page: Page) => expect(page.locator('html[data-parts="here"]')).toHaveCount(1, { timeout: 20_000 });
const menu = async (page: Page) => { await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(page.getByTestId('v6-menu')).toBeVisible(); };
const tab = (page: Page, name: string) => page.getByTestId('v6-bottombar').getByRole('button', { name: new RegExp(`^${name}`) }).click();

test('QA-DEF-1101: the first download of a coach, a parent and a visitor stays under its limit', ({ site }) => {
  const check = spawnSync('node', ['scripts/check-first-load.mjs', site.dir], { encoding: 'utf8' }); console.log(check.stdout); expect(check.status, check.stdout + check.stderr).toBe(0);
});
test('QA-DEF-1101: the sign-in is there while the app behind it is still on its way', async ({ page }) => {
  await page.route(/\/(V6Shell|inside)-[0-9a-f]+\.js$/, () => undefined /* never answers */); await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click(); await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
});
test('QA-DEF-1101: once the app is there, every screen opens without a connection', async ({ page, context }) => {
  await open(page); await whole(page); await context.setOffline(true);
  for (const [name, id] of [['Classes', 'classes'], ['Students', 'students'], ['Feedback', 'feedback'], ['Home', 'today']]) { await tab(page, name); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); }
  await menu(page); const rows = page.getByTestId('v6-menu'); for (const [name, id] of [['Your page', 'page'], ['Growth', 'growth'], ['Fees', 'fees'], ['Settings', 'settings']]) { await rows.getByText(name).first().click(); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); await page.goBack(); await expect(rows).toBeVisible(); }
});
test('QA-DEF-1101, V6.6: opened once with a connection, Record and the class review open without one, with all their words', async ({ page, context }) => {
  await openHome(page); await whole(page); await context.setOffline(true); const record = page.getByTestId('v6-record-sheet'), review = page.getByTestId('v6-review-sheet'), press = (name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' && { exact: true }) }).first().click();
  /** Every button that is drawn says something: a word that did not come would leave an empty one. */
  const told = async () => { for (const b of await page.getByRole('button').all()) expect(((await b.getAttribute('aria-label')) ?? '') + (await b.innerText()), await b.evaluate(e => e.outerHTML.slice(0, 200))).toMatch(/\S/); };
  await press('Record anything: audio, video, photo, file or words'); await expect(record).toContainText('Kept only if you say so.'); await told(); await press('✎ Write it instead'); await expect(page.getByRole('textbox').first()).toBeVisible(); await told(); await page.keyboard.press('Escape'); await expect(page.getByRole('textbox')).toHaveCount(0);
  await tab(page, 'Home'); await page.getByText('Review Beginners', { exact: true }).click(); await expect(review).toContainText('How did it go?'); await told(); await press('Write'); await page.getByLabel('Your words about the class').fill('The gallery walk worked really well.'); await press('Prepare my review'); await expect(review).toContainText('Check your review'); await told();
});
test('QA-DEF-1101, V6.6: the words of the app wait for the app: the sign-in has its own, and they are not in the first files', async ({ page, site }) => {
  const js = '_expo/static/js/web', late = readdirSync(join(site.dir, js)).filter(f => f.endsWith('.js') && readFileSync(join(site.dir, js, f), 'utf8').includes('Kept only if you say so.')); expect(late).toHaveLength(1);
  await page.route(`**/${late[0]}`, () => undefined /* never answers */); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible(); await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible();
});
/** The file that holds the lane "growth": Menu, Settings, Growth. The lanes' files are all called index-…; this one names its own screens. */
const growth = (out: string) => { const js = '_expo/static/js/web', first = readFileSync(join(out, 'index.html'), 'utf8'); return readdirSync(join(out, js)).filter(f => f.endsWith('.js') && !first.includes(f) && readFileSync(join(out, js, f), 'utf8').includes('opps.expansion-opportunities') && !readFileSync(join(out, js, f), 'utf8').includes('rec.write-short') /* the file with all the words names every screen */)[0]; };
const tryAgain = (page: Page) => page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true });
test('QA-DEF-1101: a screen whose part cannot come says so, the rest of the app goes on, and Try again opens it', async ({ page, site }) => {
  let down = true; await page.route(`**/${growth(site.dir)}`, r => (down ? r.abort() : r.fallback()));
  await open(page); await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(page.getByText('We couldn’t load this', { exact: true })).toBeVisible();
  await tab(page, 'Home'); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(tryAgain(page)).toBeVisible(); down = false; await tryAgain(page).click();
  await expect(page.getByTestId('v6-menu').getByText('Settings').first()).toBeVisible();
});
test('QA-DEF-1101: a new version published while the app is open: Try again opens the new one, and the coach is still signed in', async ({ page, site }) => {
  let down = true; await page.route(`**/${growth(site.dir)}`, r => (down ? r.abort() : r.fallback()));
  await open(page); await page.evaluate(() => { (window as any).__before = true; }); site.gone = true; down = false; await page.getByRole('button', { name: 'Menu', exact: true }).first().click();
  await expect(tryAgain(page)).toBeVisible(); expect(await page.evaluate(() => (window as any).__before)).toBe(true); // never by itself
  await tryAgain(page).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect(await page.evaluate(() => (window as any).__before)).toBeUndefined();
});
test('QA-DEF-1101: a visitor whose page cannot be fetched is told, and Try again opens it', async ({ page }) => {
  let down = true; await page.route(/\/PublicPage-[0-9a-f]+\.js$/, r => (down ? r.abort() : r.fallback()));
  await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(tryAgain(page)).toBeVisible(); down = false; await tryAgain(page).click(); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
});
// P334 on #913, K1. The site really does not answer: page.route would switch the browser's own cache off, which is part of the question.
test('QA-DEF-1101: a request that hangs: the parts after it still come, and one tap on Try again opens the screen', async ({ page, site }) => {
  test.setTimeout(100_000); const file = growth(site.dir), times = () => site.asked.filter(f => f === file).length; site.hangs = f => f === file;
  await open(page);
  // open() stops the page's clock, and the app measures how long a request has waited: with a standing clock it asked anew in the background at every round, and a tap in those 10 seconds came too late for this test (run 52075722082).
  await page.clock.setSystemTime(new Date('2026-12-21T08:20:00Z')); await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(tryAgain(page)).toBeVisible({ timeout: 40_000 });
  await tab(page, 'Home'); const later = readdirSync(join(site.dir, '_expo/static/js/web')).find(f => /^EarlierApp-.*js$/.test(f))!; await expect.poll(() => site.asked.includes(later), { timeout: 30_000 }).toBe(true); // the last of the row
  await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(tryAgain(page)).toBeVisible({ timeout: 40_000 }); site.hangs = () => false; const before = times(); await tryAgain(page).click();
  await expect(page.getByTestId('v6-menu').getByText('Settings').first()).toBeVisible({ timeout: 10_000 }); expect(times()).toBeGreaterThan(before);
});
test('QA-DEF-1101: the way in itself hangs: one tap on Try again opens Welcome', async ({ page, site }) => {
  test.setTimeout(80_000); site.hangs = f => f.startsWith('Coach-'); await page.goto('/', { waitUntil: 'commit' }); await expect(tryAgain(page)).toBeVisible({ timeout: 40_000 }); site.hangs = () => false; await tryAgain(page).click(); await expect(page.getByTestId('v6-welcome')).toBeVisible({ timeout: 10_000 });
});
