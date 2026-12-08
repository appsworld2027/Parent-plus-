// QA-DEF-509 and QA-DEF-2205 (parent) regression (P117): every parent control is at least 24x24 CSS px (WCAG 2.2 2.5.8) on Home, Week, Together,
// Explore and the child sheet, at phone and laptop sizes. Same element set as QA's hosted check (buttons, tabs, links, inputs). Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

const tooSmall = (page: Page) => page.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=tab],[role=link],[role=checkbox],[role=switch],a[href],input')]
  .map(e => ({ e: e as HTMLElement, r: (e as HTMLElement).getBoundingClientRect() }))
  .filter(({ e, r }) => r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.width < 24 || r.height < 24))
  .map(({ e, r }) => `${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`));

for (const [w, h] of [[390, 844], [1280, 800]] as const) {
  test(`QA-DEF-509 parent targets are at least 24x24 at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await parentBackend(page);
    await page.goto('/parent');
    await page.getByLabel('Email address', { exact: true }).fill('coach@example.test');
    await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
    await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
    await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
    await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
    await page.getByLabel('Child name', { exact: true }).fill('Fictional Mira');
    expect(await tooSmall(page), 'child sheet').toEqual([]);
    await page.getByRole('button', { name: 'Save child', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Choose child Fictional Mira', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'See week →', exact: true })).toBeVisible();
    expect(await tooSmall(page), 'Home').toEqual([]);
    for (const tab of ['Week', 'Together', 'Explore']) {
      await page.getByRole('tab', { name: `Parent ${tab}`, exact: true }).click();
      await page.waitForTimeout(300);
      expect(await tooSmall(page), tab).toEqual([]);
    }
  });
}

test('QA-DEF-2205 the child colour is a labelled radio group and each radio states aria-checked', async ({ page }) => {
  await parentBackend(page);
  await page.goto('/parent');
  await page.getByLabel('Email address', { exact: true }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
  await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  const group = page.getByRole('radiogroup', { name: 'Choose their colour', exact: true });
  await expect(group).toBeVisible();
  await expect(group.getByRole('radio')).toHaveCount(6);
  await expect(page.getByRole('radio', { name: 'Child colour sun', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: 'Child colour sky', exact: true })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('radio', { name: 'Child colour sky', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Child colour sky', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: 'Child colour sun', exact: true })).toHaveAttribute('aria-checked', 'false');
});
