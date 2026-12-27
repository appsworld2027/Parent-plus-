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
// Every word and control stays inside the phone's width, at the narrowest and widest phones and every text size.
for (const width of [320, 430]) for (const size of ['M', 'L' /* chosen before V6.5: nothing changes any more */]) test(`nothing is cut off at ${width} wide with text size ${size}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await signIn(page, account('gymnastics', 'M', { size_id: `size:${size}` })); await openLibrary(page);
  for (const [, name] of TABS) {
    await page.getByRole('button', { name, exact: true }).click();
    const outside = await page.getByTestId('v6-library').evaluate((root, wide) => {
      const bad: string[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.left < -0.5 || r.right > wide + 0.5) bad.push(n.textContent!);
      }
      return bad;
    }, width);
    expect(outside, name).toEqual([]);
  }
});
