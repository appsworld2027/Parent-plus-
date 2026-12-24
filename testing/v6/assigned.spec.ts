// V6-SCR-14 Your classes, set up by your academy, and the whole invited journey from the link to Today.
import { expect, test } from '@playwright/test';
import { differences, measure } from './compare';
import { PHONE_OWN, SUBJECTS, button, invited, shown, v6Screen, type ClassRow } from './invitedBackend';

for (const [proto, subject] of SUBJECTS) test(`Your classes matches V6 (${subject})`, async ({ page, browser }, info) => {
  const v6 = await v6Screen(browser, 'a_assigned', proto);
  // Ages come from real students, so there is always an upper age; the prototype's open-ended "11+" is written as a range.
  await v6.evaluate(() => document.querySelectorAll('#p1 .li .m').forEach(m => { m.textContent = m.textContent!.replace(/(\d+)\+$/, (_, n) => `${n}–${Number(n) + 2}`); }));
  // The classes of the prototype's own academy for this subject, as the server would report them.
  const classes: ClassRow[] = await v6.evaluate(() => [...document.querySelectorAll('#p1 .li')].map(li => {
    const [, ages] = li.querySelector('.m')!.textContent!.split(' · Ages '), nums = ages.match(/\d+/g)!.map(Number);
    return { name: li.querySelector('b')!.textContent!, days: [1, 3, 5], sessions: 3, age_min: nums[0], age_max: nums[1] ?? nums[0] };
  }));
  await invited(page, { saved: [], subject, step: 'classes', classes }); await shown(page, 'v6-assigned');
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-assigned]'), PHONE_OWN)).toEqual([]);
});
test('a coach with no class yet is told so', async ({ page }) => {
  await invited(page, { saved: [], step: 'classes' }); await shown(page, 'v6-assigned');
  await expect(page.getByText('No class is assigned to you yet.', { exact: false })).toBeVisible();
});
test('from the link to Today', async ({ page }) => {
  const fake = await invited(page, { saved: [], classes: [{ name: 'Beginners', days: [1, 3], sessions: 2, age_min: 5, age_max: 7 }] });
  await shown(page, 'v6-invite'); await button(page, 'Accept and verify my number').click();
  await shown(page, 'v6-role'); await button(page, 'Looks right').click();
  await shown(page, 'v6-profile'); await page.getByLabel('Name', { exact: true }).fill('Ananya'); await expect(page.getByRole('checkbox', { name: 'Drawing & Art', exact: true })).toBeChecked(); await button(page, 'Continue').click();
  await shown(page, 'v6-assigned'); await expect(page.getByText('2 sessions a week · 1 class', { exact: true })).toBeVisible(); await expect(page.getByText('Mon · Wed · Ages 5–7', { exact: true })).toBeVisible();
  await button(page, 'Set up my space').click();
  await expect(page.getByTestId('v6-assigned')).toHaveCount(0);
  expect(fake.saved).toEqual(['profile', 'classes', 'done']);
  expect(await page.evaluate(() => localStorage.getItem('parentplus.coach-invite'))).toBeNull();
});
