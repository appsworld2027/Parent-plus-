// W7 round 10, lane RTN: the page snapshot and the top bar opened AT 320 (not made narrow later), chips at 390, the football band in every palette.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { SCREENS, axe, controls, layout, prepare, reached } from './a11y-kit';
const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtn/';
const say = (o: object) => { appendFileSync(`${OUT}fix.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, 700)); };
const opener = (n: number) => SCREENS.find(x => x[0] === n)!;
for (const n of [8, 15, 21, 25, 28, 1]) for (const size of ['M', 'L', 'S'] as const) for (const w of [320]) test(`narrow ${n} ${size} ${w}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 812 }); const [, id, open] = opener(n); await prepare(page, { size }); await open(page, { size }); await reached(page, id); await page.waitForTimeout(500);
  const logo = await page.locator('[data-testid=v6-topbar] [aria-label="Coach Plus"]').first().evaluate(e => Math.round(e.getBoundingClientRect().height)).catch(() => 'no bar');
  await page.screenshot({ path: `${OUT}n${n}-${size}-${w}.png` }); say({ narrow: id, size, w, logo, bad: await layout(page) });
});
for (const n of [3, 4, 28, 53, 6, 9, 12, 13, 14, 10, 43, 47, 21, 31, 48, 22, 24, 29]) test(`touch ${n}`, async ({ page }) => {
  const [, id, open] = opener(n); await prepare(page); await open(page, {}); await reached(page, id); await page.waitForTimeout(300);
  say({ touch: id, low: (await controls(page)).filter(c => c.w < 43 || c.h < 43).map(c => `${c.name} ${c.w}x${c.h}`) }); await page.setViewportSize({ width: 390, height: 812 }); await page.evaluate(() => { for (const e of document.querySelectorAll('*')) e.scrollTop = 0; }); await page.waitForTimeout(150); await page.screenshot({ path: `${OUT}t${n}.png` });
});
