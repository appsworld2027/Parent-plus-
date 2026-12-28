// The list of what is not V6.6 yet (not-yet-v66.json) says something true: each screen on it does look different in V6.5 and V6.6, so its comparison with V6.5 cannot stay green once the app is V6.6.
// And the swapped bottom bar is whole: a screen that V6.6 did not change is the same in both prototypes, with either bar.
import { expect, test, type Browser } from '@playwright/test';
import { LIST, html, type Version } from './notYet';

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
/** The stages at which two prototypes differ on a screen. */
async function apart(a: Awaited<ReturnType<typeof drawn>>, b: typeof a, route: string) { const out: number[] = []; for (const s of STAGES) if (await a.look(route, s) !== await b.look(route, s)) out.push(s); return out; }

test('each screen on the list looks different in V6.5 and V6.6', async ({ browser }) => {
  const [old, now] = await Promise.all([drawn(browser, 'V6.5', 'V6.6'), drawn(browser, 'V6.6', 'V6.6')]);
  for (const { route, trace } of LIST) if (route) expect((await apart(old, now, route)).length, `${trace} ${route}: the same in both, so it does not belong on the list`).toBeGreaterThan(0);
  expect([...old.broken, ...now.broken]).toEqual([]);
});
for (const bar of ['V6.5', 'V6.6'] as const) test(`a screen V6.6 did not change is the same in both prototypes with the bar of ${bar}`, async ({ browser }) => {
  const [old, now] = await Promise.all([drawn(browser, 'V6.5', bar), drawn(browser, 'V6.6', bar)]);
  for (const route of ['classes', 'students', 'attendance', 'growth', 'notif', 'sent', 'personalise', 'published']) expect(await apart(old, now, route), route).toEqual([]);
  expect([...old.broken, ...now.broken]).toEqual([]);
});
test('the two bars differ: four tabs, and the same four with Record in the middle', async ({ browser }) => {
  const names = async (screen: Version, bar: Version) => { const { page, look } = await drawn(browser, screen, bar); await look('students', 7); return page.locator('#p1 nav button').evaluateAll(all => all.map(b => (b.textContent ?? '').replace(/^[^\w]+/, '').trim())); };
  for (const screen of ['V6.5', 'V6.6'] as const) {
    expect(await names(screen, 'V6.5')).toEqual(['Today', 'Classes', 'Students', 'Feedback']);
    expect(await names(screen, 'V6.6')).toEqual(['Home', 'Classes', 'Record', 'Students', 'Feedback']);
  }
});
