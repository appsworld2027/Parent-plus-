// W7 round 2, lane STB: where the prototype really draws its toast, by pressing its own button.
import { test } from '@playwright/test';
import { prototype } from '../compare';
import { OUT, keep } from './stb-pop';
test('prototype toast', async ({ browser }) => { const p = await prototype(browser, 'opps', { state: 'setStage(7)' }); await p.locator('#p1 .c').first().click(); await p.waitForTimeout(600); await p.locator('#p1').screenshot({ path: `${OUT}v-toast-real.png` });
  keep({ name: 'v-toast-real', at: await p.evaluate(() => { const t = document.querySelector('#p1 .toast')!, r = t.getBoundingClientRect(), o = document.querySelector('#p1')!.getBoundingClientRect(), s = getComputedStyle(t), a = getComputedStyle(document.querySelector('#p1 .nav')!); return { x: r.x - o.x, w: r.width, gap: o.bottom - r.bottom, bg: s.backgroundColor, radius: s.borderRadius, bs: s.boxSizing, nav: a.height, tr: s.transform, par: t.parentElement!.className, phone: o.width + 'x' + o.height }; }) }); });
