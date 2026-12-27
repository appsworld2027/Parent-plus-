// Lane RTN, round 10: Welcome at 320 by 640 and 390, all eight slides: the headline against the picture's own words.
import { test } from '@playwright/test';
import { say, shot } from './rtn-kit';
for (const [w, h] of [[320, 640], [390, 812]] as const) test(`welcome ${w}`, async ({ page: p }) => { test.setTimeout(100_000); await p.setViewportSize({ width: w, height: h }); await p.goto('/'); await p.getByTestId('v6-welcome').waitFor(); for (let i = 0; i < 8; i++) { await p.waitForTimeout(i ? 4350 : 1200); await shot(p, `w-${w}-${i + 1}`); } say((await p.evaluate(() => document.body.innerText)).replace(/\n/g, ' | ')); });
