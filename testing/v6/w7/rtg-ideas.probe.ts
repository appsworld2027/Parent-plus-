import { test } from '@playwright/test';
import { b } from './real';
import { all, coach, say, shot, tab } from './rtg-kit';
test('ideas read, then offline', async ({ page, context }) => {
  await coach(page, 'ido'); await page.clock.install(); const go = async (k: string) => { for (const x of [/Explore Class Activities|Ideas/, /Try this today/]) { await tab(page, 'Today'); await page.waitForTimeout(700); if (!(await b(page, x).count())) { await tab(page, 'Classes'); await page.clock.setSystemTime(Date.now() + 2 * 3600_000); await tab(page, 'Today'); await page.waitForTimeout(800); } await b(page, x).first().click(); await page.waitForTimeout(1200); say(k, (await all(page)).slice(0, 190)); await shot(page, `ideas-${k}-${String(x).includes('Try') ? 'try' : 'list'}`); } };
  await go('on'); await context.setOffline(true); await page.waitForTimeout(300); await go('off');
});
