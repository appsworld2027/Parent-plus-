// V6-SCR-39, the one quiet way to correct what parents read (05-DECISIONS section 1 ruling 3). V6 draws no such row, so there is nothing to compare.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, calls, cutOff, go, open } from './identityFixture';

const names = ['Beginners · Ages 5–7', 'Intermediate · Ages 8–10', 'Advanced · Ages 11+'];
const row = (page: import('@playwright/test').Page) => page.getByRole('button', { name: /^Correct what parents read/ });

test('closed until asked for, then every class and the three facts', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page');
  await expect(page.getByTestId('v6-correct')).toHaveCount(0);
  await row(page).click();
  for (const n of names) await expect(button(page, `Leave ${n} off`)).toBeVisible();
  await expect(page.getByLabel('Ages', { exact: true })).toHaveValue('5 – 12 years');
  await expect(page.getByLabel('Area', { exact: true })).toHaveValue('Indiranagar, Bengaluru');
  await expect(page.getByLabel('Fee note', { exact: true })).toHaveValue('');
  await expect(page.getByTestId('v6-correct-unsure')).toHaveCount(0);
});
test('a class left off a live page stays off, and can be shown again', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page'); await row(page).click();
  await button(page, `Leave ${names[1]} off`).click();
  await expect(button(page, `Show ${names[1]}`)).toBeVisible();
  const puts = (await calls(page)).filter(c => c.name === 'set_batch_on_page');
  expect(puts.at(-1)!.body).toMatchObject({ p_batch: 'b2', p_show: false });
  await button(page, `Show ${names[1]}`).click();
  await expect(button(page, `Leave ${names[1]} off`)).toBeVisible();
});
test('on a draft, a class left off is recorded so Publish does not add it', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await row(page).click();
  await button(page, `Leave ${names[2]} off`).click();
  await expect(button(page, `Show ${names[2]}`)).toBeVisible();
  await button(page, 'Publish my page').click();
  await expect(page.getByTestId('v6-published')).toBeVisible();
  const last = (await calls(page)).filter(c => c.name === 'set_batch_on_page' && c.body.p_batch === 'b3').at(-1)!;
  expect(last.body.p_show).toBe(false);
});
test('before the database can record it, it says so and does not add the class straight back', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, noLeftOffColumn: true }); await go(page, 'page'); await row(page).click();
  await expect(page.getByTestId('v6-correct-unsure')).toContainText('may come back');
  for (const n of names) { await button(page, `Leave ${n} off`).click(); await expect(button(page, `Show ${n}`)).toBeVisible(); }
  await page.waitForTimeout(500);
  for (const n of names) await expect(button(page, `Show ${n}`)).toBeVisible();
});
test('saving the facts republishes a live page', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page'); await row(page).click();
  await page.getByLabel('Area', { exact: true }).fill('Koramangala');
  await page.getByLabel('Fee note', { exact: true }).fill('1500 a month');
  await button(page, 'Save').click();
  await expect(page.getByTestId('v6-toast')).toContainText('Saved');
  const done = (await calls(page)).map(c => c.name);
  expect(done.indexOf('publish_coach_page')).toBeGreaterThan(done.indexOf('save_coach_page'));
  expect((await calls(page)).find(c => c.name === 'save_coach_page')!.body).toMatchObject({ p_area: 'Koramangala', p_price_note: '1500 a month' });
});
test('saving on a draft does not publish it', async ({ page }) => {
  await open(page, SUBJECTS[0]); await go(page, 'page'); await row(page).click();
  await page.getByLabel('Area', { exact: true }).fill('Koramangala');
  await button(page, 'Save').click();
  await expect(page.getByTestId('v6-toast')).toContainText('Saved');
  expect((await calls(page)).map(c => c.name)).not.toContain('publish_coach_page');
});
test('a street address is refused and nothing is sent', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page'); await row(page).click();
  await page.getByLabel('Area', { exact: true }).fill('12 Fictional Road');
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toContainText('area');
  expect((await calls(page)).map(c => c.name)).not.toContain('save_coach_page');
});
for (const width of [320, 430]) test(`nothing is cut off at ${width} wide, text size L`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await open(page, SUBJECTS[2], { live: true, size: 'L', noLeftOffColumn: true }); await go(page, 'page'); await row(page).click();
  await expect(button(page, 'Save')).toBeVisible();
  expect(await cutOff(page, 'page')).toEqual([]);
});
test('saving names any of the coach’s own words it could not keep', async ({ page }) => {
  await open(page, SUBJECTS[0], { values: { activity: 'Art', about: 'Call me on 9876543210 about classes for children.' } }); await go(page, 'page'); await row(page).click();
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toContainText('about your classes');
});
test('a leave-off that fails half way says the class is still to be shown', async ({ page }) => {
  await open(page, SUBJECTS[0], { failLeaveOff: true }); await go(page, 'page'); await row(page).click();
  await button(page, `Leave ${names[0]} off`).click();
  await expect(page.getByRole('alert')).toContainText(`${names[0]} is still set to be shown`);
});
