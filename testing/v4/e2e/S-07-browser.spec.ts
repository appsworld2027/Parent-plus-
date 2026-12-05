// S-07 browser leg (CP-B4, requirement 1.3-F2): an unapproved coach can save and preview the Class Page, sharing is blocked with the exact reason.
// Fictional data; stubbed backend as in e2e/coach-page.spec.ts. Who may publish is proven on a disposable database in testing/v4/db/coach-page.
// Prototype v4 copy (classpage): "My Class Page", "Preview as a parent", "Sharing needs a checked profile (requirement 1.3-F2). You can preview now."
import { expect, test, type Page } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { complete, ids, newStore, providerBackend } from '../../../e2e/support/providerBackend';
import { blockedTest } from './blocked';

async function coachPageService(page: Page, eligible: boolean) {
  await page.addInitScript(isEligible => {
    const key = '__coach_page', original = window.fetch.bind(window);
    const read = () => JSON.parse(localStorage.getItem(key) ?? 'null') ?? { status: 'off', token: null, values: { activity: '', about: '', age_group: '', area: '', price_note: '' } };
    (window as any).__cpCalls = [];
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      const rpc = /\/rest\/v1\/rpc\/(get_my_coach_page|save_coach_page|publish_coach_page|unpublish_coach_page)$/.exec(url.pathname)?.[1];
      if (!rpc) return original(input, init);
      const body = init?.body ? JSON.parse(String(init.body)) : {}, state = read();
      (window as any).__cpCalls.push(rpc);
      const mine = () => reply({ eligible: isEligible, status: state.status, token: state.token, shared_at: null, values: state.values });
      if (rpc === 'get_my_coach_page') return mine();
      if (rpc === 'save_coach_page') state.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note };
      else if (rpc === 'publish_coach_page') {
        if (!isEligible) return reply({ code: '42501', message: 'Get verified first' }, 403);
        state.status = 'shared'; state.token = 'a1b2c3d4'.repeat(8);
      } else state.status = 'off';
      localStorage.setItem(key, JSON.stringify(state)); return mine();
    };
  }, eligible);
}
async function open(page: Page, eligible: boolean) {
  const store = newStore(); store.profiles[ids.coach] = complete(eligible ? 'verified' : 'pending');
  await providerBackend(page, store, 'coach'); await coachPageService(page, eligible); await login(page);
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await page.getByRole('button', { name: 'Listing', exact: true }).click();
  await page.getByRole('button', { name: 'Open coach page for parents' }).click();
  await expect(page.getByRole('heading', { name: 'Coach page for parents' })).toBeVisible();
}
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const GOOD = { Activity: 'Clay modelling', 'About your classes': 'Pinch pots and clay play for ages 4 to 7, taught slowly with care.', 'Age group': '4 to 7', 'Area or city': 'Baner, Pune', 'Price note': 'Sample 1500 per month' };
async function fill(page: Page, over: Partial<typeof GOOD> = {}) { for (const [k, v] of Object.entries({ ...GOOD, ...over })) await field(page, k).fill(v); }
const calls = (page: Page) => page.evaluate(() => (window as any).__cpCalls as string[]);
const BLOCK = 'Get verified first, then you can share a page. You can preview now.';

test('S-07 T7 pending profile: save and preview work, Share is blocked with the exact reason, nothing is published', async ({ page }) => {
  await open(page, false);
  await expect(page.getByText('Get verified first', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go to Profile', exact: true })).toBeVisible();
  await expect(page.getByTestId('coach-page-preview')).toHaveCount(0);
  await fill(page); await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByTestId('coach-page-message')).toHaveText('Draft saved. Nothing is shared yet.');
  expect(await calls(page)).toContain('save_coach_page');
  await expect(page.getByTestId('coach-page-preview')).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview what parents see' }).click();
  await expect(page.getByTestId('coach-page-preview')).toContainText('Clay modelling');
  await expect(page.getByTestId('coach-page-preview')).toContainText('Pinch pots and clay play for ages 4 to 7');
  await expect(page.getByTestId('coach-page-preview')).toContainText('Preview only. Nothing is public.');
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-message')).toHaveText(BLOCK);
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  await expect(page.getByTestId('coach-page-link')).toHaveCount(0);
  await expect(page.getByTestId('coach-page-preview')).toContainText('Preview only. Nothing is public.');
  expect(await calls(page)).not.toContain('publish_coach_page');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('__coach_page') ?? '{}').status)).toBe('off');
});

test('S-07 T8 blocked even with an empty page: tapping Share twice shows the same reason and still publishes nothing', async ({ page }) => {
  await open(page, false);
  const share = page.getByRole('button', { name: 'Share page by link' });
  await share.click(); await expect(page.getByTestId('coach-page-message')).toHaveText(BLOCK);
  await share.click(); await expect(page.getByTestId('coach-page-message')).toHaveText(BLOCK);
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  expect(await calls(page)).not.toContain('publish_coach_page');
});

test('S-07 T9 boundary: an approved coach with unsaved edits is stopped ("save your changes"), then after Save the 64 character link appears', async ({ page }) => {
  await open(page, true);
  await expect(page.getByText('Get verified first', { exact: true })).toHaveCount(0);
  await fill(page);
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-message')).toHaveText('Before sharing: save your changes.');
  expect(await calls(page)).not.toContain('publish_coach_page');
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  await expect(page.getByTestId('coach-page-link')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByTestId('coach-page-message')).toHaveText('Draft saved. Nothing is shared yet.');
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  const link = (await page.getByTestId('coach-page-link').innerText()).trim();
  expect(link.split('/').pop()).toMatch(/^[0-9a-f]{64}$/);
  expect(await calls(page)).toContain('publish_coach_page');
});

blockedTest('P41', 'S-07 T10 the screen is My Class Page with "Preview as a parent" and the prototype reason "You can preview now"', 'V6', async ({ page }) => {
  await open(page, false);
  await expect(page.getByRole('heading', { name: 'My Class Page', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Preview as a parent', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Sharing needs a checked profile (requirement 1.3-F2). You can preview now.', { exact: false })).toBeVisible({ timeout: 3000 });
});

test('S-07 T11 the refused-share message says preview still works (N6)', async ({ page }) => {
  await open(page, false);
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-message')).toContainText('You can preview now', { timeout: 3000 });
});
