// V6.5 on every screen (CHG-27, 28; V6-R-72, 73): one title bar, and the main button in sight without scrolling from 320 to 430 wide, at the phone's 200 percent text and with the keyboard open.
// The look of both at 390 is compared with the prototype by each screen's own spec.
import { expect, test, type Page } from '@playwright/test';
import { SCREENS, reached } from './w7/a11y-kit';

/** Every word twice as big, as the phone's own setting does; the browser cannot take that setting (access.big-text.spec.ts). */
const twice = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || /INPUT|TEXTAREA/.test(e.tagName)).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * 2}px`, 'important'); } });
/** What is wrong with the main button and the bar as the screen stands now. Nothing: []. */
const wrong = (page: Page, floor = 0) => page.evaluate(floor => {
  const low = innerHeight - floor, out: string[] = [], bodies = [...document.querySelectorAll<HTMLElement>('[data-testid=v6-body]')], body = bodies[bodies.length - 1], main = [...document.querySelectorAll<HTMLElement>('[data-v6main]')].pop(), bar = document.querySelector<HTMLElement>('[data-testid=v6-dock]');
  if (body?.scrollTop) out.push(`scrolled ${body.scrollTop}`);
  if (main) { const r = main.getBoundingClientRect(), name = main.textContent, x = r.x + r.width / 2; if (r.top < 0 || r.bottom > low + 0.5) out.push(`"${name}" out of sight: ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${low}`);
    for (const y of [r.top + 3, r.bottom - 3]) { const top = document.elementFromPoint(x, y); if (!top || !main.contains(top)) out.push(`"${name}" covered at ${Math.round(y)} by ${top?.getAttribute('data-testid') ?? top?.tagName}`); }
    if (r.left < 0 || r.right > innerWidth) out.push(`"${name}" wider than the phone`); }
  if (bar && body && [...body.querySelectorAll('*')].some(e => getComputedStyle(e).backdropFilter !== 'none')) out.push('a card blurs beside the bar: a browser that draws only a part again puts the button of the picture before into it, a blue haze'); // GitHub, 26 Dec 2026
  if (bar && body) { const b = bar.getBoundingClientRect(), s = body.getBoundingClientRect(); if (s.bottom > b.top + 0.5) out.push('the screen goes on under the bar'); if (s.height < 95) out.push(`only ${Math.round(s.height)} left of the screen`); }
  return out;
}, floor);
/** The screens V6 gives a full-width main button of their own, and the ones without a title bar. Asked, so that a lost mark cannot make every test pass. */
const MAIN = ['profile', 'academy', 'b_review', 'build', 'personalise', 'invite', 'role', 'assigned', 'plan', 'prep', 'try', 'class', 'attendance', 'students', 'addstudents', 'student', 'feedback', 'review', 'sent', 'kit', 'card', 'qr', 'wa', 'brochure', 'creative', 'page', 'par_faq', 'par_enq'], NO_TITLE = ['today', 'classes', 'students', 'feedback', 'sent', 'par_open'];
const settled = (page: Page) => page.waitForTimeout(150);
const HEIGHT: Record<number, number> = { 320: 568, 360: 640, 390: 812, 430: 932 };

for (const [n, id, open] of SCREENS) if (!['welcome', 'account', 'verify'].includes(id)) test(`screen ${n} ${id}: one title bar, and the main button in sight at 320, 360, 390 and 430`, async ({ page }) => {
  test.setTimeout(60_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, {}); await reached(page, id); await page.evaluate(() => document.fonts.ready);
  if (MAIN.includes(id)) await expect(page.locator('[data-v6main]').last()).toBeVisible(); await expect(page.getByTestId('v6-title')).toHaveCount(NO_TITLE.includes(id) ? 0 : 1);
  const all: Record<string, unknown> = {};
  for (const width of [390, 320, 360, 430]) { await page.setViewportSize({ width, height: HEIGHT[width] }); await settled(page); const w = await wrong(page); if (w.length) all[width] = w;
    const bar = page.getByTestId('v6-title').last(); if (await bar.count()) { const h = await bar.evaluate(e => ({ high: Math.round((e.getBoundingClientRect().height - 28.8) * 10) / 10, lines: [...e.querySelectorAll<HTMLElement>('[data-v6line]')].map(t => ({ rows: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)), size: parseFloat(getComputedStyle(t).fontSize) })) }));
      if (h.high !== 60) all[`title ${width}`] = h; if (h.lines.some((l, i) => l.rows > 1 /* 0: the menu keeps an empty line while it reads the kind of coach */ || l.size > [20, 12][i] || l.size < [15, 10.5][i])) all[`words ${width}`] = h; } }
  expect(all).toEqual({});
});
for (const [n, id, open] of SCREENS) if (['b_review', 'build', 'profprev', 'personalise', 'feedback', 'review', 'plan', 'class', 'attendance', 'par_enq', 'addstudents', 'assigned'].includes(id)) test(`screen ${n} ${id}: the main button is in sight with 200 percent text at 390 and at 320`, async ({ page }) => {
  test.setTimeout(60_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, {}); await reached(page, id); await expect(page.getByTestId('v6-toast')).toHaveCount(0); // a short message stands over the page for 2.3 s, as in V6
  const all: Record<string, unknown> = {}; await twice(page);
  for (const width of [390, 320]) { await page.setViewportSize({ width, height: 812 }); await settled(page); const w = await wrong(page); if (w.length) all[width] = w; }
  expect(all).toEqual({});
});
const opener = (id: string) => SCREENS.find(x => x[1] === id)![2];
test('Make it yours: Continue stands in the bar, the screen scrolls behind it, the button works, and a message stands above it', async ({ page }) => {
  await opener('personalise')(page, {}); await reached(page, 'personalise'); const bar = page.getByTestId('v6-dock'), go = page.getByRole('button', { name: 'Continue to Home', exact: true });
  await expect(go).toHaveCount(1); expect(await bar.evaluate(e => Math.round(e.getBoundingClientRect().height))).toBe(75);
  await page.getByTestId('v6-body').last().evaluate(e => { e.scrollTop = e.scrollHeight; }); await expect(go).toBeInViewport({ ratio: 1 }); await expect(page.getByText('Reset to the original look')).toBeInViewport({ ratio: 1 });
  await go.click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('the button keeps the keyboard when it moves into the bar, and comes back out of it', async ({ page }) => {
  await opener('attendance')(page, {}); await reached(page, 'attendance'); const done = page.locator('[data-v6main]'), name = (await done.textContent())!;
  await page.setViewportSize({ width: 390, height: 1200 }); await settled(page); await expect(page.getByTestId('v6-dock')).toHaveCount(0); await done.focus();
  await page.setViewportSize({ width: 390, height: 420 }); await settled(page); await expect(page.getByTestId('v6-dock')).toHaveCount(1); await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
  await page.setViewportSize({ width: 390, height: 1200 }); await settled(page); await expect(page.getByTestId('v6-dock')).toHaveCount(0); await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
});
test('with the keyboard open the bar stands above it and the menu below', async ({ page }) => {
  await page.addInitScript(() => { const real = window.visualViewport!, fake = new EventTarget() as any; let high: number | null = null; Object.defineProperties(fake, { height: { get: () => high ?? real.height }, width: { get: () => real.width }, offsetTop: { get: () => 0 }, scale: { get: () => 1 } });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: fake }); (window as any).__keyboard = (h: number) => { high = h ? innerHeight - h : null; fake.dispatchEvent(new Event('resize')); }; });
  await opener('feedback')(page, {}); await reached(page, 'feedback'); await page.setViewportSize({ width: 390, height: 812 }); await settled(page);
  await page.evaluate(() => (window as any).__keyboard(300)); await settled(page); expect(await wrong(page, 300)).toEqual([]);
  await page.evaluate(() => (window as any).__keyboard(0)); await settled(page); expect(await wrong(page)).toEqual([]);
});
/** Each word of the title and its line, and on how many lines it stands: more than one is a word in pieces. */
const inPieces = (page: Page) => page.getByTestId('v6-title').last().evaluate(bar => { const out: string[] = []; for (const line of bar.querySelectorAll<HTMLElement>('[data-v6line]')) { if (line.scrollWidth > line.clientWidth + 1) out.push(`cut: ${line.textContent}`);
  const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of n.textContent!.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) out.push(`in pieces: ${m[0]}`); } } return out; });
for (const id of ['library', 'personalise', 'profprev']) test(`${id}: with 200 percent text the title stands whole at 320, the buttons under it, also after the width changes (QA-DEF-15005)`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 320, height: 812 }); await opener(id)(page, {}); await reached(page, id); await twice(page); await settled(page); await expect.poll(() => inPieces(page)).toEqual([]);
  const skip = page.getByTestId('v6-title').last().getByRole('button', { name: /Skip/ }); await expect(skip).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 360, height: 812 }); await settled(page); await expect.poll(() => inPieces(page)).toEqual([]);
});
