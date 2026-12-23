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
test('the hint uses the name the coach typed, never a sample name', async ({ page }) => {
  await newCoach(page);
  const call = page.getByLabel('What kids and parents call you', { exact: true });
  await expect(call).toHaveAttribute('placeholder', '');
  await page.getByLabel('Name', { exact: true }).fill('Farida Khan'); await expect(call).toHaveAttribute('placeholder', 'e.g. Coach Farida, Farida Ma’am');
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

// LANES rule 2: all four subjects, both screens; the first subject chosen is the one that leads.
// Each persona's own name is typed, so the hint and the suggested names are shown to follow what the coach wrote.
for (const [key, chip, id, name] of [['drawing', 'Drawing & Art', 'drawing', 'Ananya'], ['phonetics', 'Phonetics & Reading', 'phonetics', 'Neha'], ['gym', 'Gymnastics', 'gymnastics', 'Arjun'], ['football', 'Football', 'football', 'Rahul']] as const) {
  test(`both screens match V6 for ${id}`, async ({ page, browser }, info) => {
    await newCoach(page); await page.getByLabel('Name', { exact: true }).fill(name); await subject(page, chip).click(); await page.mouse.move(0, 0);
    const shot = async (screen: 'profile' | 'academy') => {
      const v6 = await prototype(browser, `b_${screen}`, { state: `S.exp='${key}';S.teach=['${key}']` });
      if (screen === 'profile') await v6.evaluate(() => document.querySelector('#p1 input')!.setAttribute('aria-label', 'Name'));
      await v6.locator('#p1').screenshot({ path: info.outputPath(`v6-${screen}.png`) }); await page.screenshot({ path: info.outputPath(`app-${screen}.png`) });
      expect(differences(await measure(v6, '#p1'), await measure(page, `[data-testid=v6-${screen}]`), PHONE_OWN), screen).toEqual([]);
      await v6.close();
    };
    await shot('profile'); await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await page.mouse.move(0, 0); await shot('academy');
  });
}
// Nothing runs off the side of a narrow or a wide phone.
for (const width of [320, 430]) {
  test(`nothing is cut off at ${width} points wide`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 812 });
    const inside = () => page.evaluate(w => [...document.querySelectorAll('[data-testid^=v6-] *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('svg') && (r.right > w + 1 || r.left < -1); }).map(e => e.textContent?.slice(0, 40)), width);
    await newCoach(page); await page.getByLabel('Name', { exact: true }).fill('Ananya'); await subject(page, 'Phonetics & Reading').click();
    await page.screenshot({ path: info.outputPath('profile.png') }); expect(await inside()).toEqual([]);
    await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
    await page.screenshot({ path: info.outputPath('academy.png') }); expect(await inside()).toEqual([]);
  });
}
// Item 5: leaving and coming back continues at the same step with what was typed.
test('reopening continues at the same step with the typed values', async ({ page }) => {
  await newCoach(page);
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await page.getByLabel('What kids and parents call you', { exact: true }).fill('Ananya Ma’am'); await subject(page, 'Football').click(); await page.getByRole('radio', { name: 'Female', exact: true }).click();
  await page.waitForTimeout(1200); await page.reload(); await expect(page.getByTestId('v6-profile')).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya'); await expect(page.getByLabel('What kids and parents call you', { exact: true })).toHaveValue('Ananya Ma’am');
  await expect(subject(page, 'Football')).toBeChecked(); await expect(page.getByRole('radio', { name: 'Female', exact: true })).toBeChecked();
  await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__sent)).toEqual([expect.objectContaining({ p_gender: 'F', p_expertise: ['football'] })]);
  await page.getByLabel('Academy name', { exact: true }).fill('Ananya’s Goal School');
  await page.waitForTimeout(1200); await page.reload(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  await expect(page.getByLabel('Academy name', { exact: true })).toHaveValue('Ananya’s Goal School');
});
