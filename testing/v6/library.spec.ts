// V6-SCR-31 Library compared with the locked prototype, tab by tab and subject by subject. V6-ACT-12, 13, 14, 16, 17, 18.
import { expect, test } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import { account, openLibrary, signIn, SUBJECTS } from './lookFixture';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
const TABS = [['avatars', 'Avatars'], ['themes', 'Themes'], ['palettes', 'Colours'], ['fonts', 'Fonts & tone']] as const;
/** The prototype's cards have no label of their own; give them the app's: the bold name, plus what a theme fits. */
const label = () => {
  for (const b of document.querySelectorAll('#p1 .scr > button.c')) {
    const name = b.querySelector('b')!.textContent!, fits = b.querySelector('.m')?.textContent;
    b.setAttribute('aria-label', fits?.startsWith('Fits: ') ? `${name}, ${fits.slice(6)}` : name);
  }
};
for (const [code, v6Code, gender] of SUBJECTS) {
  test(`all four tabs match V6: ${code}`, async ({ page, browser }, info) => {
    await signIn(page, account(code, gender)); await openLibrary(page);
    for (const [tab, name] of TABS) {
      await page.getByRole('button', { name, exact: true }).click(); await page.mouse.move(0, 0);
      const v6 = await prototype(browser, 'library', { state: `S.exp='${v6Code}';S.libtab='${tab}'` }); await v6.evaluate(label);
      await v6.locator('#p1').screenshot({ path: info.outputPath(`${tab}-v6.png`) }); await page.screenshot({ path: info.outputPath(`${tab}-app.png`) });
      expect.soft(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-library]'), PHONE_OWN), tab).toEqual([]);
      await v6.close();
    }
  });
}
test('a theme chosen here is the theme on Make it yours, and Back returns there', async ({ page }) => {
  const coach = account('drawing', 'F'); await signIn(page, coach); await openLibrary(page);
  await page.getByRole('button', { name: 'Themes', exact: true }).click();
  await page.getByRole('button', { name: 'Ink Night, Ink and calligraphy', exact: true }).click();
  await expect.poll(() => coach.look?.theme_id).toBe('theme:drawing.ink-night');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ink Night, Ink and calligraphy', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
