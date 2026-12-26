// V6-SCR-09 Make it yours compared with the locked prototype, and its rules. V6-ACT-12 to 17, 19; V6-R-39.
import { expect, test } from '@playwright/test';
import { SUBJECTS as SUBJECTS6 } from './classesFixture';
import { differences, measure, prototype } from './compare';
import { account, openPersonalise, signIn, SUBJECTS } from './lookFixture';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
const CHOICES = ['Woman, bun', 'Rose', 'Friendly', 'Clean sans'];

for (const [code, v6Code, gender] of SUBJECTS) {
  const name = SUBJECTS6.find(s => s[0] === code)![2]; // V6.4's preview greets the coach
  test(`matches V6 in words, place, size and colour: ${code}`, async ({ page, browser }, info) => {
    await signIn(page, { ...account(code, gender), name }); await openPersonalise(page); await page.mouse.move(0, 0);
    const v6 = await prototype(browser, 'personalise', { state: `S.exp='${v6Code}'` });
    await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
    expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-personalise]'), PHONE_OWN)).toEqual([]);
  });
}
test('a choice made in one browser appears in a second one signed in as the same coach', async ({ page, browser }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openPersonalise(page);
  for (const name of CHOICES) await page.getByRole('radio', { name, exact: true }).click();
  await expect.poll(() => coach.look?.font_id).toBe('font:clean');
  const second = await (await browser.newContext({ viewport: { width: 390, height: 812 } })).newPage();
  await signIn(second, coach); await openPersonalise(second);
  for (const name of CHOICES) await expect(second.getByRole('radio', { name, exact: true })).toHaveAttribute('aria-checked', 'true');
});
test('offline: the choice stays chosen, says it is not saved, and is saved when the connection returns', async ({ page, context }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openPersonalise(page);
  coach.offline = true; await page.getByRole('radio', { name: 'Professional', exact: true }).click();
  await expect(page.getByText('Not saved yet. We will try again.', { exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Professional', exact: true })).toHaveAttribute('aria-checked', 'true');
  coach.offline = false; await context.setOffline(true); await context.setOffline(false);
  await expect.poll(() => coach.look?.tone_id).toBe('tone:professional');
  await expect(page.getByText('Not saved yet. We will try again.', { exact: true })).toHaveCount(0);
});
for (const width of [320, 390, 430]) test(`nothing is cut off at ${width} wide, also for a coach who had Large before V6.5: everyone has one text size (V6-R-72)`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await signIn(page, account('phonetics', 'F', { size_id: 'size:L' })); await openPersonalise(page);
  for (const [role, name] of [['button', /^Browse the full library/], ['button', 'Continue to Today'], ['button', 'Reset to the original look'], ['radio', 'Professional'], ['radio', 'Clean sans']] as const) {
    const box = (await page.getByRole(role, { name, exact: true }).boundingBox())!;
    expect(box.x, String(name)).toBeGreaterThanOrEqual(0); expect(box.x + box.width, String(name)).toBeLessThanOrEqual(width);
  }
  await expect(page.getByText('Text size', { exact: true })).toHaveCount(0); await expect(page.getByRole('radio', { name: 'Friendly', exact: true }).getByText('Friendly')).toHaveCSS('font-size', '12.5px');
});
