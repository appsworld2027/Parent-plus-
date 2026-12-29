// V6-SCR-01 Welcome compared with the locked prototype, slide by slide. V6-R-08 (reduced motion), V6-R-49 (character, then app screen).
import { expect, test, type Browser } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import { SUBJECTS as COACHES, v6On } from './studentsBackend';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];

/** V6's slide still holds a photograph of its Feedback before V6.6. The app's is of today, so it is compared with V6.6's own Feedback (To parents, V6.6-CHG-50), in the same cut (welcome.photo.ts). */
async function feedbackOfV6(browser: Browser): Promise<string> {
  const v6 = await v6On(browser, COACHES[3], 'feedback', `S.fb.skills=${JSON.stringify([COACHES[3].skills[0], COACHES[3].skills[3]])};`), box = (await v6.locator('#p1').boundingBox())!; await v6.addStyleTag({ content: '#p1 nav { visibility: hidden !important }' });
  const png = await v6.screenshot({ clip: { x: box.x + 5, y: box.y + 35, width: 380, height: 686 } }); await v6.close(); return `data:image/png;base64,${png.toString('base64')}`;
}
test('all eight slides match V6 in words, place, size and colour', async ({ page, browser }, info) => {
  test.setTimeout(120_000);
  await page.clock.install({ time: new Date('2026-12-21T09:00:00+05:30') });
  await page.goto('/');
  await expect(page.getByTestId('v6-welcome')).toBeVisible();
  await page.clock.pauseAt(new Date('2026-12-21T10:00:00+05:30')); // from here time moves only when told to
  for (let i = 0; i < 400 && !(await page.getByTestId('v6-slide-0').evaluate(e => Number(getComputedStyle(e).opacity) > 0 && Number(getComputedStyle(e).opacity) < 1)); i++) await page.clock.runFor(100);
  await page.clock.runFor(2000);
  for (let n = 0; n < 8; n++) {
    const v6 = await prototype(browser, 'welcome', { ms: n * 4500 + 2200 });
    if (n === 5) await v6.evaluate(url => { const all = (0, eval)('IMG') as Record<string, string>, was = all.shot_feedback; all.shot_feedback = url; for (const e of document.querySelectorAll<HTMLElement>('#p1 .sh')) if (e.style.backgroundImage.includes(was)) e.style.backgroundImage = `url("${url}")`; }, await feedbackOfV6(browser)); // in its own list, where pixels.ts looks it up
    const diff = differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-welcome]'), PHONE_OWN);
    await info.attach(`slide-${n + 1}-v6.png`, { body: await v6.locator('#p1').screenshot({ path: info.outputPath(`slide-${n + 1}-v6.png`) }), contentType: 'image/png' });
    await info.attach(`slide-${n + 1}-app.png`, { body: await page.screenshot({ path: info.outputPath(`slide-${n + 1}-app.png`) }), contentType: 'image/png' });
    await v6.close();
    expect.soft(diff, `slide ${n + 1}`).toEqual([]);
    await page.clock.runFor(4500);
  }
});
test('without a connection Welcome says so at once, and no word, button or picture moves for it (QA-DEF-14441)', async ({ page, context }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible(); await page.waitForTimeout(800); const before = await measure(page, '[data-testid=v6-welcome]');
  await context.setOffline(true); const line = page.getByText('📡 You’re offline. Connect to the internet to go on.', { exact: true }); await expect(line).toBeVisible();
  await page.screenshot({ path: info.outputPath('welcome-offline.png') });
  await page.getByTestId('v6-offline').evaluate(e => { e.style.visibility = 'hidden'; e.querySelectorAll('*').forEach(x => { (x as HTMLElement).style.visibility = 'hidden'; }); }); // the line itself aside, all of it is as before
  expect(differences(before, await measure(page, '[data-testid=v6-welcome]'), PHONE_OWN)).toEqual([]);
  await context.setOffline(false); await expect(page.getByTestId('v6-offline')).toHaveCount(0);
});
for (const [size, width] of [['L', 320], ['M', 390]] as const) test(`the offline line on Welcome stands clear of the words and the buttons, ${width} wide (QA-DEF-14441)`, async ({ page, context }) => {
  await page.setViewportSize({ width, height: size === 'L' ? 640 : 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await expect(page.getByTestId('v6-welcome')).toBeVisible(); await context.setOffline(true);
  const line = (await page.getByTestId('v6-offline').boundingBox())!, title = (await page.getByTestId('v6-slide-0').getByRole('heading').boundingBox())!; expect(line.x).toBeGreaterThanOrEqual(0); expect(line.x + line.width).toBeLessThanOrEqual(width); expect(line.y + line.height).toBeLessThan(title.y);
  expect(await page.getByTestId('v6-offline').evaluate(e => getComputedStyle(e).backgroundColor), 'readable on the picture').toBe('rgb(8, 18, 28)');
  expect(await page.getByTestId('v6-offline').evaluate(e => { const line = e.firstElementChild!.getBoundingClientRect(), ground = e.getBoundingClientRect(); return [ground.left - line.left, ground.right - line.right, ground.top - line.top, ground.bottom - line.bottom].map(Math.round); }), 'no second frame around the line (P284)').toEqual([0, 0, 0, 0]);
});
test('Get started opens Create account; the other button opens Sign in', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Forgot password?', exact: true })).toBeVisible();
  await page.goto('/');
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await expect(page.getByLabel('Confirm password', { exact: true })).toBeVisible();
});
test('with reduced motion the first slide stays and nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText('We’ll do the rest.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('v6-slide-1')).toHaveCount(0);
});
test('a recovery address never shows Welcome', async ({ page }) => {
  await page.goto('/auth/recovery');
  await expect(page.getByRole('button', { name: 'Send recovery email', exact: true })).toBeVisible();
  await expect(page.getByTestId('v6-welcome')).toHaveCount(0);
});
