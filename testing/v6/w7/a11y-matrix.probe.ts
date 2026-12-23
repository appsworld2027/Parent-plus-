import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { OUT, SCREENS, axe, controls, extras, layout, prepare, reached } from './a11y-kit';
const only = (process.env.SCR ?? '').split(',').filter(Boolean).map(Number), sizes = (process.env.SIZES ?? 'M,S,L').split(',') as ('S' | 'M' | 'L')[];
test.use({ permissions: ['microphone'] });
for (const [n, id, open] of SCREENS) if (!only.length || only.includes(n)) for (const size of sizes) test(`${n} ${id} ${size}`, async ({ page }) => {
  const save = (o: object) => appendFileSync(`${OUT}matrix.jsonl`, JSON.stringify({ n, id, size, ...o }) + '\n');
  try { await prepare(page, { size }); await open(page, { size }); await reached(page, id); } catch (e) { save({ error: String(e).slice(0, 400) }); await page.screenshot({ path: `${OUT}err-${n}-${size}.png` }).catch(() => undefined); throw e; }
  const wide: Record<string, string[]> = {};
  for (const w of [320, 390, 430]) { await page.setViewportSize({ width: w, height: 812 }); await page.waitForTimeout(250); wide[w] = await layout(page);
    const tall = await page.evaluate(() => { const b = document.querySelector('[data-testid=v6-body]') as HTMLElement | null; return b ? Math.max(0, b.scrollHeight - b.clientHeight) : Math.max(0, document.documentElement.scrollHeight - innerHeight); });
    await page.setViewportSize({ width: w, height: Math.min(3000, 812 + tall) }); await page.waitForTimeout(150); await page.screenshot({ path: `${OUT}s${String(n).padStart(2, '0')}-${id}-${size}-${w}.png` }); }
  await page.setViewportSize({ width: 390, height: 812 }); await page.waitForTimeout(200);
  if (size === 'M') { const [a, x] = [await axe(page), await extras(page)]; save({ wide, axe: a, extras: x, controls: await controls(page) }); } else save({ wide, controls: (await controls(page)).filter(c => c.w < 44 || c.h < 44) });
});
