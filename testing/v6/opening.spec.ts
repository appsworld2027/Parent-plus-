// V6-XSC-06 Opening (QA-DEF-13389, 13396): from the first frame the coach sees V6's own loading state and nothing else, whatever is being waited for: the app, its font, the sign-in,
// the academy, the first screen. Inside the app it is compared with the prototype's loading state.
import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype } from './compare';
import { SIZES, fits } from './classesFixture';
import { TOKEN, invited, shown } from './invitedBackend';
import { guestAnswers, openGuest } from './parent-support';
import { PHONE_OWN, SUBJECTS, button, openToday } from './w6-support';

const opening = (page: Page) => page.getByTestId('v6-opening');
/** From the next page load on, every read whose address ends in one of `ends` waits until `release`. */
async function holding(page: Page) {
  await page.addInitScript(() => {
    const w = window as any, next = w.fetch.bind(w); w.__go = []; w.__hold = JSON.parse(sessionStorage.getItem('__hold') ?? '[]');
    w.fetch = async (input: any, init: any) => { const path = new URL(String(input?.url ?? input), location.origin).pathname; if (w.__hold.some((h: string) => path.endsWith(h))) await new Promise<void>(r => w.__go.push(r)); return next(input, init); };
  });
}
const hold = (page: Page, ...ends: string[]) => page.evaluate(e => { (window as any).__hold = e; sessionStorage.setItem('__hold', JSON.stringify(e)); }, ends);
const release = (page: Page) => page.evaluate(() => { const w = window as any; w.__hold = []; sessionStorage.removeItem('__hold'); for (const go of w.__go.splice(0)) go(); });
async function signedIn(page: Page, options: Parameters<typeof backend>[1] = {}) {
  await backend(page, { academy: true, readyClass: true, ...options }); await holding(page); await page.goto('/');
  await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click();
}
/** Where the logo and the shining blocks stand. */
const places = (page: Page, root: string) => page.evaluate(sel => {
  const box = document.querySelector(sel)!, at = (e: Element) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); };
  const words = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let logo: number[] = []; for (let n = words.nextNode(); n; n = words.nextNode()) if (n.textContent === 'coach') { const r = document.createRange(); r.selectNode(n); const q = r.getBoundingClientRect(); logo = [Math.round(q.x), Math.round(q.y + q.height / 2)]; }
  return { logo, blocks: [...box.querySelectorAll('p,[data-testid=v6-loading]>*')].map(at) };
}, root);

test('before the app itself has arrived, the page already shows the opening, in the same place', async ({ page }, info) => {
  test.setTimeout(120_000); // as the first test it waits for a cold server to build the app
  await backend(page, { academy: false }); let go = () => {}; const script = new Promise<void>(r => { go = r; }), app = page.locator('#opening');
  await page.route(u => /\.(js|bundle|ttf|woff2)$/.test(u.pathname), async r => { await script; await r.continue(); });
  const cdp = await page.context().newCDPSession(page), shot = async (name: string) => writeFileSync(info.outputPath(name), Buffer.from((await cdp.send('Page.captureScreenshot')).data, 'base64')); // page.screenshot waits for the fonts held back here
  await page.goto('/', { waitUntil: 'commit' }); await expect(app).toBeVisible(); await shot('page.png'); const first = await places(page, '#opening');
  go(); await expect(page.getByTestId('v6-welcome')).toBeVisible({ timeout: 90_000 }); await expect(app).toHaveCount(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route(/\.(ttf|woff2)/, () => new Promise(() => undefined)); await page.goto('/', { waitUntil: 'commit' }); await expect(opening(page)).toBeVisible(); await shot('app.png'); const second = await places(page, '[data-testid=v6-opening]');
  expect(first.blocks).toHaveLength(4); expect(second.blocks).toEqual(first.blocks); expect(Math.abs(second.logo[1] - first.logo[1])).toBeLessThanOrEqual(1); expect(second.logo[0]).toBe(first.logo[0]);
  await expect(page.getByTestId('v6-bottombar')).toHaveCount(0); // nobody has signed in yet: no bell, menu or tabs
});
test('a parent page and a wide screen do not start with the coach’s opening', async ({ page }) => {
  await page.route(u => /\.(js|bundle)$/.test(u.pathname), r => r.abort());
  for (const path of ['/parent', '/parent/signup', '/auth/callback?module=parent', '/c/ananya-drawing']) { await page.goto(path); await expect(page.locator('#opening'), path).toBeHidden(); }
  await page.goto('/'); await expect(page.locator('#opening')).toBeVisible(); await page.setViewportSize({ width: 1200, height: 900 }); await expect(page.locator('#opening')).toBeHidden();
});
test('a coach’s public page, opened while the font is on its way: the dark ground only, never the coach app’s opening; then the page (QA-DEF-13509)', async ({ page }) => {
  let give = () => {}; const font = new Promise<void>(r => { give = r; }); await page.route(/\.(ttf|woff2)/, async r => { await font; await r.continue(); });
  await page.addInitScript(() => { const w = window as any; w.__seen = []; const look = () => { if (document.querySelector('[data-testid=v6-opening],#root [data-testid=v6-topbar]')) w.__seen.push('coach opening'); const words = document.getElementById('root')?.innerText.trim(); if (words && !document.querySelector('[data-testid=v6-par_open]')) w.__seen.push(words); requestAnimationFrame(look); }; look(); });
  await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(page.getByTestId('prototype-phone')).toBeAttached({ timeout: 20_000 }); await page.waitForTimeout(600);
  await expect(page.getByTestId('v6-opening')).toHaveCount(0); await expect(page.getByTestId('v6-loading')).toHaveCount(0); expect(await page.locator('#prototype-parent-stage').evaluate(e => [(e as HTMLElement).innerText.trim(), getComputedStyle(e.querySelector('[data-testid=public-ground]')!).backgroundColor])).toEqual(['', 'rgb(11, 19, 32)']);
  give(); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme'); expect(await page.evaluate(() => [...new Set((window as any).__seen)])).toEqual([]);
});
test('a signed-in coach: one picture from the first frame to Today; no ring, no earlier logo, no empty screen, nothing moves', async ({ page }) => {
  await signedIn(page); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  // Every frame of the next opening is looked at, with each thing it waits for held for a moment.
  await page.addInitScript(() => {
    const w = window as any, next = w.fetch.bind(w); w.fetch = async (i: any, o: any) => { await new Promise(r => setTimeout(r, 120)); return next(i, o); }; w.__frames = [];
    const look = () => {
      const root = document.getElementById('root'); if (root) {
        const el = root.querySelector('#opening') ?? root.querySelector('[data-testid^=v6-]'), blocks = [...root.querySelectorAll('#opening p,[data-testid=v6-loading]>*')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(' ');
        const now = [el?.id === 'opening' ? 'page' : el?.getAttribute('data-testid') ?? 'EMPTY', blocks, [...root.querySelectorAll('[role=progressbar]')].filter(e => e.getAttribute('data-testid') !== 'v6-loading' && !document.querySelector('[data-testid=v6-today]')).length ? 'RING' : ''].join('|');
        if (w.__frames.at(-1) !== now) w.__frames.push(now);
      }
      requestAnimationFrame(look);
    }; look();
  });
  await page.reload(); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  const frames: string[] = await page.evaluate(() => (window as any).__frames), seen = [...new Set(frames.map(f => f.split('|')[0]))], blocks = new Set(frames.map(f => f.split('|')[1]).filter(Boolean));
  expect(seen, frames.join('\n')).toEqual(['page', 'v6-opening', 'v6-today']); expect(frames.filter(f => f.endsWith('RING'))).toEqual([]); expect([...blocks]).toHaveLength(1);
});
for (const [name, ...ends] of [['the academy', '/academies'], ['the first screen', '/coach_onboarding_get', '/coach_home_ready']] as const) test(`waiting for ${name} is the opening`, async ({ page }) => {
  await signedIn(page); await expect(page.getByTestId('v6-today')).toBeVisible(); await hold(page, ...ends); await page.reload(); await expect(opening(page)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(1); await expect(page.getByRole('progressbar')).toHaveCount(1);
  await expect(page.getByTestId('v6-bottombar')).toHaveCount(name === 'the academy' ? 0 : 1); await release(page); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('inside the app it is V6’s loading state, and its bars take no tap and no focus', async ({ page, browser }, info) => {
  await openToday(page, SUBJECTS[0]); await holding(page); await hold(page, '/coach_onboarding_get', '/coach_home_ready'); await page.reload(); await expect(opening(page)).toBeVisible(); await expect(page.getByTestId('v6-bottombar')).toBeVisible();
  const v6 = await prototype(browser, 'today', { state: "S.exp='drawing';S.theme=0;S.pal=0;setStage(7);S.sim='loading'" }); await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  // Asked before the comparison: `measure` asks what lies on top of each word, and a browser answers nothing for a part that takes no tap.
  await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid=v6-opening]'))).toBe(false); await expect(button(page, 'Menu')).toHaveCount(0); await expect(page.locator('[inert]')).toHaveCount(2);
  await page.evaluate(() => document.querySelectorAll('[inert]').forEach(e => { e.removeAttribute('inert'); (e as HTMLElement).style.pointerEvents = 'auto'; }));
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-opening]'), PHONE_OWN)).toEqual([]);
});
test('a new coach and an invited coach meet the same opening, never a ring', async ({ page }) => {
  await signedIn(page, { academy: false }); await expect(page.getByTestId('v6-profile')).toBeVisible(); await hold(page, '/my_academy_links'); await page.reload(); await expect(opening(page)).toBeVisible(); await expect(page.getByRole('progressbar')).toHaveCount(1); await release(page); await expect(page.getByTestId('v6-profile')).toBeVisible();
});
test('an invitation is checked under the same opening', async ({ page }) => {
  await invited(page); await shown(page, 'v6-invite'); expect(TOKEN).toHaveLength(64); await holding(page); await hold(page, '/v6_invite_state'); await page.reload(); await expect(opening(page)).toBeVisible(); await expect(page.getByRole('progressbar')).toHaveCount(1); await release(page); await shown(page, 'v6-invite');
});
for (const [size, width] of SIZES) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openToday(page, SUBJECTS[0], { size: size as 'S' }); await holding(page); await hold(page, '/coach_onboarding_get', '/coach_home_ready'); await page.reload(); await expect(opening(page)).toBeVisible(); await expect(page.getByTestId('v6-bottombar')).toBeVisible(); await fits(page, 'opening', width);
});
