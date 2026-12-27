// 02-DESIGN-SPEC.md section 8, compared with the prototype's own code: what moves, how far, how long, with which easing and delay. V6-R-08: reduced motion stops all of it.
import { expect, test, type Page } from '@playwright/test';
import { prototype } from './compare';
import { button, toReview } from './week-support';

/** Every CSS animation on the elements `sel`, in document order, as the browser itself describes it. */
const moves = (page: Page, sel: string) => page.evaluate(s => [...document.querySelectorAll<HTMLElement>(s)].map(e => {
  // From the start again: a short one may be over before it is looked at.
  const own = e.style.cssText; e.style.animationName = 'none'; void e.offsetWidth; e.style.cssText = own; void e.offsetWidth; return e;
}).map(e => e.getAnimations().filter(a => a instanceof CSSAnimation).map(a => {
  const t = a.effect!.getTiming(), round = (v: unknown) => String(v).replace(/-?\d+\.\d+/g, n => String(Math.round(Number(n) * 1000) / 1000)), whole = (v: unknown) => Math.round(Number(v));
  return { duration: whole(t.duration), delay: whole(t.delay), times: String(t.iterations), fill: t.fill, frames: (a.effect as KeyframeEffect).getKeyframes().map(k => Object.fromEntries(Object.entries(k).filter(([n]) => n !== 'composite' && n !== 'offset').map(([n, v]) => [n, round(v)]).sort())) };
})), sel);
const parts = async (page: Page, query: string) => { await page.goto(`/?v6parts&${query}`); await expect(page.locator('[data-testid^=part-]').first()).toBeVisible(); };
const v6 = (browser: Parameters<typeof prototype>[0], route: string, state = 'setStage(7)') => prototype(browser, route, { state });

test('the week pictures of the roadmap band change as in V6', async ({ page, browser }) => {
  const want = await moves(await v6(browser, 'today'), '#p1 .rm .s'); expect(want).toHaveLength(4); expect(want[0]).toHaveLength(1);
  await parts(page, 'only=roadmap'); expect(await moves(page, '[data-testid=v6-weeks] > *')).toEqual(want);
});
test('confetti falls as in V6', async ({ page, browser }) => {
  const want = await moves(await v6(browser, 'sent'), '#p1 .cf'); expect(want).toHaveLength(14); expect(want[0]).toHaveLength(1);
  await parts(page, 'only=confetti'); expect(await moves(page, '[data-testid=v6-confetti] > *')).toEqual(want);
});
test('the shine over loading cards runs as in V6, with the same light', async ({ page, browser }) => {
  const look = (p: Page, sel: string) => p.locator(sel).first().evaluate(e => { const s = getComputedStyle(e); return [s.backgroundImage.replace(/ (0|50|100)%/g, ''), s.backgroundSize]; });
  const proto = await v6(browser, 'today', "setStage(7);S.sim='loading'"), want = await moves(proto, '#p1 .sk'); expect(want).toHaveLength(4);
  await parts(page, 'only=loading'); expect(await moves(page, '[data-testid=v6-loading] > *')).toEqual(want);
  expect(await look(page, '[data-testid=v6-loading] > *')).toEqual(await look(proto, '#p1 .sk'));
});
test('the short message rises into place as in V6', async ({ page, browser }) => {
  const want = await moves(await v6(browser, 'today', "setStage(7);S.toast={l:1,m:'Saved'}"), '#p1 .toast'); expect(want[0]).toHaveLength(1);
  await parts(page, 'only=toast'); expect(await moves(page, '[data-testid=v6-toast]')).toEqual(want);
});
test('the line under a chosen tab of the page snapshot fills as in V6', async ({ page, browser }) => {
  const proto = await v6(browser, 'profprev', 'setStage(3)');
  const want = await proto.evaluate(() => document.getAnimations().filter(a => (a.effect as KeyframeEffect).pseudoElement === '::after' && ((a.effect as KeyframeEffect).target as Element).closest('#p1 .pvt')).map(a => [a.effect!.getTiming().duration, ...(a.effect as KeyframeEffect).getKeyframes().map(k => k.transform)]));
  await parts(page, 'only=paperTabs'); expect((await moves(page, '[data-testid=v6-tab-line]')).map(([a]) => [a.duration, ...a.frames.map(f => f.transform)])).toEqual(want);
});

/** Waits until this element's own movement has really ended, however busy the machine is. */
const settled = (one: ReturnType<Page['locator']>) => one.evaluate(async e => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await Promise.all(e.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => undefined))); });
/** Held down until the press effect has ended: the scale then, and how it gets there. */
async function pressed(page: Page, sel: string) {
  const one = page.locator(sel).first(); await one.scrollIntoViewIfNeeded(); await one.hover();
  const css = await one.evaluate(e => { const s = getComputedStyle(e); return { properties: s.transitionProperty, times: s.transitionDuration, easing: s.transitionTimingFunction }; });
  await settled(one); const line = await one.evaluate(e => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) ? s.borderTopColor : 'none'; });
  await page.mouse.down(); await settled(one); const scale = await one.evaluate(e => getComputedStyle(e).transform); await page.mouse.move(0, 0); await page.mouse.up();
  return { ...css, line, scale };
}
for (const [what, route, state, theirs, ours, part] of [
  ['a card', 'menu', '', 'button.c:last-of-type', '[data-testid=part-linkCard] [role=button], [data-testid=part-linkCard] button', 'linkCard'],
  ['the main button', 'class', '', '.scr > .btn', '[data-testid=part-mainButton] button, [data-testid=part-mainButton] [role=button]', 'mainButton'],
  ['the next-class band', 'today', '', '.nxc', '[data-testid=part-band] button, [data-testid=part-band] [role=button]', 'band'],
  ['the roadmap band', 'today', '', '.c.road', '[data-testid=part-roadmap] button, [data-testid=part-roadmap] [role=button]', 'roadmap'],
  ['a door', 'today', '', '.tiles.tl .tile', '[data-testid=part-doors] button, [data-testid=part-doors] [role=button]', 'doors'],
  ['Add Students', 'today', '', '.adb button', '[data-testid=part-add] button, [data-testid=part-add] [role=button]', 'add'],
  ['a card of the rail', 'today', '', '.rail button', '[data-testid=part-rail] button, [data-testid=part-rail] [role=button]', 'rail'],
  ['a tab', 'feedback', '', '.tabs button', '[data-testid=part-segments] button, [data-testid=part-segments] [role=button]', 'segments'],
] as const) test(`pressing ${what} feels as in V6`, async ({ page, browser }) => {
  const proto = await v6(browser, route, `setStage(7);${state}`); await proto.evaluate(() => { document.addEventListener('click', e => e.stopImmediatePropagation(), true); });
  const want = await pressed(proto, `#p1 ${theirs}`); await parts(page, `only=${part}`); const got = await pressed(page, ours);
  // "all 0s" and no transition at all are the same thing: it changes at once.
  const calm = (p: typeof want) => (/^0s(, 0s)*$/.test(p.times) ? { ...p, properties: '', times: '', easing: '' } : p);
  expect(calm(got)).toEqual(calm(want));
});
test('with reduced motion nothing moves, and the first picture stays (V6-R-08)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [part, sel] of [['roadmap', '[data-testid=v6-weeks] > *'], ['loading', '[data-testid=v6-loading] > *'], ['toast', '[data-testid=v6-toast]']] as const) { await parts(page, `only=${part}`); expect((await moves(page, sel)).flat(), part).toEqual([]); }
  await parts(page, 'only=roadmap'); expect(await page.locator('[data-testid=v6-weeks] > *').evaluateAll(all => all.map(e => getComputedStyle(e).opacity).join())).toBe('1,0,0,0');
  await parts(page, 'only=linkCard'); expect((await pressed(page, '[data-testid=part-linkCard] button, [data-testid=part-linkCard] [role=button]')).times).toMatch(/^0s/);
});

// The Welcome slides run on the app's own clock, so both sides are stopped at the same moments: in the middle of coming in, at rest, and going out.
test('the Welcome slides and their dots move as in V6', async ({ page, browser }) => {
  const TIMES = [150, 400, 2000, 4300, 4700, 5000, 9200, 13_400];
  await page.clock.install({ time: new Date('2026-12-21T09:00:00+05:30') }); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible();
  await page.clock.pauseAt(new Date('2026-12-21T10:00:00+05:30')); // from here time moves only when told to
  const proto = await prototype(browser, 'welcome', { ms: 0 });
  const first = () => page.getByTestId('v6-slide-0').evaluate(e => Number(getComputedStyle(e).opacity));
  // The start of a round: the clock goes on until the first slide has left, then frame by frame until it has just begun to come in.
  for (let i = 0; i < 100 && await first() > 0; i++) await page.clock.runFor(500);
  for (let i = 0; i < 100 && await first() === 0; i++) await page.clock.runFor(400);
  await page.clock.runFor(36_000 - 700); for (let i = 0; i < 100 && await first() === 0; i++) await page.clock.runFor(16);
  const mine = () => page.evaluate(() => ({ slides: [...document.querySelectorAll('[data-testid^=v6-slide-]')].map(e => { const s = getComputedStyle(e); return [Number(s.opacity), new DOMMatrix(s.transform).m41]; }), dots: [...document.querySelectorAll('[data-testid=v6-dots] > *')].map(e => [parseFloat(getComputedStyle(e).width), getComputedStyle(e).backgroundColor]) }));
  const theirs = (ms: number) => proto.evaluate(t => { document.getAnimations().forEach(a => { a.currentTime = t; }); return { slides: [...document.querySelectorAll('#p1 .cs')].map(e => { const s = getComputedStyle(e); return [Number(s.opacity), new DOMMatrix(s.transform).m41]; }), dots: [...document.querySelectorAll('#p1 .dots i')].map(e => [parseFloat(getComputedStyle(e).width), getComputedStyle(e).backgroundColor]) }; }, ms);
  let now = 16; // less than a frame or two after the start
  for (const ms of TIMES) {
    await page.clock.runFor(ms - now); now = ms;
    // One frame of the app's clock is 16 ms, so its place is compared with V6's a frame earlier and later.
    const [a, b, c, got] = [await theirs(Math.max(0, ms - 34)), await theirs(ms), await theirs(ms + 34), await mine()];
    got.slides.forEach(([o, x], i) => { const os = [a, b, c].map(p => p.slides[i][0]), xs = [a, b, c].map(p => p.slides[i][1]); // off the screen its place does not matter
      expect(o, `slide ${i} at ${ms}: how solid`).toBeGreaterThanOrEqual(Math.min(...os) - 0.02); expect(o, `slide ${i} at ${ms}: how solid`).toBeLessThanOrEqual(Math.max(...os) + 0.02);
      if (o > 0.02) { expect(x, `slide ${i} at ${ms}: place`).toBeGreaterThanOrEqual(Math.min(...xs) - 1); expect(x, `slide ${i} at ${ms}: place`).toBeLessThanOrEqual(Math.max(...xs) + 1); } });
    got.dots.forEach(([w], i) => { const ws = [a, b, c].map(p => p.dots[i][0] as number); expect(w as number, `dot ${i} at ${ms}`).toBeGreaterThanOrEqual(Math.min(...ws) - 0.6); expect(w as number, `dot ${i} at ${ms}`).toBeLessThanOrEqual(Math.max(...ws) + 0.6); });
  }
});
// The ticks light when their thing exists and the button comes when all is ready, so when each starts is the app's own (build.spec.ts); how it moves is V6's.
test('the ticks of Building light up and its button rises as in V6', async ({ page, browser }) => {
  const how = (all: Awaited<ReturnType<typeof moves>>) => all.map(e => e.map(({ duration, times, frames }) => ({ duration, times, frames })));
  await toReview(page); await button(page, 'Confirm my week').click(); const ready = button(page, 'Your profile is ready →'); await expect(ready).toBeVisible({ timeout: 15_000 });
  const proto = await prototype(browser, 'build', { state: 'setStage(3)' });
  const ticks = how(await moves(proto, '#p1 .step')); expect(ticks).toHaveLength(4); expect(ticks[0]).toHaveLength(1);
  expect(how(await moves(page, '[data-testid^=v6-tick-]'))).toEqual(ticks);
  await proto.evaluate(() => { [...document.querySelectorAll('#p1 .btn')].at(-1)!.parentElement!.id = 'last'; }); await ready.evaluate(e => { e.parentElement!.id = 'last'; });
  const rise = how(await moves(proto, '#last')); expect(rise[0]).toHaveLength(1); expect(how(await moves(page, '#last'))).toEqual(rise);
});
