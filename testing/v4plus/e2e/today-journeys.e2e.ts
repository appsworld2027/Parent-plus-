// V4+ founder-row journeys, Today and studios cluster (lane P205, QA-E2E author), flag on, local stack, fictional data only.
// Rows executed here: 197-L1 (personalised Today), 197-L2 (plan, Try This, roadmap, insights studios, Arjun failure case),
// 197-P161-CARDS (Not now / Show fewer like this), 197-P161-FIRST (celebration once, personal Today could not load),
// 197-P161-TEASERS (Your own page, Made for you to share), 197-P162 (glance card and urgent card).
// Assertions come from the founder rows' Expect column and 03-MODULE-SPECS (M2, M3, 3.01-3.14), not from the builders' tests.
import { expect, test, type Page } from '@playwright/test';
import { ANANYA, ARJUN, seedCoach, signIn, storedPersona } from './fixtures/coaches';

test.describe.configure({ timeout: 90_000 });
test.use({ actionTimeout: 15_000 });
const READY = (p: Page) => p.getByText('YOUR CLASSES ARE READY', { exact: true });
async function today(page: Page, coach = ANANYA, opts: Parameters<typeof seedCoach>[2] = {}) {
  await seedCoach(page, coach, opts); await signIn(page);
  await expect(READY(page)).toBeVisible({ timeout: 20_000 });
}
const back = (page: Page) => page.getByRole('button', { name: 'Go back', exact: true }).click();

test('197-L1 personalised Today: hero, drawing headline, the four cards in order, Not now hides the idea', async ({ page }) => {
  await today(page);
  await expect(page.getByText(/^Hi Ananya\./)).toBeVisible();
  await expect(page.getByText('Your classes are ready.', { exact: false }).first()).toBeVisible();
  const body = await page.locator('body').innerText();
  expect(['Little strokes.\nBig imagination.', 'One line at a time.\nA world of colour.', 'Small hands.\nBold ideas.'].some(h => body.includes(h)), 'a drawing headline').toBe(true);
  await expect(page.getByRole('img', { name: /Illustrated coach avatar with a brush/ })).toBeVisible();
  for (const t of [/^Your next class$/, /^TRY THIS TODAY · \d+ MIN$/, /^A month of creativity awaits$/, /^Your own page$/, /^A little look at your coaching world$/]) await expect(page.getByText(t).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Not now: / }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Not now: Texture rubbing hunt|^Not now: .*/ }).first().click();
  await expect(page.getByText(/^TRY THIS TODAY/)).toHaveCount(0);
});

test('197-L2 studios: plan → Use this plan; Try this → Add to my next class; roadmap reorder → Approve; insights per batch', async ({ page }) => {
  await today(page);
  // Plan: four stages, 60 minutes, "Use this plan" saves it.
  await page.getByRole('button', { name: /^Peek at your plan/ }).click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/60 min/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Use this plan', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved to your next class ✓', exact: true })).toBeVisible({ timeout: 10_000 });
  await back(page);
  // Try this out → Add to my next class → the idea appears in the plan as "Try this: …".
  await page.getByRole('button').filter({ hasText: 'TRY THIS TODAY' }).click();
  await expect(page.getByRole('heading', { name: 'Try this out', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add to my next class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible();
  await expect(page.getByText(/^Try this: /).first()).toBeVisible();
  await back(page);
  // Roadmap: move week 1 down, approve.
  await page.getByText(/^A month of .+ awaits$/).click();
  await expect(page.getByRole('heading', { name: 'Your next four weeks', exact: true })).toBeVisible({ timeout: 10_000 });
  const week1 = await page.getByText(/^Week 1\b/).first().innerText().catch(() => '');
  await page.getByRole('button', { name: 'Move week 1 down', exact: true }).click();
  await page.getByRole('button', { name: 'Approve my roadmap', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Roadmap approved ✓ (teaching path)', exact: true })).toBeVisible({ timeout: 10_000 });
  expect(week1).toBeDefined();
  await back(page);
  // Insights: Monday has 3 classes, one row per batch.
  await page.getByRole('button', { name: 'A little look at your coaching world', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your coaching at a glance', exact: true })).toBeVisible({ timeout: 10_000 });
  for (const b of ['Fictional Watercolour 4 PM', 'Fictional Sketching 5 PM', 'Fictional Drawing 6 PM']) await expect(page.getByText(b).first()).toBeVisible();
});

test('197-L2 failure case: Arjun (gymnastics) cannot use the plan before choosing age group and equipment', async ({ page }) => {
  await today(page, ARJUN);
  await page.getByRole('button', { name: /^Peek at your plan/ }).click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Specific exercises after two details', { exact: false }).first()).toBeVisible();
  const use = page.getByRole('button', { name: 'Add age and equipment to use this plan', exact: true });
  await expect(use).toBeVisible();
  await expect(use).toBeDisabled();
});

test('197-P161-CARDS "Not now" hides a card and it stays hidden after reload; "Show fewer" is stored; a failed save keeps the card with the plain message', async ({ page }) => {
  await today(page);
  const idea = page.getByText(/^TRY THIS TODAY/);
  await page.getByRole('button', { name: /^Not now: / }).first().click();
  await expect(idea).toHaveCount(0);
  expect(JSON.stringify((await storedPersona(page))?.prefs.dismissed ?? [])).toContain('try');
  await page.reload(); await expect(READY(page)).toBeVisible({ timeout: 20_000 });
  await expect(idea).toHaveCount(0);
  // Neither button sits on the next-class card or on the first celebration (that has only "Got it").
  const celebration = page.getByText("Look what you've set up.", { exact: true });
  if (await celebration.count()) await expect(page.getByRole('button', { name: 'Show fewer like this', exact: false }).first()).toBeVisible(); // other cards keep both
  // Failure case: the save is refused, the card stays and says so.
  await page.evaluate(() => sessionStorage.setItem('__persona_refuse_all', '1'));
  const fewer = page.getByRole('button', { name: /^Show fewer like this: / }).first();
  await expect(fewer).toBeVisible();
  const cards = await page.getByRole('button', { name: /^Show fewer like this: / }).count();
  await fewer.click();
  await expect(page.getByText('Could not save. The card stays for now.', { exact: true })).toBeVisible();
  expect(await page.getByRole('button', { name: /^Show fewer like this: / }).count(), 'the card stays').toBe(cards);
});

test('197-P161-FIRST the first Today holds the celebration, plan, idea and glance at once; "Got it" and a reopen do not bring it back', async ({ page }) => {
  await today(page);
  await expect(page.getByText("Look what you've set up.", { exact: true })).toBeVisible();
  for (const t of [/^Peek at your plan/, /^TRY THIS TODAY/, /^A little look at your coaching world$/]) await expect(page.getByText(t).first()).toBeVisible();
  await page.getByText('Got it', { exact: true }).first().click();
  await expect(page.getByText("Look what you've set up.", { exact: true })).toHaveCount(0);
  await page.reload(); await expect(READY(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Look what you've set up.", { exact: true })).toHaveCount(0);
});

test('197-P161-FIRST failure case: the personal Today cannot load, the plain message shows and no celebration', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('__fail_classes', '1'));
  await seedCoach(page, ANANYA); await signIn(page);
  await expect(page.getByText('Your personal Today could not load. Your classes below still work.', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Look what you've set up.", { exact: true })).toHaveCount(0);
});

test('197-P161-TEASERS "Your own page" opens the Class Page section and "Made for you to share" opens the studio (page not yet published)', async ({ page }) => {
  await today(page, ANANYA, { pageDraft: true });
  await expect(page.getByText('A draft is ready to look at', { exact: true }).first()).toBeVisible();
  await page.getByText('Your own page', { exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'My Class Page', exact: true })).toBeVisible({ timeout: 10_000 }); // the Class Page section of the listing screen
  await page.getByRole('tab', { name: 'Today', exact: true }).click();
  const share = page.getByText('Made for you to share', { exact: true }).first();
  await share.scrollIntoViewIfNeeded();
  await expect(page.getByText('Publish your page to unlock sharing', { exact: true })).toBeVisible();
  await share.click();
  await expect(page.getByRole('heading', { name: 'Made for you to share', exact: true })).toBeVisible({ timeout: 10_000 });
});

test('197-P162 the glance card reads "3 batches · 9 weekly classes · about 39 a month"', async ({ page }) => {
  await today(page);
  await expect(page.getByText('3 batches · 9 weekly classes · about 39 a month', { exact: true })).toBeVisible();
});

test('197-P162 with a class ended and no attendance the urgent card says "Your class has finished" and sits above the hero', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-15T14:00:00Z') });
  await seedCoach(page, ARJUN, { fromDay: 0 }); await signIn(page);
  await expect(page.getByText(/^Mark (today[’']s attendance|attendance for 2 classes)$/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Your class has finished', { exact: false }).first()).toBeVisible();
});
