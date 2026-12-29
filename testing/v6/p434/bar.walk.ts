// V6-R-75 and QA-DEF-15030: Record in the middle of the bar on every screen that has the bar, also when every word is twice as large.
import { expect, test } from '@playwright/test';
import { ROUTES, ROUTE_NAMES } from '../../../src/v6/shell/routes';
import { SUBJECTS as OWNERS, open as openIdentity } from '../identityFixture';
import { goTo } from '../memoryFixture';
import { SUBJECTS, openToday, say, shot } from './kit';

const WITH_BAR = ROUTE_NAMES.filter(r => ROUTES[r].bottomBar), PARAMS: Record<string, Record<string, string>> = { class: { session: 's0210' }, cancel: { session: 's0210' }, attendance: { session: 's0210' }, plan: { session: 's0210' }, prep: { session: 's0210' }, student: { id: 'k0' }, actm: { activity: 'own:x', name: 'Warm up' }, chist: { batch: 'b1' } };
/** The coach's own page and what is made of it need a page to show: they have their own fixture. */
const IDENTITY = WITH_BAR.filter(r => ROUTES[r].lane === 'identity' || ROUTES[r].lane === 'parent'), OTHERS = WITH_BAR.filter(r => !IDENTITY.includes(r));
// A rule and not sizes written on each word (bigText.ts): when the bar folds it draws its tabs anew, and those would be small again.
const BIG = '[data-testid=v6-bottombar] div[dir=auto]{font-size:22px!important;line-height:31px!important}';
const look = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const bars = [...document.querySelectorAll<HTMLElement>('[data-testid=v6-bottombar]')].filter(e => e.getBoundingClientRect().width > 0 && !e.closest('[aria-hidden=true],[inert]')), bar = bars.at(-1), rec = bar?.querySelector<HTMLElement>('[data-testid=v6-record]'); if (!bar || !rec) return null;
  const r = rec.getBoundingClientRect(), b = bar.getBoundingClientRect(), tabs = [...bar.querySelectorAll<HTMLElement>('[role=button],button')].filter(e => e !== rec), on = tabs.map(e => e.getBoundingClientRect());
  return { off: Math.round((r.left + r.width / 2 - innerWidth / 2) * 10) / 10, high: Math.round(b.height), count: tabs.length, size: Math.min(...[...bar.querySelectorAll('div[dir=auto]')].map(e => parseFloat(getComputedStyle(e).fontSize))), covers: on.filter(t => Math.min(t.right, r.right) - Math.max(t.left, r.left) > .5 && Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top) > .5).length, outside: b.bottom > innerHeight + 1 || on.some(t => t.left < -.5 || t.right > innerWidth + .5), before: on.filter(t => t.right <= r.left + .5).length, tab: rec.getAttribute('aria-current') ?? rec.getAttribute('aria-selected'), opens: rec.getAttribute('aria-haspopup') };
});
for (const [width, big] of [[390, false], [390, true], [320, true]] as const) for (const part of [0, 1, 2, 3]) test(`${width} ${big ? '200 percent' : 'plain'} part ${part}`, async ({ page }) => {
  test.setTimeout(170_000); await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); const start = () => (part === 3 ? openIdentity(page, OWNERS[0]) : openToday(page, SUBJECTS[0])).then(() => undefined); await start(); const bad: unknown[] = [], seen: string[] = [];
  for (const route of (part === 3 ? IDENTITY : OTHERS.filter((_, i) => i % 3 === part))) {
    try { await goTo(page, route, PARAMS[route] ?? {}); } catch { say('R-75', `${width} ${big} ${route}: NOT OPENED`); bad.push(route); await start().catch(() => undefined); continue; }
    await page.waitForTimeout(500); if (big) { await page.addStyleTag({ content: BIG }); await page.waitForTimeout(600); } const got = await look(page); seen.push(route); if (big && width === 390 && ['today', 'student', 'settings', 'teach'].includes(route)) await shot(page, `bar-200-${route}`);
    if (!got || Math.abs(got.off) > 1.5 || got.covers || got.outside || got.before !== 2 || got.tab || got.opens !== 'dialog' || (big && (got.size !== 22 || got.high < 120))) { bad.push([route, got]); await shot(page, `bar-bad-${width}-${big}-${route}`); }
    if (!got) { await start().catch(() => undefined); }
  }
  say('R-75', `${width} ${big ? '200' : '100'} part ${part}: ${seen.length} screens`, { seen, bad }); expect(bad).toEqual([]);
});
