// Lane ACT: one scripted walk, given on the command line (STEPS as JSON).
import { test } from '@playwright/test';
import { b, dump, watch } from './real';
import { home, visit, walk } from './act';
test('walk', async ({ browser }) => {
  for (const steps of JSON.parse(process.env.STEPS ?? '[]') as string[][]) {
    const open = steps[0].startsWith('/') ? steps.shift()! : ''; const page = open ? await (await browser.newContext({ viewport: { width: 390, height: 812 } })).newPage() : await visit(browser), log = watch(page); if (open) { await page.goto(open); await page.waitForTimeout(2500); } else await home(page);
    try { await walk(page, steps.slice(1)); } catch (e) { console.log('!!', String(e).slice(0, 260)); }
    const o = await dump(page, steps[0], 600); void o; if (log.length) console.log('   E:', log.join(' || ')); await page.context().close();
  }
  void b;
});
