// What the identity screens do (V6-ACT for screens 32 to 39): publish, unpublish, share, files, and every state that is not the happy one.
import { expect, test } from '@playwright/test';
import { HOST, SUBJECTS, button, calls, go, open, likeSafari } from './identityFixture';

const names = async (page: Parameters<typeof calls>[0]) => (await calls(page)).map(c => c.name);

test('Publish fills only the empty words from the library, puts the classes on the page, and Unpublish takes it down', async ({ page }) => {
  await open(page); await go(page, 'page');
  await expect(page.getByText('Happy with it?', { exact: true })).toBeVisible();
  await button(page, 'Publish my page').click();
  await expect(page.getByTestId('v6-published')).toBeVisible();
  const made = await calls(page);
  expect(made.find(c => c.name === 'save_coach_page')!.body).toMatchObject({ p_activity: 'Drawing', p_age_group: '5 – 12 years', p_area: 'Indiranagar, Bengaluru' });
  expect(made.filter(c => c.name === 'set_batch_on_page').map(c => c.body.p_batch)).toEqual(['b1', 'b2', 'b3']);
  expect(await names(page)).toContain('publish_coach_page');
  await button(page, 'Share it now').click(); await button(page, 'Back').click(); await button(page, 'Unpublish').click(); await expect(page.getByText('Happy with it?', { exact: true })).toBeVisible();
  expect(await names(page)).toContain('unpublish_coach_page');
});
test('a class the coach left off is not in the preview, and Publish does not add it', async ({ page }) => {
  await open(page, SUBJECTS[0], { leftOff: 1 }); await go(page, 'page'); await button(page, 'Batches').click();
  await expect(page.getByText(/^Beginners/)).toBeVisible(); await expect(page.getByText(/^Advanced/)).toBeVisible();
  await expect(page.getByText(/^Intermediate/)).toHaveCount(0);
  await button(page, 'Publish my page').click(); await expect(page.getByTestId('v6-published')).toBeVisible();
  expect((await calls(page)).filter(c => c.name === 'set_batch_on_page').map(c => c.body.p_batch)).toEqual(['b1', 'b3']);
  await expect(page.getByRole('button', { name: 'Add them to my page', exact: true })).toHaveCount(0);
});
test('a coach without an age group or area publishes straight away, stays in V6, and the page leaves those facts out (V6-R-37)', async ({ page }) => {
  await open(page, SUBJECTS[0], { noDetails: true }); await go(page, 'page');
  await button(page, 'Publish my page').click();
  await expect(page.getByTestId('v6-published')).toBeVisible();
  expect((await calls(page)).find(c => c.name === 'save_coach_page')!.body).toMatchObject({ p_age_group: '', p_area: '' });
  await expect(page.getByRole('button', { name: 'Add these details', exact: true })).toHaveCount(0);
  await expect(page.getByText('Age group', { exact: true })).toHaveCount(0);
});
test('a live page takes in a class that is not left off, without publishing again, so its link stays the same (V6-SCR-39)', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, leftOff: 1 }); await go(page, 'page');
  await expect.poll(async () => (await calls(page)).filter(c => c.name === 'set_batch_on_page').map(c => c.body.p_batch)).toEqual(['b1', 'b3']);
  expect(await names(page)).not.toContain('publish_coach_page'); expect(await names(page)).not.toContain('unpublish_coach_page');
  await expect(page.getByText(/^Added to your page: Beginners · [^,]+, Advanced · /)).toBeVisible();
});
test('if the children’s names cannot be read, nothing is shown or published', async ({ page }) => {
  await open(page, SUBJECTS[0], { failNames: true }); await page.getByRole('button', { name: 'View Your Profile', exact: true }).click();
  await expect(page.getByTestId('v6-error')).toBeVisible(); expect(await names(page)).not.toContain('publish_coach_page');
});
test('a page that cannot be loaded says so and offers to try again', async ({ page }) => {
  await open(page, SUBJECTS[0], { failPage: true }); await page.getByRole('button', { name: 'View Your Profile', exact: true }).click();
  await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(button(page, 'Try again')).toBeVisible();
});
test('Copy gives the live page link, and a draft has none to give', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, SUBJECTS[0], { live: true }); await go(page, 'share');
  await page.getByRole('button', { name: /Web page link/ }).click();
  await expect(page.getByText('Link copied', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`https://${HOST}/c/ananya-drawing`);
});
test('a draft link is refused and the page opens instead', async ({ page }) => {
  await open(page); await go(page, 'share');
  await page.getByRole('button', { name: /Web page link/ }).click();
  await expect(page.getByText('Publish your page to get a link to share.')).toBeVisible(); await expect(page.getByTestId('v6-page')).toBeVisible();
});
test('a draft has no QR code and says how to get one', async ({ page }) => {
  await open(page); await go(page, 'qr');
  await expect(page.getByText('Publish your page to get your QR code.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-code')).toHaveCount(0);
});
for (const [screen, file] of [['card', 'coach-plus-card.png'], ['qr', 'coach-plus-qr.png'], ['brochure', 'coach-plus-brochure.pdf'], ['creative', 'coach-plus-poster.png']] as const)
  test(`Share on ${screen} hands over ${file}, then opens Create & share`, async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
    await open(page, SUBJECTS[0], { live: true }); await go(page, screen);
    const saved = page.waitForEvent('download');
    await button(page, 'Share').click();
    expect((await saved).suggestedFilename()).toBe(file);
    await expect(page.getByTestId('v6-share')).toBeVisible();
  });
for (const screen of ['card', 'qr', 'brochure', 'creative', 'wa'] as const) test(`Share on ${screen} without a connection says so at once and stays (QA-DEF-14205)`, async ({ page, context }) => {
  await open(page, SUBJECTS[0], { live: true }); await go(page, screen); await context.setOffline(true); await button(page, 'Share').click();
  await expect(page.getByText('You’re offline. Connect to the internet to share this.', { exact: true })).toBeVisible({ timeout: 1500 }); await expect(page.getByTestId(`v6-${screen}`)).toBeVisible();
});
test('without a chosen gender the avatar stands in for the character', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, noGender: true }); await go(page, 'card');
  await expect(page.getByTestId('v6-card').locator('svg').first()).toBeVisible(); await expect(page.locator('img[src*="character"]')).toHaveCount(0);
});
test('an address the server left out is never shared: the link that works is used instead', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, addressDropped: true }); await go(page, 'page');
  const screen = page.getByTestId('v6-page');
  await expect(screen).toContainText(`${HOST}/c/${'ab'.repeat(32)}`);
  await expect(screen).not.toContainText('ananya-drawing');
});
test('nor is one that names a child who joined after publishing (Q280G-NRTY-01)', async ({ page }) => {
  await open(page, SUBJECTS[0], { live: true, childName: 'Ananya Kumar' }); await go(page, 'page');
  const screen = page.getByTestId('v6-page'); await expect(screen).toContainText(`${HOST}/c/${'ab'.repeat(32)}`); await expect(screen).not.toContainText('ananya-drawing');
});
test('publishing says which of the coach’s own words it could not show', async ({ page }) => {
  await open(page, SUBJECTS[0], { values: { activity: 'Art', about: 'Call me on 9876543210 about classes for children.', area: '12 Fictional Road' } }); await go(page, 'page');
  await button(page, 'Publish my page').click();
  await expect(page.getByTestId('v6-published')).toBeVisible(); await button(page, 'Share it now').click(); await button(page, 'Back').click();
  await expect(page.getByTestId('v6-page').getByRole('alert')).toContainText('about your classes, area');
});
// Founder, 26 Dec 2026, "Keep link working" (GAP-12). Coach Ananya, and a child Ananya Iyer who joined later; fictional.
for (const made of [true, false]) test(`a child with the coach’s first name joins: the address the server made ${made ? 'stays everywhere' : 'closed, without the server’s word: the page’s long link, as before'}`, async ({ page }) => {
  await likeSafari(page); await page.addInitScript(() => { (window as any).__tabs = []; window.open = (() => { const tab = { opener: 1, location: { href: '' }, close() { /* nothing */ } }; (window as any).__tabs.push(tab); return tab; }) as never;
    const w = window as any, write = HTMLCanvasElement.prototype.toBlob; w.__drawn = 0; HTMLCanvasElement.prototype.toBlob = function (done, ...more) { write.call(this, b => { done(b); w.__drawn++; }, ...more); }; });
  await open(page, SUBJECTS[0], { live: true, childName: 'Ananya Iyer', addressMade: made }); await go(page, 'pubshare'); const body = page.getByTestId('v6-pubshare'), want = made ? /\/c\/ananya-drawing$/ : /\/c\/[0-9a-f]{64}$/;
  await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 }); if (made) await expect(body).toContainText('/c/ananya-drawing'); else await expect(body).not.toContainText('/c/ananya-drawing');
  await page.getByRole('button', { name: /^Copy page link/ }).click(); await expect.poll(() => page.evaluate(() => (window as any).__did.at(-1))).toMatch(want); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 9000 });
  for (const app of ['WhatsApp', 'Facebook']) await page.getByRole('button', { name: `Share on ${app}`, exact: true }).click(); await expect.poll(() => page.evaluate(() => (window as any).__tabs.map((t: any) => decodeURIComponent(t.location.href)))).toEqual([expect.stringMatching(want), expect.stringMatching(want)]);
  // Safari shares only in the tap, so the picture is made as the screen opens (parts.tsx). A tap before it is ready saves the picture instead: here it is ready, and stays the one.
  const drawn = () => page.evaluate(() => (window as any).__drawn as number); await expect.poll(async () => { const n = await drawn(); await page.waitForTimeout(500); return n > 0 && n === await drawn(); }, { timeout: 25_000 }).toBe(true);
  await page.getByRole('button', { name: 'Share on Instagram', exact: true }).click(); await expect.poll(() => page.evaluate(() => (window as any).__did.at(-1))).toBe('share coach-plus-story.png');
  await button(page, 'Back').click(); await button(page, 'Unpublish').click(); await expect(page.getByText(made ? 'Your page is off. Its link opens again when you publish.' : 'Your page is off. The old link no longer works.', { exact: true })).toBeVisible();
});
