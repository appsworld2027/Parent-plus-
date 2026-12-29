// The list of what is not V6.6 yet (not-yet-v66.json) is empty since train 2 (28 Dec 2026), and the copy of V6.5 is gone (04-BUILD-PLAN, "The list of what is not V6.6 yet"; Git keeps it).
// What still has to hold: every screen is compared with V6.6 itself, that prototype runs without an error, and its bar has the same four tabs with Record in the middle.
import { expect, test, type Browser } from '@playwright/test';
import { LIST, html, versions, type Version } from './notYet';

const NOTHING = 'http://v6.prototype/';
/** Everything drawn on the phone at a stage of the coach's life, with its place. */
async function drawn(browser: Browser, screen: Version, bar: Version) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, reducedMotion: 'reduce' }), broken: string[] = [];
  page.on('pageerror', e => broken.push(String(e)));
  await page.route(/^https?:/, r => r.abort());
  await page.route(NOTHING, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html({ screen, bar }) }));
  await page.goto(NOTHING);
  const look = (route: string, stage: number) => page.evaluate(([to, at]) => {
    // The prototype's own script. The register is empty, as in V6.5: V6.6 fills in a sample when a class is over.
    window.eval(`S.fr=false;setStage(${at});S.att={};L[1]={route:${JSON.stringify(to)},stack:[]};render();refit()`);
    const phone = document.querySelector('#p1')!, o = phone.getBoundingClientRect();
    return [...phone.querySelectorAll('*')].map(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e);
      return [e.tagName, ...[b.x - o.x, b.y - o.y, b.width, b.height].map(Math.round), [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''), e.getAttribute('aria-label') ?? '', s.color, s.backgroundColor].join('|'); }).join('\n');
  }, [route, stage] as const);
  return { page, look, broken };
}
const STAGES = [2, 5, 7, 8, 9];
const ROUTES = ['today', 'classes', 'class', 'plan', 'roadmap', 'students', 'student', 'feedback', 'review', 'attendance', 'growth', 'notif', 'sent', 'personalise', 'published', 'menu', 'settings', 'par_update'];

test('nothing is on the list: every screen and the bar are compared with V6.6', () => {
  expect(LIST).toEqual([]); for (const route of ROUTES) expect(versions(route), route).toEqual({ screen: 'V6.6', bar: 'V6.6' });
});
test('the prototype the screens are compared with draws each of them without an error', async ({ browser }) => {
  const { look, broken } = await drawn(browser, 'V6.6', 'V6.6'); for (const route of ROUTES) expect((await look(route, 7)).length, route).toBeGreaterThan(200);
  expect(broken).toEqual([]);
});
test('its bar: the same four tabs with Record in the middle', async ({ browser }) => {
  const { page, look } = await drawn(browser, 'V6.6', 'V6.6'); await look('students', 7);
  expect(await page.locator('#p1 nav button').evaluateAll(all => all.map(b => (b.textContent ?? '').replace(/^[^\w]+/, '').trim()))).toEqual(['Home', 'Classes', 'Record', 'Students', 'Feedback']);
});
