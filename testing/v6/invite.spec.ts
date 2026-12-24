// V6-SCR-10 Your invitation, compared with the locked prototype, and its rules (V6-ACT-23, 24).
import { expect, test } from '@playwright/test';
import { differences, measure } from './compare';
import { PHONE_OWN, SUBJECTS, TOKEN, button, invited, shown, v6Screen } from './invitedBackend';

for (const [proto, subject] of SUBJECTS) test(`Your invitation matches V6 (${subject})`, async ({ page, browser }, info) => {
  await invited(page, { saved: [], subject }); await shown(page, 'v6-invite');
  const v6 = await v6Screen(browser, 'a_invite', proto);
  await v6.evaluate(() => { const b = [...document.querySelectorAll('#p1 button')].find(e => /Accept and verify/.test(e.textContent ?? ''))!; b.textContent = 'Accept'; }); // no number is asked (OD-5, QA-DEF-14403)
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-invite]'), PHONE_OWN)).toEqual([]);
});
test('QA-DEF-14403: no number is asked, so the button promises none', async ({ page }) => { await invited(page); await shown(page, 'v6-invite'); await expect(button(page, 'Accept')).toBeVisible(); await expect(page.getByText(/verify/i)).toHaveCount(0); });
test('accepting goes to Your role, stepping over the code screen; a double tap accepts once', async ({ page }) => {
  const fake = await invited(page); await shown(page, 'v6-invite');
  expect(fake.accepted).toBeUndefined();
  await button(page, 'Accept').dblclick();
  await shown(page, 'v6-role'); expect(fake.accepted).toBe(1);
  await expect(page.getByText('demo code', { exact: false })).toHaveCount(0);
});
for (const [status, words] of [['expired', 'This invite has expired.'], ['used', 'This invite was already used.'], ['revoked', 'The academy has withdrawn this invite.'], ['wrong', 'This invite is not for this account']] as const)
  test(`a ${status} invite says so calmly and names no academy`, async ({ page }) => {
    await invited(page, { saved: [], status }); await shown(page, 'v6-invite-bad');
    await expect(page.getByText(words, { exact: false })).toBeVisible();
    await expect(page.getByText('Sunrise', { exact: false })).toHaveCount(0);
    await button(page, 'Close').click(); await expect(page.getByTestId('v6-invite-bad')).toHaveCount(0);
  });
test('a failed accept changes nothing and can be tried again', async ({ page }) => {
  const fake = await invited(page, { saved: [], acceptFails: true }); await shown(page, 'v6-invite');
  await button(page, 'Accept').click();
  await expect(page.getByText('We could not add you just now.', { exact: false })).toBeVisible();
  fake.acceptFails = false; await button(page, 'Accept').click(); await shown(page, 'v6-role');
});
test('closing the browser loses nothing: the link is kept and the coach returns to the same step', async ({ page }) => {
  await invited(page); await shown(page, 'v6-invite'); await button(page, 'Accept').click(); await shown(page, 'v6-role');
  expect(await page.evaluate(() => localStorage.getItem('parentplus.coach-invite'))).toBe(TOKEN);
  await page.reload(); await shown(page, 'v6-role');
  expect(page.url()).not.toContain(TOKEN);
});
test('nothing of the invite is left on the device once the link is closed', async ({ page }) => {
  await invited(page); await shown(page, 'v6-invite'); await button(page, 'Back').click();
  await expect(page.getByTestId('v6-invite')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('parentplus.coach-invite'))).toBeNull();
});
