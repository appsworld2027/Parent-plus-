// V6-SCR-11 Verify your number. OD-5: built as V6 draws it, kept out of the live path; no code is sent and none is shown.
import { expect, test } from '@playwright/test';
import { differences, measure } from './compare';
import { PHONE_OWN, SUBJECTS, button, invited, shown, v6Screen } from './invitedBackend';

for (const [proto, subject] of SUBJECTS) test(`Verify your number matches V6 (${subject})`, async ({ page, browser }, info) => {
  await page.addInitScript(() => { (window as any).__PP_VERIFY_PREVIEW = true; });
  await invited(page, { saved: [], subject }); await shown(page, 'v6-invite'); await button(page, 'Accept and verify my number').click(); await shown(page, 'v6-verify');
  const v6 = await v6Screen(browser, 'a_verify', proto);
  // The prototype shows a made-up number and code; the product never does (no code is sent).
  await v6.evaluate(() => { const [mobile, code] = [...document.querySelectorAll<HTMLInputElement>('#p1 input')]; mobile.value = ''; code.value = ''; mobile.setAttribute('aria-label', 'Mobile number'); [...document.querySelectorAll('#p1 label')][1].textContent = 'Code'; });
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-verify]'), PHONE_OWN)).toEqual([]);
});
test('the live path never shows the code screen, also when the server still says "verify"', async ({ page }) => {
  await invited(page, { saved: [], step: 'verify' }); await shown(page, 'v6-role');
  await button(page, 'Back').click(); await shown(page, 'v6-invite');
  await expect(page.getByTestId('v6-verify')).toHaveCount(0);
  await expect(page.getByText('code', { exact: false })).toHaveCount(0);
});
