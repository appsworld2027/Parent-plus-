// V6-SCR-03 Your profile and V6-SCR-04 Name your academy, compared with the locked prototype, and their rules.
// V6-R-09 (up to 3, first one leads), V6-R-10 (Other subjects), V6-R-11 (academy search), V6-ACT-07 to 10, 20, 21.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype } from './compare';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const subject = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });
async function newCoach(page: Page) {
  await backend(page, { academy: false });
  // The fixture answers inside the page, so what the app sends is noted there (this wraps the fixture's own fetch).
  await page.addInitScript(() => { const w = window as any, inner = w.fetch; w.__sent = [];
    w.fetch = (i: any, o: any) => { const u = String(i?.url ?? i); if (u.endsWith('/rpc/save_coach_profile')) w.__sent.push(JSON.parse(o?.body ?? '{}')); return inner(i, o); }; });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
  await expect(page.getByTestId('v6-toast')).toHaveCount(0); // V6-ACT-02: "Signed in" lies over the screen and leaves by itself
}
async function toAcademy(page: Page) { await page.getByLabel('Name', { exact: true }).fill('Ananya'); await subject(page, 'Drawing & Art').click(); await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); }

test('Your profile matches V6', async ({ page, browser }, info) => {
  await newCoach(page); await page.getByLabel('Name', { exact: true }).fill('Ananya'); await subject(page, 'Drawing & Art').click(); await page.mouse.move(0, 0);
  const v6 = await prototype(browser, 'b_profile');
  await v6.evaluate(() => document.querySelector('#p1 input')!.setAttribute('aria-label', 'Name'));
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-profile]'), PHONE_OWN)).toEqual([]);
});
test('Name your academy matches V6', async ({ page, browser }, info) => {
  await newCoach(page); await toAcademy(page); await page.mouse.move(0, 0);
  const v6 = await prototype(browser, 'b_academy');
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, '[data-testid=v6-academy]'), PHONE_OWN)).toEqual([]);
});
test('a coach can choose three subjects, not four; the first one leads the look', async ({ page }) => {
  await newCoach(page);
  await button(page, 'Continue').click(); await expect(page.getByText('Enter your name.', { exact: true })).toBeVisible(); await expect(page.getByText('Choose at least 1 subject.', { exact: true })).toBeVisible();
  await subject(page, 'Football').click();
  await expect(subject(page, 'Football')).toHaveCSS('background-color', 'rgb(182, 240, 74)');
  await button(page, '+ Other').click(); await page.getByLabel('Search subjects', { exact: true }).fill('cri'); await subject(page, 'Cricket').click();
  await expect(subject(page, 'Cricket ✓')).toBeVisible();
  await subject(page, 'Gymnastics').click(); await subject(page, 'Drawing & Art').click();
  await expect(page.getByText('You can choose up to 3', { exact: true })).toBeVisible(); await expect(subject(page, 'Drawing & Art')).toHaveAttribute('aria-checked', 'false');
});
test('a coach continues without a gender, and the profile is saved in the order chosen', async ({ page }) => {
  await newCoach(page);
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await subject(page, 'Phonetics & Reading').click(); await subject(page, 'Drawing & Art').click();
  await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  // No gender is sent as null: the function takes null, M or F and would refuse an empty text.
  expect(await page.evaluate(() => (window as any).__sent)).toEqual([expect.objectContaining({ p_gender: null, p_expertise: ['phonetics', 'drawing'] })]);
});
test('academy name: suggestions, clear, and an empty name is explained', async ({ page }) => {
  await newCoach(page); await toAcademy(page);
  const name = page.getByLabel('Academy name', { exact: true });
  await expect(name).toHaveValue('Ananya’s Drawing Classes');
  await button(page, 'Ananya’s Drawing Studio').click(); await expect(name).toHaveValue('Ananya’s Drawing Studio');
  await button(page, 'Clear').click(); await expect(name).toHaveValue(''); await button(page, 'Continue').click();
  await expect(page.getByText('Enter your academy name.', { exact: true })).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya');
});
