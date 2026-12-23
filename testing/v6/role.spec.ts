// V6-SCR-12 Your role, and V6-SCR-13 the invited coach's profile (the same body as V6-SCR-03).
import { expect, test } from '@playwright/test';
import { differences, measure } from './compare';
import { PHONE_OWN, SUBJECTS, button, invited, shown, v6Screen } from './invitedBackend';

for (const [proto, subject] of SUBJECTS) test(`Your role matches V6 (${subject})`, async ({ page, browser }, info) => {
  await invited(page, { saved: [], subject, step: 'role' }); await shown(page, 'v6-role'); await expect(page.getByText('Your account is connected', { exact: false })).toHaveCount(0); // the sign-in message has gone
  const v6 = await v6Screen(browser, 'a_role', proto);
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-role]'), PHONE_OWN)).toEqual([]);
});
test('asking the owner to change the role sends one request and stays; Looks right saves the place', async ({ page }) => {
  const fake = await invited(page, { saved: [], step: 'role' }); await shown(page, 'v6-role');
  await button(page, 'Ask the owner to change it').click();
  await expect(page.getByTestId('v6-role').getByText('Request sent to the owner', { exact: true })).toBeVisible(); expect(fake.asked).toBe(1);
  await button(page, 'Looks right').click(); await shown(page, 'v6-profile'); expect(fake.saved).toEqual(['profile']);
});
for (const [proto, subject] of SUBJECTS) test(`Your profile (invited) matches V6 (${subject})`, async ({ page, browser }, info) => {
  await invited(page, { saved: [], subject, step: 'profile', suggested: 'Ananya' }); await shown(page, 'v6-profile');
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya');
  await page.getByRole('checkbox', { name: { drawing: 'Drawing & Art', phonetics: 'Phonetics & Reading', gymnastics: 'Gymnastics', football: 'Football' }[subject], exact: true }).click(); await page.mouse.move(0, 0);
  const v6 = await v6Screen(browser, 'a_profile', proto);
  await v6.evaluate(() => { const name = document.querySelector<HTMLInputElement>('#p1 input')!; name.value = 'Ananya'; name.setAttribute('aria-label', 'Name'); document.querySelectorAll<HTMLInputElement>('#p1 input')[1].placeholder = 'e.g. Coach Ananya, Ananya Ma’am'; });
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-profile]'), PHONE_OWN)).toEqual([]);
});
