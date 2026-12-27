// What SS-12 (e2e/acceptance/login-session-stability.spec.ts) promises for the earlier sign-in, for the V6 screens in a real production build:
// no developer preview, no preview data and no words that belong to the prototype's review tool.
// And what QA-DEF-1101 asks of the same build: a small first download for each way in, and an app that keeps working when a part of it comes late, not at all, or from a version that is gone.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { firstLoad } from '../../scripts/check-first-load.mjs';
import { open } from './classesFixture';
import { guestAnswers, openGuest } from './parent-support';
import { SUBJECTS } from './w6-support';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
test.describe.configure({ mode: 'serial' });
let out = '', url = '', close = () => {};
/** `gone`: another version is published, so the page names other files and the open version's files are no longer there. Opening the page again gets the new version, which is the same one here. */
const site = { gone: false };
test.beforeAll(async () => {
  test.setTimeout(300_000);
  out = mkdtempSync(join(tmpdir(), 'v6-production-'));
  const build = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_APP_ENV: 'production',
    EXPO_PUBLIC_COACH_V6: '', EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_public_test_key' } });
  expect(build.status, build.stderr?.slice(-2000)).toBe(0);
  const server = createServer((req, res) => {
    if (req.headers['sec-fetch-dest'] === 'document') site.gone = false;
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); let file = join(out, path);
    if (/^\/(_expo|assets)\//.test(path) && (site.gone || !existsSync(file))) { res.writeHead(404).end(); return; } // vercel.json: a file that is not there is not the page
    if (!file.startsWith(out) || !existsSync(file) || statSync(file).isDirectory()) file = join(out, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    if (site.gone && file.endsWith('index.html')) res.end(readFileSync(file, 'utf8').replace(/index-[0-9a-f]+\.js/g, 'index-0123456789abcdef.js')); else createReadStream(file).pipe(res);
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${(server.address() as { port: number }).port}`; close = () => { server.closeAllConnections(); server.close(); };
});
test.afterAll(() => { close(); if (out) rmSync(out, { recursive: true, force: true }); });
test.beforeEach(() => { site.gone = false; });
test.use({ baseURL: async ({}, use) => { await use(url); } });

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

test('QA-DEF-1101: the first download of a coach, a parent and a visitor stays under its limit', () => {
  for (const [who, way] of Object.entries(firstLoad(out))) expect(way.kb, `${who}: ${way.kb} KB in ${way.files} files`).toBeLessThanOrEqual(way.limit);
});
test('QA-DEF-1101: the sign-in is there while the app behind it is still on its way', async ({ page }) => {
  await page.route(/\/(V6Shell|inside)-[0-9a-f]+\.js$/, () => undefined /* never answers */); await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click(); await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
});
test('QA-DEF-1101: once the app is there, every screen opens without a connection', async ({ page, context }) => {
  await open(page); await whole(page); await context.setOffline(true);
  for (const [name, id] of [['Classes', 'classes'], ['Students', 'students'], ['Feedback', 'feedback'], ['Today', 'today']]) { await tab(page, name); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); }
  await menu(page); const rows = page.getByTestId('v6-menu'); for (const [name, id] of [['Settings', 'settings'], ['Library', 'library']]) { await rows.getByText(name, { exact: true }).first().click(); await expect(page.getByTestId(`v6-${id}`)).toBeVisible(); await page.goBack(); await expect(rows).toBeVisible(); }
});
/** The file that holds the lane "growth": Menu, Settings, Growth. The lanes' files are all called index-…; this one names its own screens. */
const growth = () => { const js = '_expo/static/js/web', first = readFileSync(join(out, 'index.html'), 'utf8'); return readdirSync(join(out, js)).filter(f => f.endsWith('.js') && !first.includes(f) && readFileSync(join(out, js, f), 'utf8').includes('opps.expansion-opportunities'))[0]; };
const tryAgain = (page: Page) => page.getByTestId('v6-error').getByRole('button', { name: 'Try again', exact: true });
test('QA-DEF-1101: a screen whose part cannot come says so, the rest of the app goes on, and Try again opens it', async ({ page }) => {
  let down = true; await page.route(`**/${growth()}`, r => (down ? r.abort() : r.fallback()));
  await open(page); await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(page.getByText('We couldn’t load this', { exact: true })).toBeVisible();
  await tab(page, 'Today'); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-error')).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu', exact: true }).first().click(); await expect(tryAgain(page)).toBeVisible(); down = false; await tryAgain(page).click();
  await expect(page.getByTestId('v6-menu').getByText('Settings', { exact: true }).first()).toBeVisible();
});
test('QA-DEF-1101: a new version published while the app is open: Try again opens the new one, and the coach is still signed in', async ({ page }) => {
  let down = true; await page.route(`**/${growth()}`, r => (down ? r.abort() : r.fallback()));
  await open(page); await page.evaluate(() => { (window as any).__before = true; }); site.gone = true; down = false; await page.getByRole('button', { name: 'Menu', exact: true }).first().click();
  await expect(tryAgain(page)).toBeVisible(); expect(await page.evaluate(() => (window as any).__before)).toBe(true); // never by itself
  await tryAgain(page).click(); await expect(page.getByTestId('v6-today')).toBeVisible(); expect(await page.evaluate(() => (window as any).__before)).toBeUndefined();
});
test('QA-DEF-1101: a visitor whose page cannot be fetched is told, and Try again opens it', async ({ page }) => {
  let down = true; await page.route(/\/PublicPage-[0-9a-f]+\.js$/, r => (down ? r.abort() : r.fallback()));
  await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(tryAgain(page)).toBeVisible(); down = false; await tryAgain(page).click(); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
});
