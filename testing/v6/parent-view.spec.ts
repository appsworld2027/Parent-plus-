// V6-SCR-52 par_open: The coach's Parent view has no button, in V6.5 neither: the test asks the app's own navigation for it.
import { expect, test } from '@playwright/test';
import { SUBJECTS, compare, go, open } from './identityFixture';
for (const who of SUBJECTS) test(`${who.id}: the coach’s own view of it matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, who, { live: true }); await go(page, 'page');
  await page.getByRole('button', { name: 'Ask a question', exact: true }).evaluate(e => { let f = (e as any)[Object.keys(e).find(k => k.startsWith('__reactFiber'))!]; while (f && typeof f.memoizedProps?.value?.go !== 'function') f = f.return; f.memoizedProps.value.go('par_open'); });
  await expect(page.getByTestId('v6-par_open')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await expect(page.getByTestId('v6-bottombar')).toBeVisible(); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 });
  await page.screenshot({ path: info.outputPath('whole.png') }); expect(await compare(page, browser, who, 'par_open' as never, n => info.outputPath(n), true)).toEqual([]);
});
