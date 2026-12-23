// V6-SCR-31 Library compared with the locked prototype, tab by tab and subject by subject. V6-ACT-12, 13, 14, 16, 17, 18.
import { expect, test } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import { account, openLibrary, signIn, SUBJECTS } from './lookFixture';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
// The sample coach V6 names on each subject's screens.
const NAMES: Record<string, string> = { drawing: 'Ananya', phonetics: 'Neha', gymnastics: 'Arjun', football: 'Rahul' };
const TABS = [['avatars', 'Avatars'], ['themes', 'Themes'], ['palettes', 'Colours'], ['fonts', 'Fonts & tone']] as const;
for (const [code, v6Code, gender] of SUBJECTS) {
  test(`all four tabs match V6: ${code}`, async ({ page, browser }, info) => {
    await signIn(page, { ...account(code, gender), name: NAMES[code] }); await openLibrary(page);
    for (const [tab, name] of TABS) {
      await page.getByRole('button', { name, exact: true }).click(); await page.mouse.move(0, 0);
      const v6 = await prototype(browser, 'library', { state: `S.exp='${v6Code}';S.libtab='${tab}'` });
      await v6.locator('#p1').screenshot({ path: info.outputPath(`${tab}-v6.png`) }); await page.screenshot({ path: info.outputPath(`${tab}-app.png`) });
      expect.soft(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-library]'), PHONE_OWN), tab).toEqual([]);
      await v6.close();
    }
  });
}
test('a theme chosen here is the theme on Make it yours, and Back returns there', async ({ page }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openLibrary(page);
  await page.getByRole('button', { name: 'Themes', exact: true }).click();
  await page.getByRole('radio', { name: /^Ink Night/ }).click();
  await expect.poll(() => coach.look?.theme_id).toBe('theme:drawing.ink-night');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('radio', { name: /^Ink Night/ })).toHaveAttribute('aria-checked', 'true');
});
