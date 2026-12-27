// Browser tests for docs/product/coach-plus-coach-page/ACCEPTANCE.md (CP-01..09, 12, 14). Fictional data.
// The coach-page service below is a fictional stand-in that mirrors the candidate SQL's wire shape; who may read or change a page is proven on a
// disposable database in tests/coach-page-database.test.ts. State lives in localStorage so a second tab (the parent's link) sees the same page.
import { expect, test, type Page } from '@playwright/test';
import { login } from './support/backend';
import { complete, ids, newStore, providerBackend } from './support/providerBackend';

// Nothing leaves the machine: a request that no stand-in answers would go to the real example.supabase.co, and the test would wait for whatever that does.
let left: string[] = [];
test.beforeEach(async ({ context }) => { left = []; await context.route(/\.supabase\.co\//, route => { left.push(new URL(route.request().url()).pathname); return route.abort(); }); });
test.afterEach(() => { expect(left, 'requests that no stand-in answered').toEqual([]); });
async function coachPageService(page: Page, options: { eligible: boolean; failSave?: boolean }) {
  await page.addInitScript(opts => {
    const key = '__coach_page', original = window.fetch.bind(window);
    const read = () => JSON.parse(localStorage.getItem(key) ?? 'null') ?? { status: 'off', token: null, values: { activity: '', about: '', age_group: '', area: '', price_note: '' } };
    const readVisitors = () => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]') as any[];
    const saveVisitors = (rows: any[]) => { localStorage.setItem('__visitor_requests', JSON.stringify(rows)); (window as any).__visitorFixture.rows = rows; };
    (window as any).__cpCalls = [];
    (window as any).__visitorFixture = { calls: [], rows: readVisitors() };
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      if (url.pathname.endsWith('/visitor_requests') && method === 'GET') {
        const rows = readVisitors(), status = (url.searchParams.get('status') ?? '').replace(/^eq\./, '');
        return reply(status ? rows.filter(row => row.status === status) : rows);
      }
      const rpc = /\/rest\/v1\/rpc\/(get_my_coach_page|save_coach_page|publish_coach_page|unpublish_coach_page|get_shared_coach_page|get_shared_page_batches|submit_visitor_request|mark_visitor_request_seen)$/.exec(url.pathname)?.[1];
      if (!rpc) return original(input, init);
      const body = init?.body ? JSON.parse(String(init.body)) : {}, page = read();
      (window as any).__cpCalls.push(rpc);
      if (rpc === 'submit_visitor_request' || rpc === 'mark_visitor_request_seen') (window as any).__visitorFixture.calls.push(rpc);
      const mine = () => reply({ eligible: opts.eligible, status: page.status, token: page.token, shared_at: null, values: page.values });
      if (rpc === 'get_shared_coach_page') return reply(page.status === 'shared' && body.p_token === page.token ? { coach_name: 'Fictional Coach', ...page.values } : null);
      if (rpc === 'get_shared_page_batches') return reply([]); // no class is shown on this page
      if (rpc === 'get_my_coach_page') return mine();
      if (rpc === 'submit_visitor_request') {
        if (page.status !== 'shared' || body.p_token !== page.token) return reply(false);
        const rows = readVisitors();
        rows.push({ id: 'visitor-' + (rows.length + 1), child_name: body.child_in, guardian_phone: body.phone_in, note: body.note_in || null, status: 'new', created_at: new Date(1700000000000 + rows.length * 1000).toISOString() });
        saveVisitors(rows);
        return reply(true);
      }
      if (rpc === 'mark_visitor_request_seen') {
        const rows = readVisitors(), row = rows.find(item => item.id === body.target_request);
        if (!row || row.status !== 'new') return reply({ message: 'Not available' }, 400);
        row.status = 'seen'; saveVisitors(rows); return reply(true);
      }
      if (rpc === 'save_coach_page') {
        if (opts.failSave) return reply({ message: 'Fictional server failure' }, 500);
        if (!body.p_activity || body.p_about.length < 20 || /\d/.test(body.p_area)) return reply({ code: '22023', message: 'Invalid page' }, 400);
        page.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note };
      } else if (rpc === 'publish_coach_page') {
        page.status = 'shared'; page.token = Array.from({ length: 64 }, () => 'abcdef0123456789'[Math.floor(Math.random() * 16)]).join('');
      } else if (rpc === 'unpublish_coach_page') { page.status = 'off'; page.token = null; }
      localStorage.setItem(key, JSON.stringify(page)); return mine();
    };
  }, options);
}
async function open(page: Page, options: { eligible: boolean; failSave?: boolean }) {
  const store = newStore(); store.profiles[ids.coach] = complete(options.eligible ? 'verified' : 'pending');
  await providerBackend(page, store, 'coach'); await coachPageService(page, options); await login(page);
  // FB16-D4: no Listing row; My Class Page opens the coach page directly.
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.getByRole('button', { name: 'My Class Page', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Coach page for parents' })).toBeVisible();
}
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const GOOD = { Activity: 'Clay modelling', 'About your classes': 'Weekend clay classes for young children, taught my way.', 'Age group': '4 to 7', 'Area or city': 'Sample Area', 'Price note': 'Sample 1500 per month' };
async function fill(page: Page, over: Partial<typeof GOOD> = {}) { for (const [k, v] of Object.entries({ ...GOOD, ...over })) await field(page, k).fill(v); }
const calls = (page: Page) => page.evaluate(() => (window as any).__cpCalls as string[]);

test('coach-plus-trial-waitlist-X-001 visitor asks for a trial from the shared page and the coach sees and acknowledges the request', async ({ page, context }, info) => {
  await open(page, { eligible: true });
  await fill(page);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  const link = (await page.getByTestId('coach-page-link').innerText()).trim();
  const visitor = await context.newPage();
  await coachPageService(visitor, { eligible: true });
  await visitor.goto(new URL(link).pathname);
  await expect(visitor.getByRole('heading', { name: 'Clay modelling', exact: true })).toBeVisible();
  await expect(visitor.getByRole('heading', { name: 'Ask for a trial class', exact: true })).toBeVisible();
  await info.attach('visitor-public-coach-page', { body: await visitor.screenshot({ fullPage: true }), contentType: 'image/png' });
  await visitor.getByRole('textbox', { name: 'Child first name', exact: true }).fill('Fictional Ria');
  await visitor.getByRole('textbox', { name: 'Your phone number', exact: true }).fill('98765 43210');
  await visitor.getByRole('textbox', { name: 'Note for the coach', exact: true }).fill('Saturday morning preferred');
  await visitor.getByRole('button', { name: 'Send trial request', exact: true }).click();
  await expect(visitor.getByText(/Thank you\. The coach will contact you on the number you gave\./)).toBeVisible();
  await expect(visitor.getByText('9876543210', { exact: true })).toHaveCount(0);
  await info.attach('visitor-request-confirmation', { body: await visitor.screenshot({ fullPage: true }), contentType: 'image/png' });
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]'));
  expect(stored).toEqual([{ id: 'visitor-1', child_name: 'Fictional Ria', guardian_phone: '9876543210', note: 'Saturday morning preferred', status: 'new', created_at: '2023-11-14T22:13:20.000Z' }]);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Trials', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trial requests from your page', exact: true })).toBeVisible();
  await expect(page.getByText('New · Fictional Ria · 9876543210', { exact: true })).toBeVisible();
  await expect(page.getByText('Saturday morning preferred', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reply on WhatsApp to Fictional Ria', exact: true })).toBeVisible();
  await info.attach('coach-trial-request-inbox', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  await page.getByRole('button', { name: 'Mark Fictional Ria as seen', exact: true }).click();
  await expect(page.getByText('Fictional Ria · 9876543210', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark Fictional Ria as seen', exact: true })).toHaveCount(0);
  await info.attach('coach-trial-request-seen', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('CP-01/13 the page starts Off with no link; the field is called Activity, never Sport', async ({ page }) => {
  await open(page, { eligible: true });
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off'); await expect(page.getByTestId('coach-page-link')).toHaveCount(0);
  await expect(field(page, 'Activity')).toBeVisible(); await expect(page.getByText(/sport/i)).toHaveCount(0);
});
test('FB16-S2 (was CP-02) an unverified coach is not asked to get verified and CAN share', async ({ page }) => {
  await open(page, { eligible: false });
  await expect(page.getByText('Get verified first', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Go to Profile', exact: true })).toHaveCount(0);
  await fill(page); await page.getByRole('button', { name: 'Save draft' }).click(); await page.getByRole('button', { name: 'Share page by link' }).click();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  expect(await calls(page)).toContain('publish_coach_page');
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
