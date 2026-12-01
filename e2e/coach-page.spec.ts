// Browser tests for docs/product/coach-plus-coach-page/ACCEPTANCE.md (CP-01..09, 12, 14). Fictional data.
// The coach-page service below is a fictional stand-in that mirrors the candidate SQL's wire shape; who may read or change a page is proven on a
// disposable database in tests/coach-page-database.test.ts. State lives in localStorage so a second tab (the parent's link) sees the same page.
import { expect, test, type Page } from '@playwright/test';
import { login } from './support/backend';
import { complete, ids, newStore, providerBackend } from './support/providerBackend';

async function coachPageService(page: Page, options: { eligible: boolean; failSave?: boolean }) {
  await page.addInitScript(opts => {
    const key = '__coach_page', original = window.fetch.bind(window);
    const read = () => JSON.parse(localStorage.getItem(key) ?? 'null') ?? { status: 'off', token: null, values: { activity: '', about: '', age_group: '', area: '', price_note: '' } };
    (window as any).__cpCalls = [];
    window.fetch = async (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.origin);
      const rpc = /\/rest\/v1\/rpc\/(get_my_coach_page|save_coach_page|publish_coach_page|unpublish_coach_page|get_shared_coach_page)$/.exec(url.pathname)?.[1];
      if (!url.hostname.endsWith('.supabase.co') || !rpc) return original(input, init);
      const body = init?.body ? JSON.parse(String(init.body)) : {}, page = read(), reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      (window as any).__cpCalls.push(rpc);
      const mine = () => reply({ eligible: opts.eligible, status: page.status, token: page.token, shared_at: null, values: page.values });
      if (rpc === 'get_shared_coach_page') return reply(page.status === 'shared' && body.p_token === page.token ? { coach_name: 'Fictional Coach', ...page.values } : null);
      if (rpc === 'get_my_coach_page') return mine();
      if (rpc === 'save_coach_page') {
        if (opts.failSave) return reply({ message: 'Fictional server failure' }, 500);
        if (!body.p_activity || body.p_about.length < 20 || /\d/.test(body.p_area)) return reply({ code: '22023', message: 'Invalid page' }, 400);
        page.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note };
      } else if (rpc === 'publish_coach_page') {
        if (!opts.eligible) return reply({ code: '42501', message: 'Get verified first' }, 403);
        page.status = 'shared'; page.token = Array.from({ length: 64 }, () => 'abcdef0123456789'[Math.floor(Math.random() * 16)]).join('');
      } else { page.status = 'off'; page.token = null; }
      localStorage.setItem(key, JSON.stringify(page)); return mine();
    };
  }, options);
}
async function open(page: Page, options: { eligible: boolean; failSave?: boolean }) {
  const store = newStore(); store.profiles[ids.coach] = complete(options.eligible ? 'verified' : 'pending');
  await providerBackend(page, store, 'coach'); await coachPageService(page, options); await login(page);
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await page.getByRole('button', { name: 'Listing', exact: true }).click();
  await page.getByRole('button', { name: 'Open coach page for parents' }).click();
  await expect(page.getByRole('heading', { name: 'Coach page for parents' })).toBeVisible();
}
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const GOOD = { Activity: 'Clay modelling', 'About your classes': 'Weekend clay classes for young children, taught my way.', 'Age group': '4 to 7', 'Area or city': 'Sample Area', 'Price note': 'Sample 1500 per month' };
async function fill(page: Page, over: Partial<typeof GOOD> = {}) { for (const [k, v] of Object.entries({ ...GOOD, ...over })) await field(page, k).fill(v); }
const calls = (page: Page) => page.evaluate(() => (window as any).__cpCalls as string[]);

test('CP-01/13 the page starts Off with no link; the field is called Activity, never Sport', async ({ page }) => {
  await open(page, { eligible: true });
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off'); await expect(page.getByTestId('coach-page-link')).toHaveCount(0);
  await expect(field(page, 'Activity')).toBeVisible(); await expect(page.getByText(/sport/i)).toHaveCount(0);
});
test('CP-02 an unverified coach is told to get verified first and cannot share', async ({ page }) => {
  await open(page, { eligible: false });
  await expect(page.getByText('Get verified first', { exact: true })).toBeVisible();
  await fill(page); await page.getByRole('button', { name: 'Save draft' }).click(); await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-message')).toContainText('Get verified first'); await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  expect(await calls(page)).not.toContain('publish_coach_page');
});
test('CP-03/04 invalid fields and an address-like area are refused, entries stay, nothing is saved', async ({ page }) => {
  await open(page, { eligible: true });
  await fill(page, { 'About your classes': 'too short', 'Area or city': 'Flat 4B, MG Road' }); await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText(/About your classes: enter 20 to 600 characters/)).toBeVisible(); await expect(page.getByText('Use your area or city only, not a street address.')).toBeVisible();
  await expect(field(page, 'Area or city')).toHaveValue('Flat 4B, MG Road'); expect(await calls(page)).not.toContain('save_coach_page');
});
test('CP-05 a child from the roster named on the page is refused', async ({ page }) => {
  await open(page, { eligible: true });
  await fill(page, { 'About your classes': 'Fictional Ria is my best student and very talented.' }); await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Do not name children on this page.')).toBeVisible(); expect(await calls(page)).not.toContain('save_coach_page');
});
test('CP-14 preview shows what parents will see and publishes nothing', async ({ page }) => {
  await open(page, { eligible: true }); await fill(page);
  await page.getByRole('button', { name: 'Preview what parents see' }).click();
  await expect(page.getByTestId('coach-page-preview')).toContainText('Clay modelling'); await expect(page.getByTestId('coach-page-preview')).toContainText('Preview only. Nothing is public.');
  expect(await calls(page)).not.toContain('publish_coach_page');
});
test('CP-06/07/09 share gives a link a parent can open, with only the page content; Stop sharing kills it', async ({ page, context }) => {
  await open(page, { eligible: true }); await fill(page);
  await page.getByRole('button', { name: 'Save draft' }).click(); await expect(page.getByTestId('coach-page-message')).toContainText('Nothing is shared yet');
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  const link = (await page.getByTestId('coach-page-link').innerText()).trim(); expect(link).toMatch(/\/c\/[0-9a-f]{64}$/);
  const parent = await context.newPage(); await coachPageService(parent, { eligible: true }); await parent.goto(new URL(link).pathname);
  await expect(parent.getByRole('heading', { name: 'Clay modelling' })).toBeVisible(); await expect(parent.getByText('Fictional Coach', { exact: true })).toBeVisible(); await expect(parent.getByText('Area: Sample Area')).toBeVisible();
  await expect(parent.getByText(/Fictional Ria|9876543210|@example/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Stop sharing' }).click(); await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  await parent.reload(); await expect(parent.getByTestId('public-unavailable')).toBeVisible();
});
test('CP-08 an unknown link shows the same plain message', async ({ page }) => {
  await coachPageService(page, { eligible: true }); await page.goto('/c/' + 'a'.repeat(64)); await expect(page.getByTestId('public-unavailable')).toHaveText('This page is not available. Ask the coach for a new link.');
});
test('CP-12 a failed save keeps the entries, says so, and never claims success', async ({ page }) => {
  await open(page, { eligible: true, failSave: true }); await fill(page); await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByTestId('coach-page-message')).toContainText('was not saved'); await expect(field(page, 'Activity')).toHaveValue('Clay modelling');
  await expect(page.getByText('Draft saved')).toHaveCount(0);
});
