// W7 round 2, lane STB: the browser's own Back (Android phones) on a signed-in screen and over an open sheet, coming from another page, with typed names unsaved.
import { test } from '@playwright/test';
import { b, onboard, signIn } from './real';
import { OUT, keep } from './stb-pop';
test('browser back', async ({ page }) => {
  const email = `stb${Date.now().toString(36)}b@example.test`; await page.goto('http://127.0.0.1:18090/'); await onboard(page, { email, name: 'Lata Nair', week: null });
  const at = () => page.evaluate(() => ({ url: location.href, ids: [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')).slice(0, 4).join(' ') }));
  await page.getByTestId('v6-bottombar').getByRole('button', { name: /Students/ }).click(); await b(page, /Add students$/).click(); await page.getByLabel('Student names').fill('Asha\nBela'); await page.screenshot({ path: `${OUT}b-before.png` }); keep({ name: 'b-before', ...(await at()), history: await page.evaluate(() => history.length) });
  await page.goBack(); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}b-after.png` }); keep({ name: 'b-after', ...(await at()) });
  await page.goForward(); await page.waitForTimeout(3000); await page.screenshot({ path: `${OUT}b-forward.png` }); keep({ name: 'b-forward', ...(await at()), names: await page.getByLabel('Student names').inputValue({ timeout: 1000 }).catch(() => 'gone') });
  void signIn;
});
