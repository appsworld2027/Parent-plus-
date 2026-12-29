// The picture check (pixels.ts): it must see what words and positions cannot show: gradients, shadows, backgrounds, glow, blur, faded areas and wrong pictures.
// Each sabotage is one change to a second copy of the locked prototype. An untouched copy, and one that differs only within the 2 points compare.ts allows, must pass.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { differences, measure, prototype } from './compare';

type Made = { route?: string; css?: string; run?: () => void };
const STATE = "S.exp='drawing';S.theme=0;S.pal=0;setStage(7)";
const copy = async (browser: Browser, route: string, { css, run }: Made = {}): Promise<Page> => {
  const page = await prototype(browser, route, { state: STATE });
  // Two copies are opened a moment apart: the time left until class would differ by a second.
  await page.evaluate(() => document.querySelectorAll('[data-cd]').forEach(e => { e.textContent = '2 h 10 m 00 s'; }));
  if (css) await page.addStyleTag({ content: css });
  if (run) await page.evaluate(run);
  return page;
};
async function check(browser: Browser, { route = 'today', ...made }: Made): Promise<string[]> {
  const [a, b] = await Promise.all([copy(browser, route), copy(browser, route, made)]);
  const [want, got] = await Promise.all([measure(a, '#p1'), measure(b, '#p1')]);
  await Promise.all([a.close(), b.close()]);
  return differences(want, got).filter(d => d.startsWith('picture'));
}
test.describe.configure({ mode: 'parallel' });

for (const [what, made] of [
  ['an untouched copy', {}],
  ['an untouched copy of a long screen', { route: 'share' }],
  ['an untouched copy of the parent page', { route: 'par_open' }],
  ['everything one point further down' /* not on Today: there a card ends right above Record, which hides where it goes on */, { route: 'classes', css: '#p1 .scr{padding-top:7px!important}' }],
  ['words drawn smoother', { css: '#p1{-webkit-font-smoothing:none!important;text-rendering:geometricPrecision}' }],
] as [string, Made][]) test(`passes: ${what}`, async ({ browser }) => { expect(await check(browser, made)).toEqual([]); });

for (const [what, made] of [
  ['the glow behind the page has another colour', { css: '#p1{--bgt:#143a3f!important}' }],
  ['the glow behind the page is missing', { css: '#p1{background:var(--bgb,#08121c)!important}' }],
  ['the page background is a little lighter', { css: '#p1{--bgb:#101925!important}' }],
  ['a card is flat instead of a gradient', { css: '#p1 .c.road{background:var(--r1)!important}' }],
  ['a gradient runs the other way', { css: '#p1 .c.road{background:linear-gradient(280deg,var(--r1) 0,var(--r1) 45%,var(--r2) 100%)!important}' }],
  ['a shadow is missing', { css: '#p1 .pf{box-shadow:none!important}' }],
  ['the thin line around a card is missing', { css: '#p1 .hero{border-color:transparent!important}' }],
  ['a whole area is faded', { css: '#p1 .tl{opacity:.8}' }],
  ['the bottom bar is see-through', { css: '#p1 .nav{background:transparent!important}' }],
  ['the accent of the next-class band is another palette', { css: '#p1 .nxc{background:#ffd9b8!important}' }],
  ['corners are square', { css: '#p1 .nxc{border-radius:0!important}' }],
  ['the week picture does not fade into its band', { css: '#p1 .rm{-webkit-mask-image:none!important;mask-image:none!important}' }],
  ['the picture is another week', { run: () => { const all = document.querySelectorAll('#p1 .rm .s'); all[0].innerHTML = all[2].innerHTML; } }],
  ['the character is gone', { run: () => { document.querySelectorAll<HTMLElement>('#p1 .pf > *').forEach(e => { e.style.visibility = 'hidden'; }); document.querySelectorAll<HTMLElement>('#p1 .pf').forEach(e => { e.style.backgroundImage = 'none'; }); } }],
  ['a fault far below the fold', { route: 'share', run: () => { const all = document.querySelectorAll<HTMLElement>('#p1 .scr > *'); all[all.length - 1].style.background = '#7a3563'; } }],
] as [string, Made][]) test(`catches: ${what}`, async ({ browser }) => { expect((await check(browser, made)).join('\n')).toContain('picture'); });

test('a shadow under words is compared too', async ({ page }) => {
  const words = (shadow: string) => `<div id="r" style="width:200px;height:60px"><p style="color:#fff;font-size:20px;text-shadow:${shadow}">Teach</p></div>`;
  await page.setContent(words('0 2px 18px rgba(0,0,0,.55)')); const want = await measure(page, '#r');
  await page.setContent(words('none')); expect(differences(want, await measure(page, '#r')).join()).toContain('"Teach" shadow');
});
test('a control a decision added is left out of the photograph only when it is named, and only where it stands', async ({ browser }) => {
  const add = () => { const b = document.createElement('button'); b.textContent = 'Remove'; b.style.cssText = 'position:absolute;left:200px;top:600px;width:80px;height:34px;background:#8fe3c4;z-index:9'; document.querySelector('#p1')!.append(b); };
  const [a, b, c] = await Promise.all([copy(browser, 'today'), copy(browser, 'today', { run: add }), copy(browser, 'today', { run: add, css: '#p1 .pf{box-shadow:none!important}' })]);
  const [want, got, broken] = [await measure(a, '#p1'), await measure(b, '#p1'), await measure(c, '#p1')];
  expect(differences(want, got).join()).toContain('picture'); expect(differences(want, got, [], 'Remove')).toEqual([]);
  expect(differences(want, broken, [], 'Remove').join()).toContain('picture');
});
/** A screen that scrolls by `over` points, on a phone of its own. */
async function scrolls(page: Page, over: number) { await page.setViewportSize({ width: 390, height: 812 }); await page.setContent(`<body style="margin:0;background:#08121c"><div data-testid="v6-x"><div style="height:100vh;overflow:auto"><div style="height:${812 + over}px">A word</div></div></div>`); return measure(page, '[data-testid=v6-x]'); }
/** The unsteady schedule.spec.ts:14, "V6 is 390 by 816, the app 390 by 822": the app's 818 had been taken at the height of an earlier photograph of 822, and V6's 816 was then too far from it. */
test('a photograph takes its height from the one it is compared with, never from an earlier one', async ({ page, browser }) => {
  const v6 = await browser.newPage(), compared = async () => { const app = await scrolls(page, 6); return differences(await scrolls(v6, 4), app); };
  await scrolls(page, 10); await scrolls(v6, 10); expect(await compared(), 'after another comparison').toEqual([]);
  await scrolls(page, 10); expect(await compared(), 'after a photograph that was compared with nothing').toEqual([]); await v6.close();
});
