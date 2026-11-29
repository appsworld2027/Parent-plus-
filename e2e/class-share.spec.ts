// Browser tests for docs/product/coach-plus-class-share/ACCEPTANCE.md (AC-01..AC-13). Fictional data, fixture backend.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

async function open(page: Page) {
  await page.addInitScript(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(String(u)); return null; }) as typeof window.open; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await page.getByRole('button', { name: /^Attendance for Fictional Clay Class/ }).click();
  await expect(page.getByText(/marked$/)).toBeVisible();
}
async function saveAttendance(page: Page) {
  await page.getByRole('button', { name: 'Mark all present', exact: true }).click();
  await page.getByRole('button', { name: 'Save attendance to class' }).click();
  await expect(page.getByText(/Attendance saved to your class/).first()).toBeVisible();
}
test('AC-01/02 the kit is hidden until the coach saves attendance, and opening it marks no one present', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('class-close-kit')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Fictional Ria: present' })).toHaveAttribute('aria-checked', 'false');
  await saveAttendance(page);
  await expect(page.getByTestId('class-close-kit')).toBeVisible();
});
test('AC-03/04/05/11 notice a present child, tap chips, save a private note once', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await expect(page.getByTestId('notice-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Fictional Ria: Joined in' }).click();
  await page.getByRole('button', { name: 'Fictional Ria: Tried something new' }).click();
  await page.getByRole('button', { name: 'Save notes', exact: true }).click();
  await expect(page.getByText(/Saved 1 private note\. Only you can see them\./)).toBeVisible();
  await expect(page.getByText('Fictional Ria · saved')).toBeVisible();
  const saved = await page.evaluate(() => (window as any).__coachFixture.observations.map((o: any) => ({ note: o.note, status: o.status, audience: o.audience })));
  expect(saved).toEqual([{ note: 'Joined in today. Tried something new.', status: 'recorded', audience: 'student' }]);
});
test('AC-05 a failed save keeps the taps and says so; retry then saves', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await page.getByRole('button', { name: 'Fictional Ria: Focused well' }).click();
  await page.evaluate(() => { (window as any).__coachFixture.failObservation = true; });
  await page.getByRole('button', { name: 'Save notes', exact: true }).click();
  await expect(page.getByText(/1 could not be saved; your taps are kept/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fictional Ria: Focused well' })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { (window as any).__coachFixture.failObservation = false; });
  await page.getByRole('button', { name: 'Save notes', exact: true }).click();
  await expect(page.getByText(/Saved 1 private note/)).toBeVisible();
});
test('AC-06/09/10 draft, preview and share: group text has no child name; the link is wa.me with the text; nothing is sent before Share', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await expect(page.getByRole('button', { name: 'Share on WhatsApp' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Draft update' }).click();
  const box = page.getByLabel('Class update text'); await expect(box).toHaveValue(/Fictional Clay Class/); await expect(box).toHaveValue(/1 child joined today/);
  expect(await page.evaluate(() => (window as any).__opened.length)).toBe(0);
  await page.getByRole('button', { name: 'Preview update' }).click();
  await expect(page.getByTestId('update-preview')).toBeVisible();
  await expect((await box.inputValue())).not.toContain('Fictional Ria');
  await page.getByRole('button', { name: 'Share on WhatsApp' }).click();
  const opened = await page.evaluate(() => (window as any).__opened as string[]); expect(opened).toHaveLength(1);
  expect(opened[0].startsWith('https://wa.me/?text=')).toBe(true); expect(decodeURIComponent(opened[0])).toContain('1 child joined today');
  expect(opened[0]).not.toContain('Ria');
});
test('AC-07/08 empty text, 501 characters and a child name are refused with no link', async ({ page }) => {
  await open(page); await saveAttendance(page);
  const box = page.getByLabel('Class update text');
  await expect(page.getByRole('button', { name: 'Preview update' })).toBeDisabled();
  await box.fill('Great work Fictional Ria today');
  await expect(page.getByText(/seems to name a child/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Preview update' })).toBeDisabled();
  await box.fill('a'.repeat(500)); await expect(page.getByRole('button', { name: 'Preview update' })).toBeEnabled();
  await box.fill('a'.repeat(501)); await expect(page.getByText('Use up to 500 characters.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Preview update' })).toBeDisabled();
  expect(await page.evaluate(() => (window as any).__opened.length)).toBe(0);
});
test('AC-10 unsafe characters are encoded in the link, not interpreted', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await page.getByLabel('Class update text').fill('<script>alert(1)</script> & 100% fun');
  await page.getByRole('button', { name: 'Preview update' }).click(); await page.getByRole('button', { name: 'Share on WhatsApp' }).click();
  const opened = await page.evaluate(() => (window as any).__opened as string[]);
  expect(opened[0]).not.toContain('<'); expect(decodeURIComponent(opened[0].split('text=')[1])).toBe('<script>alert(1)</script> & 100% fun');
});
test('AC-11 a rapid double tap on Save notes records one observation', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await page.getByRole('button', { name: 'Fictional Ria: Helped a friend' }).click();
  await page.getByRole('button', { name: 'Save notes', exact: true }).dblclick();
  await expect(page.getByText(/Saved 1 private note/)).toBeVisible();
  expect(await page.evaluate(() => (window as any).__coachFixture.observations.length)).toBe(1);
});
test('DEV kit fits 320, 390, 768 and 1440 px without sideways scrolling', async ({ page }) => {
  await open(page); await saveAttendance(page);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByTestId('class-close-kit').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await expect(page.getByRole('button', { name: 'Draft update' })).toBeVisible();
  }
});
test('A11Y chips and buttons work from the keyboard', async ({ page }) => {
  await open(page); await saveAttendance(page);
  const chip = page.getByRole('button', { name: 'Fictional Ria: Joined in' }); await chip.focus(); await page.keyboard.press('Space');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  const save = page.getByRole('button', { name: 'Save notes', exact: true }); await save.focus(); await page.keyboard.press('Enter');
  await expect(page.getByText(/Saved 1 private note/)).toBeVisible();
});
test('REG attendance stays saved and unchanged after using the kit; reopening shows the same marks', async ({ page }) => {
  await open(page); await saveAttendance(page);
  await page.getByRole('button', { name: 'Fictional Ria: Joined in' }).click(); await page.getByRole('button', { name: 'Save notes', exact: true }).click();
  await expect(page.getByText(/Saved 1 private note/)).toBeVisible();
  await page.getByRole('button', { name: 'Reopen saved attendance' }).click();
  await expect(page.getByRole('radio', { name: 'Fictional Ria: present' })).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => Object.values((window as any).__coachFixture.attendance).flatMap((m: any) => Object.values(m)))).toEqual(['present']);
});
