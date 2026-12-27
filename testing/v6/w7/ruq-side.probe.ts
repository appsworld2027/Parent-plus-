// Q301: every screen 1 to 27, four subjects, 390 x 812, beside the prototype.
import { test } from '@playwright/test';
import { OUT, SUBJECTS, differences, measure, note, openApp, v6 } from './ruq-kit';
for (const subject of SUBJECTS) for (let n = 1; n <= 27; n++) test(`side ${n} ${subject}`, async ({ page, browser }) => {
  try {
    const id = await openApp(page, n, { subject }); const p = await v6(browser, n, subject, '', n === 1 ? 2200 : 3600);
    const name = `${String(n).padStart(2, '0')}-${subject}`;
    await p.locator('#p1').screenshot({ path: `${OUT}side/${name}-v6.png` }); await page.screenshot({ path: `${OUT}side/${name}-app.png` });
    const d = differences(await measure(p, '#p1'), await measure(page, `[data-testid=v6-${id}]`), ['9:41', '▂▄▆ ᯤ ▮']);
    note('side', { n, subject, id, d });
  } catch (e) { note('side', { n, subject, error: String(e).slice(0, 400) }); throw e; }
});
