// SO-01 with V6 on: signing out leaves nothing of the saved look on the device, so no name and no gender.
import { expect, test, type Page } from '@playwright/test';
import { account, openPersonalise, signIn } from './lookFixture';

const kept = (page: Page) => page.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k, v]) => k.includes('v6look') || String(v).includes('Zebulon')).map(([k]) => k));

test('signing out removes the coach’s name, gender and look from the device', async ({ page }) => {
  await signIn(page, { ...account('drawing', 'F'), name: 'Zebulon' }); await openPersonalise(page);
  await expect.poll(async () => (await kept(page)).length).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Continue to Home', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  await expect.poll(() => kept(page)).toEqual([]);
  await expect.poll(() => page.evaluate(() => history.state)).toBeNull(); // the closed screens' step back in the browser is over: under way, it stops the reload of this test (net::ERR_ABORTED)
  await page.reload();
  expect(await kept(page)).toEqual([]);
});

test('a session that ended while the app was closed leaves no name or gender when it is opened again', async ({ page }) => {
  await signIn(page, { ...account('drawing', 'F'), name: 'Zebulon' }); await openPersonalise(page);
  await expect.poll(async () => (await kept(page)).length).toBeGreaterThan(0);
  // The session is gone from the device, as after it expired and the service refused to renew it.
  await page.evaluate(() => { for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) if (/auth|supabase|^sb-/i.test(k)) area.removeItem(k); });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  await expect.poll(() => kept(page)).toEqual([]);
});

test('an old sign-in that cannot be renewed without a connection is not a sign-out: the look is still there', async ({ page }) => {
  test.setTimeout(90_000); await signIn(page, { ...account('drawing', 'F'), name: 'Zebulon' }); await openPersonalise(page); await expect.poll(async () => (await kept(page)).length).toBeGreaterThan(0);
  const look = () => page.evaluate(() => Object.keys({ ...sessionStorage, ...localStorage }).some(k => k.includes('v6look'))); expect(await look()).toBe(true);
  // The stored sign-in is made older than an hour, and from the next opening on the service cannot be reached.
  expect(await page.evaluate(() => { let aged = false; for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) if (/^sb-.*auth-token/.test(k)) { const was = area.getItem(k)!, old = was.replace(/%22expires_at%22%3A\d+/, '%22expires_at%22%3A1000').replace(/\\"expires_at\\":\d+/, '\\"expires_at\\":1000'); /* in pieces, or as one entry where the tabs share it */ if (old !== was) { area.setItem(k, old); aged = true; } } return aged; })).toBe(true);
  await page.addInitScript(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes('.supabase.co')) throw new TypeError('Failed to fetch'); return inner(i, o); }; });
  await page.reload(); await expect(page.getByText(/Your session could not be restored/)).toBeVisible({ timeout: 60_000 }); await page.waitForTimeout(500); expect(await look()).toBe(true);
});
