import { test } from '@playwright/test';
import { watch } from './real';
import { PATHS, all, coach, now, say, shot, step, walk } from './rtr-kit';
test.use({ timezoneId: 'Asia/Kolkata' });
const strip = (s: string) => s.replace(/📡[^|]*\|?/g, '').replace(/\s+/g, ' ');
for (const mode of ['says', 'silent'] as const) test(`every screen read online then offline, ${mode}`, async ({ page, context }) => {
  test.setTimeout(400_000); const log = watch(page); await coach(page, mode); const was: Record<string, string> = {};
  for (const n of Object.keys(PATHS)) await step(n, async () => { await walk(page, n); await page.waitForTimeout(400); was[n] = await all(page); if (mode === 'says') await shot(page, `on-${n}`); });
  let cut = true; if (mode === 'says') await context.setOffline(true); else await context.route(/\/(rest|auth|functions|storage)\/v1\//, r => (cut ? r.abort('internetdisconnected') : r.fallback()));
  for (const n of Object.keys(PATHS)) await step('off ' + n, async () => { const ms = await walk(page, n); await page.waitForTimeout(mode === 'silent' && ms < 700 ? 7600 : 500); const s = await all(page), ban = /[^|]*offline[^|]*/i.exec(s)?.[0].trim(); await shot(page, `off-${mode}-${n}`);
    const A = strip(was[n] ?? '').split('|').map(x => x.trim()).filter(Boolean), B = strip(s).split('|').map(x => x.trim()).filter(Boolean); say(n, `${ms}ms`, ban ? 'BANNER' : 'NO BANNER', /couldn.t load/i.test(s) ? 'COULD NOT LOAD' : '', 'lost', A.filter(x => !B.includes(x)).slice(0, 5), 'new', B.filter(x => !A.includes(x)).slice(0, 5)); });
  log.length = 0; cut = false; await context.setOffline(false); for (const x of [300, 2000, 4000]) { await page.waitForTimeout(x); say('online again', await now(page, 120)); } await walk(page, 'today'); await page.waitForTimeout(1000); say(await now(page, 200), log.slice(0, 6)); await shot(page, `back-${mode}`);
});
