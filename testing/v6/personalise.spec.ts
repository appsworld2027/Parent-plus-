// V6-SCR-09 Make it yours compared with the locked prototype, and its rules. V6-ACT-12 to 17, 19; V6-R-39.
import { expect, test } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import { account, openPersonalise, signIn, SUBJECTS } from './lookFixture';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];

/** The prototype's theme and library cards have no label of their own; give them the app's. */
const label = () => {
  for (const b of document.querySelectorAll('#p1 .th button')) b.setAttribute('aria-label', `${b.querySelector('.tt')!.firstChild!.textContent}, ${b.querySelector('.tt span')!.textContent}`);
  document.querySelector('#p1 [data-open=library]')!.setAttribute('aria-label', 'Browse the full library');
};
for (const [code, v6Code, gender] of SUBJECTS) {
  test(`matches V6 in words, place, size and colour: ${code}`, async ({ page, browser }, info) => {
    await signIn(page, account(code, gender)); await openPersonalise(page); await page.mouse.move(0, 0);
    const v6 = await prototype(browser, 'personalise', { state: `S.exp='${v6Code}'` }); await v6.evaluate(label);
    await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
    expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-personalise]'), PHONE_OWN)).toEqual([]);
  });
}
test('a choice made in one browser appears in a second one signed in as the same coach', async ({ page, browser }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openPersonalise(page);
  for (const name of ['Woman, bun', 'Rose', 'Large', 'Friendly', 'Clean sans']) await page.getByRole('button', { name, exact: true }).click();
  await expect.poll(() => coach.look?.font_id).toBe('font:clean');
  const second = await (await browser.newContext({ viewport: { width: 390, height: 812 } })).newPage();
  await signIn(second, coach); await openPersonalise(second);
  for (const name of ['Woman, bun', 'Rose', 'Large', 'Friendly', 'Clean sans']) await expect(second.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
});
test('offline: the choice stays chosen, says it is not saved, and is saved when the connection returns', async ({ page, context }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openPersonalise(page);
  coach.offline = true; await page.getByRole('button', { name: 'Professional', exact: true }).click();
  await expect(page.getByText('Not saved yet. We will try again.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Professional', exact: true })).toHaveAttribute('aria-pressed', 'true');
  coach.offline = false; await context.setOffline(true); await context.setOffline(false);
  await expect.poll(() => coach.look?.tone_id).toBe('tone:professional');
  await expect(page.getByText('Not saved yet. We will try again.', { exact: true })).toHaveCount(0);
});
for (const width of [320, 390, 430]) test(`nothing is cut off at ${width} wide with Large text`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await signIn(page, account('phonetics', 'F', { size_id: 'size:L' })); await openPersonalise(page);
  for (const name of ['Browse the full library', 'Continue to Today', 'Reset to the original look', 'Professional', 'Clean sans', 'Large']) {
    const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
    expect(box.x, name).toBeGreaterThanOrEqual(0); expect(box.x + box.width, name).toBeLessThanOrEqual(width);
  }
});
