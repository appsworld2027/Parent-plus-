// V6-XSC-06 Opening. V6 does not draw it, so there is no picture to compare with: it stands on the sign-in pages' frame and is measured
// against Create account in the same browser (account.spec.ts compares that one with the prototype). The backend's answers are held here.
import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { measure } from './compare';
import { SIZES, fits } from './classesFixture';
import { reach } from './reach';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** `hold`: ends of addresses that do not answer until `release` is called. */
async function start(page: Page, options: Parameters<typeof backend>[1] = {}, size = 'M') {
  await backend(page, { academy: true, readyClass: true, ...options });
  await page.addInitScript(text => {
    const next = window.fetch.bind(window), w = window as any; w.__hold = []; w.__go = [];
    window.fetch = async (input, init) => {
      const path = new URL(String(input instanceof Request ? input.url : input), location.origin).pathname;
      if (path.endsWith('/coach_look')) return new Response(JSON.stringify({ size_id: `size:${text}` }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      if (w.__hold.some((h: string) => path.endsWith(h))) await new Promise<void>(r => w.__go.push(r));
      return next(input, init);
    };
  }, size);
}
const hold = (page: Page, ...paths: string[]) => page.evaluate(p => { (window as any).__hold = p; }, paths);
const release = (page: Page) => page.evaluate(() => { const w = window as any; w.__hold = []; for (const go of w.__go.splice(0)) go(); });
async function signIn(page: Page, before: () => Promise<unknown> = async () => undefined) {
  await page.goto('/'); await before(); await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
}
const opening = (page: Page) => page.getByTestId('v6-opening-classes');
const quiet = async (page: Page) => { await page.mouse.move(0, 0); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 8000 }); };
/** Where the logo, the page's name and the loading part stand. */
const places = async (page: Page) => {
  /* `div[…]`: words only. A photograph waits for the fonts this test holds back. */ const words = (await measure(page, 'div[data-testid=v6-opening-classes]')).filter(i => i.kind === 'text' && i.text !== 'Contact support'), box = (await page.getByTestId('v6-loading').boundingBox())!;
  return { logo: words.filter(i => ['coach', 'plus.'].includes(i.text)).map(i => [Math.round(i.y), i.size, i.weight, i.color]), name: words.filter(i => !['coach', 'plus.'].includes(i.text)).map(i => [Math.round(i.y), i.size, i.weight, i.color]), loading: [Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)] };
};
const model = async (page: Page) => { await page.goto('/'); await button(page, 'Get started').click(); await page.mouse.move(0, 0); return measure(page, '[data-testid=v6-account]'); };

test('Opening: the app, the sign-in and the first screen are waited for on one page, and nothing moves', async ({ page }, info) => {
  test.setTimeout(120_000); // the first test of a run also waits for the server to build the app
  await start(page); let go = () => {}; const fonts = new Promise<void>(r => { go = r; });
  const cdp = await page.context().newCDPSession(page), shot = async (path: string) => writeFileSync(path, Buffer.from((await cdp.send('Page.captureScreenshot')).data, 'base64')); // page.screenshot waits for the fonts this test holds back
  await page.route(/\.ttf/, async route => { await fonts; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' }); await expect(page.getByText('Loading Coach Plus…', { exact: true })).toBeVisible({ timeout: 90_000 }); await expect(opening(page)).toBeVisible(); await shot(info.outputPath('1-start.png')); const first = await places(page); go();
  await button(page, 'I already have an account').waitFor(); await signIn(page, () => hold(page, '/academies')); await expect(page.getByText('Opening your classes…', { exact: true })).toBeVisible(); await quiet(page); await page.screenshot({ path: info.outputPath('2-account.png') }); const second = await places(page);
  await hold(page, '/coach_onboarding_get', '/coach_home_ready'); await page.evaluate(() => { for (const g of (window as any).__go.splice(0)) g(); }); await expect(page.getByTestId('support-link')).toHaveCount(0); await expect(opening(page)).toBeVisible(); await page.screenshot({ path: info.outputPath('3-first-screen.png') }); const third = await places(page);
  expect(second).toEqual(third); // the first page is drawn before the app's own font has arrived, so its words are measured in another font: only their place on the page is compared, within the difference of the two fonts
  expect(first.loading).toEqual(second.loading); expect(first.logo.map(l => l.slice(1))).toEqual(second.logo.map(l => l.slice(1))); for (const [a, b] of [[first.logo[0][0], second.logo[0][0]], [first.name[0][0], second.name[0][0]]] as [number, number][]) expect(Math.abs(a - b)).toBeLessThanOrEqual(3);
  await release(page); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('Opening is drawn with the parts of Create account', async ({ page }) => {
  await start(page); const want = await model(page), of = (items: typeof want, text: string) => { const i = items.find(x => x.kind === 'text' && x.text === text)!; return [i.x, i.y, i.size, i.weight, i.color]; };
  await signIn(page, () => hold(page, '/academies')); await expect(opening(page)).toBeVisible(); const open = await measure(page, '[data-testid=v6-opening-classes]');
  for (const w of ['coach', 'plus.']) expect(of(open, w)).toEqual(of(want, w)); const name = of(open, 'Opening your classes…'), model1 = of(want, 'Create your account'); expect(name.slice(1)).toEqual(model1.slice(1));
  await expect(page.getByTestId('workspace-scroll')).toHaveCount(0);
});
for (const [size, width] of [...SIZES, ['S', 320], ['S', 430], ['L', 430], ['M', 390]] as const) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 812 }); await start(page, {}, size); await signIn(page, () => hold(page, '/academies')); await expect(opening(page)).toBeVisible(); await quiet(page); await fits(page, 'opening-classes', width); const mail = await reach(page.getByTestId('support-link')); expect(Math.min(mail.w, mail.h)).toBeGreaterThanOrEqual(44); await page.screenshot({ path: info.outputPath('opening.png') });
});
