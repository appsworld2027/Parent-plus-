// V6-SCR-39 Your page, V6-SCR-55 Page published, V6-SCR-56 Share your page: compared with the locked prototype in all four subjects; no word is cut at any phone width.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, compare, cutOff, go, open, likeSafari, slowly } from './identityFixture';

for (const who of SUBJECTS) for (const live of [false, true]) test(`Your page, ${live ? 'live' : 'draft'}, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live }); await go(page, 'page');
  if (live) await expect(page.getByText(/^Added to your page: /)).toBeVisible(); // it comes a moment after the page; without this "gone" was true before it had come, and it stood in the picture
  await page.addStyleTag({ content: '[data-testid=v6-correct-row]{display:none!important}' }); // the one row V6 does not draw, below the page (05-DECISIONS section 23); page-correct.spec.ts
  await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'page', n => info.outputPath(n), live)).toEqual([]);
});
for (const who of SUBJECTS) test(`Page published, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who); await go(page, 'published'); expect(await compare(page, browser, who, 'published', n => info.outputPath(n), true)).toEqual([]);
});
for (const who of SUBJECTS) test(`Share your page, ${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live: true }); await go(page, 'pubshare'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'pubshare', n => info.outputPath(n), true)).toEqual([]);
});
for (const who of SUBJECTS) test(`the coach looks at Ask & learn, ${who.id}: matches V6, with the coach’s menu (CHG-22)`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live: true }); await go(page, 'par_faq'); await expect(page.getByTestId('v6-bottombar')).toBeVisible(); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); expect(await compare(page, browser, who, 'par_faq', n => info.outputPath(n), true)).toEqual([]);
});
for (const width of [320, 360, 430]) for (const screen of ['page', 'published', 'pubshare'] as const) test(`${screen}: nothing is cut off at ${width} wide`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { live: screen === 'pubshare' }); await go(page, screen); expect(await cutOff(page, screen)).toEqual([]);
});
for (const [width, height] of [[320, 568], [360, 640], [390, 812]]) for (const live of [false, true]) test(`Your page at ${width} x ${height}, ${live ? 'live' : 'draft'}: its buttons are free of the menu without scrolling, and the page above them can be read (QA-DEF-15050)`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height }); await open(page, SUBJECTS[0], { live }); await go(page, 'page'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); await page.waitForTimeout(300);
  const menu = (await page.getByTestId('v6-bottombar').boundingBox())!.y; for (const name of live ? ['Unpublish', 'Share'] : ['Publish my page']) { const b = button(page, name).last(), r = (await b.boundingBox())!; expect(r.y + r.height, name).toBeLessThanOrEqual(menu); expect(await b.evaluate(e => { const q = e.getBoundingClientRect(); return [q.top + 3, q.bottom - 3].every(y => e.contains(document.elementFromPoint(q.left + q.width / 2, y))); }), name).toBe(true); }
  expect(await page.getByTestId('v6-body').last().evaluate(e => e.scrollTop)).toBe(0); expect(await readable(page)).toBeGreaterThanOrEqual(200);
});
test('Your page at 320 x 568, live: measured before the bar has said how high it is, the page still ends over the menu (QA-DEF-15050)', async ({ page }) => {
  // Which of the two comes first was chance (3 of 20 runs, 29 Dec 2026). Here the bar's answer always comes late.
  await page.addInitScript(() => { const Real = window.ResizeObserver; window.ResizeObserver = class extends Real { constructor(tell: ResizeObserverCallback) { super((all, me) => { const bar = (e: ResizeObserverEntry) => e.target.lastElementChild?.getAttribute('data-testid') === 'v6-publish-bar', now = all.filter(e => !bar(e)), later = all.filter(bar); if (now.length) tell(now, me); if (later.length) setTimeout(() => tell(later, me), 600); }); } }; });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 320, height: 568 }); await open(page, SUBJECTS[0], { live: true }); await go(page, 'page');
  const end = async () => { const r = (await button(page, 'Unpublish').last().boundingBox())!; return r.y + r.height; }, menu = (await page.getByTestId('v6-bottombar').boundingBox())!.y;
  expect(await end(), 'before the bar has answered').toBeGreaterThan(menu); await expect.poll(end).toBeLessThanOrEqual(menu); await page.waitForTimeout(300); expect(await end()).toBeLessThanOrEqual(menu);
});
test('publish, celebrate, share, and Back returns to Your page; the coach’s own view counts no visit', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'published'); await expect(page.getByTestId('v6-bottombar')).toHaveCount(0); await expect(page.getByTestId('v6-pubshare')).toBeVisible({ timeout: 9000 });
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-page')).toContainText('Your page is live'); expect((await calls(page)).filter(c => /event|enquiry/.test(c.name))).toEqual([]);
});
/** The phone's own text size at 200 percent, as access.big-text.spec.ts makes it: the browser cannot take the phone's setting. */
const twice = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * 2}px`, 'important'); } });
/** Words that go on in the next line in the middle of a word. */
const broken = (page: Page) => page.getByTestId('v6-body').last().evaluate(root => { const bad: string[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { if (n.parentElement!.closest('[aria-hidden=true]') || /\/c\//.test(n.textContent!)) continue; // an address may go on anywhere
  for (const m of n.textContent!.matchAll(/[\p{L}’]+/gu)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size > 1) bad.push(m[0]); } } return bad; });
/** A finger that moves up from the middle of `at`: real touches, so it also notices where a finger is not listened to. */
const swipe = async (page: Page, at: ReturnType<Page['locator']>) => {
  const b = (await at.boundingBox())!, cdp = await page.context().newCDPSession(page), x = Math.round(b.x + b.width / 2), y = Math.round(b.y + Math.min(b.height / 2, 60)), touch = (type: string, by?: number) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: by === undefined ? [] : [{ x, y: y - by }] });
  await touch('touchStart', 0); for (let i = 1; i <= 10; i++) { await touch('touchMove', i * 12); await page.waitForTimeout(16); } await touch('touchEnd'); await page.waitForTimeout(500); await cdp.detach();
};
/** How far everything around the page's words has been scrolled. */
const scrolled = (page: Page) => page.getByTestId('v6-page-panel').evaluate(e => { let sum = 0; for (let h: Element | null = e; h; h = h.parentElement) sum += h.scrollTop; return sum; });
for (const big of [false, true]) test(`a finger scrolls Your page, ${big ? 'very large' : 'normal'} text: over the page and over the enquiry card`, async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: big ? 812 : 560 } })).newPage(); await open(page, SUBJECTS[0]); await go(page, 'page'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 });
  await expect(page.getByTestId('v6-correct-row')).toBeVisible(); // the screen has measured itself: words that grow in that very moment leave the page a lower window, and 'About' lies under its edge
  if (big) { await twice(page); await page.waitForTimeout(400); }
  await swipe(page, button(page, 'About')); const one = await scrolled(page); expect(one).toBeGreaterThan(20); await page.getByTestId('v6-enquire-card').scrollIntoViewIfNeeded();
  await page.getByTestId('v6-body').last().evaluate(e => { e.scrollTop = 0; }); const two = await scrolled(page); for (let i = 0; i < 2; i++) await swipe(page, page.getByTestId('v6-enquire-card')); /* a browser keeps one gesture on the part it began with, even for a last point */ expect(await scrolled(page), 'the screen goes on under a finger on the card').toBeGreaterThan(two + 20); await page.context().close();
});
/** How much of the page a coach or parent sees at once, and whether the ways to reach the coach can be scrolled to. */
const readable = async (page: Page) => {
  const tabs = page.getByTestId('v6-page-panel'), seen = await tabs.evaluate(e => { let h: Element | null = e; while (h && !(/auto|scroll/.test(getComputedStyle(h).overflowY) && h.scrollHeight > h.clientHeight + 1)) h = h.parentElement; return h ? h.clientHeight : window.innerHeight; });
  await button(page, 'FAQ').scrollIntoViewIfNeeded(); await expect(button(page, 'FAQ')).toBeInViewport({ ratio: 0.9 }); const ask = button(page, 'Ask a question'); await ask.scrollIntoViewIfNeeded(); await expect(ask).toBeInViewport({ ratio: 0.9 }); return seen;
};
for (const width of [320, 390]) for (const live of [false, true]) test(`Your page at 200 percent text, ${width} wide, ${live ? 'live' : 'draft'}: the page can be read, and everything reached (QA-DEF-15004)`, async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[0], { live }); await go(page, 'page'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); await twice(page); await page.waitForTimeout(400); expect(await broken(page)).toEqual([]); await page.screenshot({ path: info.outputPath('twice.png') });
  expect(await readable(page)).toBeGreaterThanOrEqual(200); const last = button(page, live ? 'Unpublish' : 'Publish my page'); await last.scrollIntoViewIfNeeded(); await expect(last).toBeInViewport({ ratio: 0.9 }); await page.screenshot({ path: info.outputPath('end.png') });
});
for (const width of [320, 390]) test(`Share your page at 200 percent text, ${width} wide: the names of the three apps are whole (QA-DEF-15005)`, async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[0], { live: true }); await go(page, 'pubshare'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); await twice(page); await page.waitForTimeout(300); expect(await broken(page)).toEqual([]); await page.screenshot({ path: info.outputPath('twice.png'), fullPage: true });
  for (const app of ['WhatsApp', 'Instagram', 'Facebook']) expect(await page.getByRole('button', { name: `Share on ${app}`, exact: true }).evaluate((e, app) => { const word = [...e.querySelectorAll<HTMLElement>('*')].filter(x => !x.children.length && x.textContent === app).at(-1)!, a = word.getBoundingClientRect(), b = e.getBoundingClientRect(); return word.scrollWidth <= word.clientWidth + 1 && a.left >= b.left && a.right <= b.right && b.right <= innerWidth; }, app), app).toBe(true);
});
test('closed on another phone while Share your page stood open: WhatsApp gets no link, and the coach is told (QA-DEF-15003)', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'pubshare');
  await page.evaluate(() => { const w = window as any, next = window.fetch.bind(window); w.__tabs = []; w.open = (u: string) => { const tab = { first: u, opener: 1, closed: false, location: { href: '' }, close() { this.closed = true; } }; w.__tabs.push(tab); return tab; }; window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).includes('/rpc/public_coach_page_v2') && w.__closed ? new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } }) : next(i, o)); });
  await button(page, 'Share on WhatsApp').click(); await expect.poll(() => page.evaluate(() => (window as any).__tabs[0]?.location.href)).toMatch(/^https:\/\/wa\.me\/\?text=.*ananya-drawing$/);
  await page.evaluate(() => { (window as any).__closed = true; }); await button(page, 'Share on WhatsApp').click(); await expect(page.getByText('Publish your page to get a link to share.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-page')).toBeVisible();
  expect(await page.evaluate(() => { const t = (window as any).__tabs[1]; return [t.first, t.location.href, t.closed]; })).toEqual(['', '', true]);
});
test('under Safari’s rule: Copy page link, the Instagram story and Web page link all work from the tap (C1)', async ({ page }) => {
  await likeSafari(page); await open(page, SUBJECTS[0], { live: true }); await go(page, 'pubshare'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); await slowly(page); const did = () => page.evaluate(() => (window as any).__did), LINK = /^copy https:\/\/.*\/c\/ananya-drawing$/;
  await page.getByRole('button', { name: /^Copy page link/ }).click(); await expect(page.getByText('Link copied', { exact: true })).toBeVisible(); expect(await did()).toEqual([expect.stringMatching(LINK)]);
  await button(page, 'Share on Instagram').click(); await expect.poll(did).toEqual([expect.stringMatching(LINK), 'share coach-plus-story.png']);
  await page.getByRole('button', { name: /^More ways to share/ }).click(); await page.getByRole('button', { name: /Web page link/ }).click(); await expect.poll(did).toHaveLength(3); expect((await did())[2]).toMatch(LINK);
});
// The title takes more or less room after the page was measured, as when very large letters settle (QA-DEF-15035, reported by P314): the page fills the screen again, and "Correct what parents read" stays under it.
test('Your page fills the screen again when its title grows or shrinks', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 });
  const left = async () => { const body = (await page.getByTestId('v6-body').last().boundingBox())!, bar = (await page.getByTestId('v6-publish-bar').boundingBox())!; return { under: Math.round(body.y + body.height - bar.y - bar.height), room: Math.round(body.height) }; }, first = await left();
  /** So many points more for the title bar, as a title in larger letters takes them. */
  const title = (more: number) => page.getByTestId('v6-body').last().evaluate((e, n) => { let at: Element = e; while (!at.previousElementSibling) at = at.parentElement!; (at.previousElementSibling as HTMLElement).style.marginBottom = `${n}px`; }, more);
  const fills = async (room: number) => { await expect.poll(async () => (await left()).room).toBe(room); await expect.poll(async () => Math.abs((await left()).under - first.under)).toBeLessThanOrEqual(1); };
  await title(130); await fills(first.room - 130); await title(0); await fills(first.room); await expect(page.getByTestId('v6-correct-row')).toBeVisible();
});
