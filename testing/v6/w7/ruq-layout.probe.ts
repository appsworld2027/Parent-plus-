// Q301: nothing cut, outside or over something else at 320, 390 and 430 with Small, Medium and Large text; screens 1 to 27, four subjects.
import { test } from '@playwright/test';
import { layout } from './a11y-kit';
import { OUT, SUBJECTS, note, openApp } from './ruq-kit';
const pick = process.env.Q301_N?.split('-').map(Number) ?? [1, 27];
for (const subject of SUBJECTS) for (const size of ['S', 'M', 'L'] as const) for (let n = pick[0]; n <= pick[1]; n++) test(`layout ${n} ${subject} ${size}`, async ({ page }) => {
  try { await openApp(page, n, { subject, size });
    for (const w of [320, 390, 430]) { await page.setViewportSize({ width: w, height: 812 }); await page.waitForTimeout(350);
      const l = await layout(page); note('layout', { n, subject, size, w, l });
      if (l.length || (w === 320 && size === 'L' && subject === 'drawing')) await page.screenshot({ path: `${OUT}layout/${String(n).padStart(2, '0')}-${subject}-${size}-${w}.png` }); }
  } catch (e) { note('layout', { n, subject, size, error: String(e).slice(0, 300) }); throw e; }
});
