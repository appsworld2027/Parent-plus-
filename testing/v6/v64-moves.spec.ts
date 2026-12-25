// V6.4 around the sheet: Help on Your coaching page is ready (CHG-08), the same time on Your week (CHG-03), Back on Building (CHG-04), Profile and Skip (CHG-07),
// the place in a long page kept (CHG-10) and Looks good to Today (CHG-18), beside the locked prototype. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { differences, measure } from './compare';
import { SUBJECTS, button, compare, protoScreen, toReview, type Subject } from './week-support';

async function toReady(page: Page, who: Subject = SUBJECTS[0]) {
  await toReview(page, who, 'Mon Wed Fri 4pm Beginners'); await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15_000 }); await expect(page.getByTestId('v6-profprev')).toBeVisible();
}
const help = (page: Page) => page.getByTestId('v6-help'), down = (page: Page) => page.getByTestId('v6-body').last().evaluate(e => Math.round(e.scrollTop));

for (const who of SUBJECTS) test(`${who.id}: Help matches V6: as it opens, an answer, no answer (CHG-08)`, async ({ page, browser }, info) => {
  test.setTimeout(90_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, who); await button(page, 'Help').click(); await expect(help(page)).toBeVisible();
  for (const [name, ask] of [['open', ''], ['answer', 'How do I use the QR code?'], ['none', 'What fee should I charge?']]) {
    if (ask) { await page.getByLabel('Ask a question about this screen', { exact: true }).fill(ask); await button(page, 'Ask').click(); }
    // The window alone: the page behind it is compared in page-ready.spec.ts. A closed question's answer is in V6's page too, unseen.
    const v6 = await protoScreen(browser, who, 'profprev'); await v6.evaluate(`act('helpgo',1);helpQ=${JSON.stringify(ask)};render()`); await v6.evaluate(() => { document.querySelectorAll('#p1 .hlp details:not([open]) p').forEach(e => e.remove()); (document.activeElement as HTMLElement | null)?.blur(); });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await v6.locator('#p1').screenshot({ path: info.outputPath(`${name}-v6.png`) }); await page.screenshot({ path: info.outputPath(`${name}-app.png`) });
    expect.soft(differences(await measure(v6, '#p1 .hov'), (await measure(page, '[data-testid=v6-help]')).filter(i => i.kind !== 'picture'), []), name).toEqual([]);
  }
});
test('Help never makes an answer up, opens each group, and closes by cross, Back and Escape with the focus on Help again (CHG-08, V6-R-64)', async ({ page }) => {
  await toReady(page); await button(page, 'Help').click(); const ask = page.getByLabel('Ask a question about this screen', { exact: true });
  await ask.fill('Can you give me a discount?'); await ask.press('Enter'); await expect(help(page).getByText('No answer for that yet', { exact: true })).toBeVisible();
  for (const group of ['Profile', 'WhatsApp', 'QR code', 'Set up']) { await help(page).getByRole('button', { name: group, exact: true }).click(); await expect(help(page).getByRole('button', { name: group, exact: true })).toHaveAttribute('aria-pressed', 'true'); }
  await button(page, 'Close help').click(); await expect(help(page)).toHaveCount(0); await expect(button(page, 'Help')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(help(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(help(page)).toHaveCount(0); await expect(button(page, 'Help')).toBeFocused();
  await button(page, 'Help').click(); await page.goBack(); await expect(help(page)).toHaveCount(0); await expect(page.getByTestId('v6-profprev')).toBeVisible();
});
for (const who of SUBJECTS) test(`${who.id}: Your week with two classes at the same time matches V6 (CHG-03)`, async ({ page, browser }, info) => {
  const words = 'Mon Wed Fri 4pm Beginners, Mon Wed 4:30pm Intermediate, Sat 10am Advanced'; await toReview(page, who, words); await expect(page.getByText(/^Same time as/).first()).toBeVisible();
  await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 10_000 }); expect(await compare(page, await protoScreen(browser, who, 'b_review', `S.sessions=parseWeek('${words}');`), 'v6-b_review', n => info.outputPath(n))).toEqual([]);
});
test('Building: Back goes to the classes, which are saved (CHG-04)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon Wed Fri 4pm Beginners'); await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 });
  await button(page, 'Back to your classes').click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByTestId('v6-b_schedule')).toHaveCount(0);
});
test('Looks good goes to Today, not to Make it yours (CHG-18)', async ({ page }) => {
  await toReady(page); await expect(button(page, 'Edit with the full library')).toHaveCount(0); await button(page, 'Looks good').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('Edit my profile look, a choice far down keeps the place, Profile goes back to the page and Skip to Today, on Library too (CHG-07, 09, 10; V6-R-65)', async ({ page }) => {
  await toReady(page); await button(page, 'Edit my profile look').click(); await expect(page.getByTestId('v6-personalise')).toBeVisible();
  const pro = page.getByRole('radio', { name: 'Professional', exact: true }); await pro.scrollIntoViewIfNeeded(); expect(await down(page)).toBeGreaterThan(200); const before = (await pro.boundingBox())!.y; // the headline above can take one line more: what must not move is the choice under the finger
  await pro.click(); await expect(pro).toHaveAttribute('aria-checked', 'true'); await page.waitForTimeout(500); expect(await down(page)).toBeGreaterThan(200); expect(Math.abs((await pro.boundingBox())!.y - before)).toBeLessThan(3);
  await button(page, 'Back to your profile').click(); await expect(page.getByTestId('v6-profprev')).toBeVisible();
  await button(page, 'Edit my profile look').click(); await page.getByRole('button', { name: /^Browse the full library/ }).click(); await expect(page.getByTestId('v6-library')).toBeVisible();
  await button(page, 'Back to your profile').click(); await expect(page.getByTestId('v6-profprev')).toBeVisible();
  await button(page, 'Edit my profile look').click(); await button(page, 'Skip to Today').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
