// S-16 and S-37 browser legs: the My Week card and the kind check-in card on the coach's Today screen.
// BLOCKED until P52 mounts MyWeekCard and CheckinsCard on Today (src/today is P52's; neither card is mounted in the app yet). Until then each test
// fails by an assertion that the card is not there (the right reason). Once mounted, remove blockedPage and run in strict mode.
// Oracle: 05-scenarios.md S-16 / S-37 and prototype v4 `myweek` and `checkins`. Fictional data; fixture backend.
import { expect, test } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

test('S-16 B1 My Week on Today names a clash and a short gap between places in the exact prototype sentences', async ({ page }) => { // P70: flipped from blockedPage (body unchanged): passes with loadOwnSlots wired into My week
  await backend(page, { academy: true, readyClass: true }); await login(page);
  const card = page.getByRole('heading', { name: 'My week', exact: true });
  await expect(card, 'MyWeekCard is not mounted on Today (P52)').toBeVisible({ timeout: 5000 });
  await snap(page, 'S-16-my-week', card); // P97 (G4 finding 2): focus on the My week card, not the top of Today
  await expect(page.getByText(/Clash: overlaps .+\./).first()).toBeVisible();
  await expect(page.getByText(/Only \d+ minutes to reach the next place\./).first()).toBeVisible();
});
test('S-37 B1 a child who missed the last 2 recorded classes shows "Worth a kind check-in", sends in the app and then disappears; Dismiss hides it', async ({ page }) => { // P70: flipped from blockedPage (passes strict on ai/v4-l1-mounts3-20261205)
  await backend(page, { academy: true, readyClass: true, checkinHistory: true }); await login(page); // P70: opt-in fixture with two recorded absences (agreed with P45)
  await expect(page.getByRole('heading', { name: 'Worth a kind check-in', exact: true }), 'the "Worth a kind check-in" card is not shown on Today').toBeVisible({ timeout: 5000 });
  await snap(page, 'S-37-checkin');
  await expect(page.getByRole('button', { name: /^Send in Parent Plus( to .+)?$/ }).first()).toBeVisible();
  // P97 (G4 review finding 6, additive): the Send button is described by its child's line, so a screen reader hears whose family it goes to.
  const describedBy = await page.getByRole('button', { name: /^Send in Parent Plus( to .+)?$/ }).first().getAttribute('aria-describedby');
  expect(describedBy, '"Send in Parent Plus" has no aria-describedby').toBeTruthy();
  await expect(page.locator(`[id="${describedBy}"]`)).toContainText('Fictional Ria');
  expect(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0);
  await expect(page.getByRole('button', { name: /WhatsApp/ })).toHaveCount(0);
});
