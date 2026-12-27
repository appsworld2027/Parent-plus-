// What the database took off the public page is told on Your coaching page (P125, 24 Dec 2026, provisional); the row in Notifications is in notif.spec.ts. V6 draws neither, so there is nothing to compare; both use V6's own parts.
import { expect, test } from '@playwright/test';
import { SUBJECTS, button, cutOff, go, open } from './identityFixture';

const TAKEN = 'Taken off your page: area. It may name a child or show a private detail. You can write it again below.', OFF = 'Your page went off: what you teach may name a child or show a private detail. Publish to put it back.';
test('a detail taken off: said beside Live', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, removed: ['area'] }); await go(page, 'page');
  await expect(page.getByText(TAKEN)).toBeVisible(); await expect(button(page, 'Unpublish')).toBeVisible(); expect(await cutOff(page, 'page')).toEqual([]);
});
test('the page went off: said beside Draft, and gone after Publish', async ({ page }) => {
  await open(page, SUBJECTS[0], { removed: ['activity', 'area'] }); await go(page, 'page');
  await expect(page.getByText(OFF)).toBeVisible(); await button(page, 'Publish my page').click(); await button(page, 'Share it now').click(); await button(page, 'Back').click(); await expect(button(page, 'Unpublish')).toBeVisible(); await expect(page.getByText(OFF)).toHaveCount(0);
});
test('nothing taken off: no line and no row', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'page'); await expect(page.getByText(/Taken off your page|went off/)).toHaveCount(0);
});
test('what cannot be written on this screen is not said to be', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, removed: ['about', 'area'] }); await go(page, 'page');
  await expect(page.getByText('Taken off your page: about your classes, area. It may name a child or show a private detail.', { exact: true })).toBeVisible(); await expect(page.getByText(/write it again below/)).toHaveCount(0);
});
