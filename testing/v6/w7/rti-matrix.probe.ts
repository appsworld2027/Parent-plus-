// W7 round 8, lane RTI: every V6 screen after #788: page title, address, focus, main part, headings, axe-core, controls under 44, words cut at 320 and 390.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { SCREENS, axe, controls, extras, layout, prepare, reached } from './a11y-kit';
export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rti/';
const only = (process.env.SCR ?? '').split(',').filter(Boolean).map(Number), sizes = (process.env.SIZES ?? 'M').split(',') as ('S' | 'M' | 'L')[], subject = (process.env.SUBJ ?? 'drawing') as any;
test.use({ permissions: ['microphone'] });
for (const [n, id, open] of SCREENS) if (!only.length || only.includes(n)) for (const size of sizes) test(`${n} ${id} ${size}`, async ({ page }) => {
  const save = (o: object) => appendFileSync(`${OUT}matrix.jsonl`, JSON.stringify({ n, id, size, subject, ...o }) + '\n');
  try { await prepare(page, { size }); await open(page, { size, subject }); await reached(page, id); } catch (e) { save({ error: String(e).slice(0, 300) }); await page.screenshot({ path: `${OUT}err-${n}-${size}.png` }).catch(() => undefined); throw e; }
  await page.waitForTimeout(500);
  const focus = await page.evaluate(() => { const e = document.activeElement!; return `${e.tagName}|${e.getAttribute('role')}|${e.getAttribute('aria-label') ?? ''}`; }), mains = await page.evaluate(() => [...document.querySelectorAll('[role=main],main')].map(e => e.getAttribute('aria-label')));
  const wide: Record<string, string[]> = {};
  for (const w of [320, 390]) { await page.setViewportSize({ width: w, height: 812 }); await page.waitForTimeout(250); wide[w] = await layout(page); await page.screenshot({ path: `${OUT}m${String(n).padStart(2, '0')}-${id}-${size}-${w}.png` }); }
  const x = await extras(page), a = size === 'M' ? await axe(page) : undefined, all = await controls(page);
  save({ title: x.title, url: page.url(), focus, mains, h: x.h, live: x.live, lang: x.lang, wide, axe: a, low: all.filter(c => (c.w < 43.5 || c.h < 43.5) && !c.off).map(c => `${c.role}:${c.name} ${c.w}x${c.h}`), offlow: all.filter(c => (c.w < 43.5 || c.h < 43.5) && c.off).length, noname: all.filter(c => !c.name).length, dup: [...new Set(all.map(c => c.name).filter((q, i, l) => l.indexOf(q) !== i))] });
});
