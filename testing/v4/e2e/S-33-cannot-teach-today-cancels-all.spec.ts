// S-33 Today / browser leg (CP-D7). Prototype v4 view `unwell`: heading "I cannot teach today", "One action for every class left today.
// No reason about your health is shared.", confirm "Cancel today’s classes", then "Send each notice yourself.". Fictional data; fixture backend.
// Round 2: rewritten to the v4 flow (one action, no date or note field, notices sent by the coach per batch). Until the L1 mounts land every journey is blocked by assertion; the old "I am unwell" flow is retired.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';

// The fixture class starts 10:30 UTC today; fix the clock before it so it is still "left today" whenever the suite runs.
async function openToday(page: Page) {
  const dayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${dayIst}T00:30:00+05:30`));
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
}
const posts = (page: Page) => page.evaluate(() => (window as any).__announceFixture.posts as string[]);
const status = (page: Page) => page.evaluate(() => (window as any).__coachFixture.classes[0].status as string);

const CANCEL_CALL = /\/rpc\/cancel_class(es_for_day)?$/;
async function openUnwell(page: Page) {
  await openToday(page);
  const opener = page.getByRole('button', { name: 'I cannot teach today', exact: true });
  await expect(opener).toBeVisible({ timeout: 3000 }); // fail by assertion while the button is missing, never by a click timeout
  await opener.click();
}

test('S-33 T1 Today offers a button named "I cannot teach today" (prototype wording; the coach never has to type or tap a health word)', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  await openToday(page);
  await expect(page.getByRole('button', { name: 'I cannot teach today', exact: true })).toBeVisible({ timeout: 3000 });
});
test('S-33 T2 the screen lists the classes left today and says no message goes out until sent, with no health word and no date or note field', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  await openToday(page);
  const textBoxesBefore = await page.getByRole('textbox').count(); // other Today cards have inputs; the unwell screen must add none
  const opener = page.getByRole('button', { name: 'I cannot teach today', exact: true });
  await expect(opener).toBeVisible({ timeout: 3000 });
  await opener.click();
  await expect(page.getByRole('heading', { name: 'I cannot teach today', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('One action for every class left today. No reason about your health is shared.')).toBeVisible({ timeout: 3000 });
  const preview = page.getByTestId('unwell-preview');
  await expect(preview).toContainText('1 class will be cancelled. No message goes out until you send it.', { timeout: 3000 });
  expect(await preview.innerText()).not.toMatch(/\b(unwell|ill|illness|sick|fever|health|doctor|hospital|medic\w*|covid|cough|injur\w*|migraine)\b/i);
  await expect(page.getByRole('textbox')).toHaveCount(textBoxesBefore); // no date field, no free-text note appeared
  expect(await posts(page)).toHaveLength(0);
  expect(await status(page)).toBe('scheduled');
});
test('S-33 T3 after "Cancel today’s classes" the class is Cancelled and no notice has gone out; the coach sends each notice herself, once', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  await openUnwell(page);
  await expect(page.getByRole('button', { name: 'Cancel today’s classes', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Cancel today’s classes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Today is cancelled', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Send each notice yourself.')).toBeVisible();
  expect(await status(page)).toBe('cancelled');
  expect(await posts(page), 'a family notice was posted at the moment of cancelling; the requirement says notices wait for the coach').toHaveLength(0);
  const send = page.getByRole('button', { name: /^Send notice to .+ families$/ }).first();
  await send.click();
  await expect.poll(async () => (await posts(page)).length).toBe(1);
  await expect(page.getByText('Sent in Parent Plus.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Send notice to / })).toHaveCount(0);
  expect(await posts(page)).toHaveLength(1);
});
test('S-33 T4 tapping the confirm button twice cancels the day once (one whole-day call) and sends nothing', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  await openUnwell(page);
  await expect(page.getByRole('button', { name: 'Cancel today’s classes', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Cancel today’s classes', exact: true }).dblclick();
  await expect(page.getByRole('heading', { name: 'Today is cancelled', exact: true })).toBeVisible({ timeout: 3000 });
  const cancels = await page.evaluate((src) => (window as any).__coachFixture.calls.filter((c: string) => new RegExp(src).test(c)).length, CANCEL_CALL.source);
  expect(cancels).toBe(1);
  expect(await posts(page)).toHaveLength(0);
});
test('S-33 T5 when the cancel call fails nothing is cancelled, no family is told and the screen says so', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  await openToday(page);
  await page.evaluate(() => { (window as any).__failRpc = ['cancel_class', 'cancel_classes_for_day']; });
  const opener = page.getByRole('button', { name: 'I cannot teach today', exact: true });
  await expect(opener).toBeVisible({ timeout: 3000 }); // fail by assertion while the button is missing, never by a click timeout
  await opener.click();
  await expect(page.getByRole('button', { name: 'Cancel today’s classes', exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Cancel today’s classes', exact: true }).click();
  await expect(page.getByTestId('unwell-message')).toContainText('No class was cancelled and no family was told.', { timeout: 3000 });
  expect(await status(page)).toBe('scheduled');
  expect(await posts(page)).toHaveLength(0);
});
test('S-33 T6 with the day already past the class (clock after 16:00 India time) the screen says "No classes left to cancel today." and offers no confirm button', async ({ page }) => { // P70: flipped from blockedPage (body unchanged), passes on ai/v4-l1-mounts3-20261205
  const dayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${dayIst}T20:00:00+05:30`));
  await page.addInitScript(() => { (window as any).__announceFixture = { posts: [], fails: 0 }; });
  await backend(page, { academy: true, readyClass: true }); await login(page);
  const opener = page.getByRole('button', { name: 'I cannot teach today', exact: true });
  await expect(opener).toBeVisible({ timeout: 3000 }); // fail by assertion while the button is missing, never by a click timeout
  await opener.click();
  await expect(page.getByTestId('unwell-message')).toContainText('No classes left to cancel today.', { timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Cancel today’s classes', exact: true })).toHaveCount(0);
  await expect(page.getByTestId('unwell-preview')).toHaveCount(0);
  expect(await status(page)).toBe('scheduled');
});
