// V4+ W3.9 journey (lane QA-E2E, P141), flag on, local stack, fictional data only:
// coach publishes the class page → a guest opens the link → asks an FAQ → sends a request → the coach sees it in the inbox.
// Assertions from 03-MODULE-SPECS M8/M10 (8.12 guests read only the published snapshot; 10.09 consent; 10.10 published
// batches; 10.11/10.13 inbox) and BUILD-PLAN W3.0. Reuses L10's pattern (testing/v4plus/e2e/guest-enquiry.spec.ts, #466):
// a fictional stand-in with the V4 RPC wire shape, kept in localStorage so the coach tab and the guest tab share it.
// The stand-in publish step refuses contact details (W3.0 server validator); the real rules are proven on a disposable
// database in L5's tests. No hosted service is called.
import { expect, test, type Page } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { complete, ids, newStore, providerBackend } from '../../../e2e/support/providerBackend';

const TOKEN = 'f'.repeat(64);
const DRAFT = { activity: 'Fictional Drawing', about: 'Weekend drawing classes for young children, fictional and friendly.', age_group: '6 to 9', area: 'Sample Area', price_note: 'Sample 1500 per month' };
const BATCHES = [{ id: 'batch-4pm', name: 'Fictional Watercolour 4 PM', seats: 'open' }];

async function service(page: Page) {
  await page.addInitScript(({ seed, batches, token }) => {
    if (!localStorage.getItem('__page')) localStorage.setItem('__page', JSON.stringify({ status: 'off', token: null, draft: seed, published: null, version: 0 }));
    const original = window.fetch.bind(window);
    const rows = () => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]') as Record<string, unknown>[];
    const log = (k: string) => { const c = JSON.parse(sessionStorage.getItem('__calls') ?? '[]'); c.push(k); sessionStorage.setItem('__calls', JSON.stringify(c)); }; // per tab
    const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    const CONTACT = /(\d[\s-]?){10}|@|whats\s?app|wa\.me|instagram|telegram/i;
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      const pg = JSON.parse(localStorage.getItem('__page')!);
      const save = () => localStorage.setItem('__page', JSON.stringify(pg));
      const mine = (extra: object = {}) => ({ eligible: true, status: pg.status, token: pg.token, shared_at: null, values: pg.draft, version: pg.version, ...extra });
      // The coach's roster (child names the page must never contain): one fictional child.
      if (url.pathname.endsWith('/rest/v1/students') && method === 'GET') { log('GET students'); return reply([{ name: 'Ria' }]); }
      if (url.pathname.endsWith('/visitor_requests') && method === 'GET') {
        log('GET visitor_requests'); const st = (url.searchParams.get('status') ?? '').replace(/^eq\./, '');
        return reply(st ? rows().filter(r => r.status === st) : rows());
      }
      const rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname)?.[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (rpc) log(rpc);
      if (rpc === 'get_my_coach_page') return reply(mine());
      if (rpc === 'save_coach_page') { pg.draft = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note }; save(); return reply(mine()); }
      if (rpc === 'publish_coach_page') {
        const bad = Object.entries(pg.draft).filter(([, v]) => CONTACT.test(String(v)));
        if (bad.length) return reply(mine({ published: false, field_errors: Object.fromEntries(bad.map(([k]) => [k, 'Remove phone numbers, e-mail and social handles. Parents contact you through the page.'])) }));
        pg.published = { ...pg.draft }; pg.status = 'shared'; pg.token = pg.token ?? token; pg.version += 1; save();
        return reply(mine({ published: true }));
      }
      if (rpc === 'unpublish_coach_page') { pg.status = 'off'; save(); return reply(mine()); }
      // 8.12: guests only ever read the published snapshot, never the draft.
      if (rpc === 'get_shared_coach_page') return reply(pg.status === 'shared' && body.p_token === pg.token && pg.published ? { coach_name: 'Fictional Ananya', ...pg.published } : null);
      if (rpc === 'get_shared_page_batches') return reply(pg.status === 'shared' && body.p_token === pg.token ? batches : []);
      // V4+ page (flag on, W3.1/W3.2 #488): the guest page reads public_coach_page_v2 (published snapshot only) and sends batches and the
      // request by ref, so the token never reaches the page.
      if (rpc === 'public_coach_page_v2') return reply(pg.status === 'shared' && body.p_ref === pg.token && pg.published ? { coach_name: 'Fictional Ananya', ...pg.published, experience: '', qualifications: '',
        philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: null, timings: [] } : null);
      // 10.04-10.07: published custom FAQ answers by ref (the stand-in of get_shared_coach_faq_by_ref): the published snapshot only, never the draft.
      if (rpc === 'get_shared_coach_faq_by_ref') return reply(pg.status === 'shared' && body.p_ref === pg.token && pg.published ? { fees: 'Fictional fee: 1500 a month.' } : null);
      if (rpc === 'get_page_batches_by_ref') return reply(pg.status === 'shared' && body.p_ref === pg.token ? batches : []);
      if (rpc === 'submit_visitor_request_v2' || rpc === 'submit_visitor_request_v2_by_ref') {
        if (pg.status !== 'shared' || (body.p_token ?? body.p_ref) !== pg.token || !batches.some(b => b.id === body.batch_in)) return reply(false);
        const r = rows(); r.push({ id: `visitor-${r.length + 1}`, child_name: body.child_in, guardian_phone: body.phone_in, note: body.note_in || null, status: 'new',
          created_at: new Date(1797200000000 + r.length * 1000).toISOString(), batch_id: body.batch_in, kind: body.kind_in, child_age: body.age_in, parent_first_name: body.parent_in, trial_request_id: null });
        localStorage.setItem('__visitor_requests', JSON.stringify(r)); return reply(true);
      }
      return original(input, init);
    };
  }, { seed: DRAFT, batches: BATCHES, token: TOKEN });
}
test.describe.configure({ timeout: 90_000 });
const calls = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__calls') ?? '[]') as string[]);

async function coachOnClassPage(page: Page) {
  const store = newStore(); store.profiles[ids.coach] = complete('verified');
  await providerBackend(page, store, 'coach'); await service(page); await login(page);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByText('My Class Page', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Coach page for parents', exact: true })).toBeVisible({ timeout: 20_000 });
}

test('V4P-W3-E2E-01 publish → guest opens the link → sends a request → coach inbox (8.12, 10.09–10.11, 10.13)', async ({ page, context }, info) => {
  // 1. Coach publishes the page (W3.0 publish step).
  await coachOnClassPage(page);
  await expect(page.getByTestId('coach-page-status')).toHaveText('Off');
  await page.getByRole('button', { name: 'Share page by link', exact: true }).click();
  await expect(page.getByText('Your page is shared. Anyone with the link can read it.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  await expect(page.getByTestId('coach-page-link')).toContainText(`/c/${TOKEN}`);
  expect(await calls(page)).toContain('publish_coach_page');
  await info.attach('V4P-W3-E2E-01--coach-published', { body: await page.screenshot({ fullPage: true, ...(process.env.V4PLUS_E2E_SHOTS ? { path: `${process.env.V4PLUS_E2E_SHOTS}/V4P-W3-E2E-01--coach-published-412.png` } : {}) }), contentType: 'image/png' });

  // 2. A guest opens the link and sees the published page and its batch.
  const guest = await context.newPage();
  await service(guest);
  await guest.goto(`/c/${TOKEN}`);
  await expect(guest.getByRole('heading', { name: 'Fictional Drawing', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(guest.getByText(DRAFT.about, { exact: true })).toBeVisible();

  // 3. Ask an FAQ (10.04-10.07): the chip answers from the published snapshot and the published custom answer; typing a question makes no network call.
  const reads = async () => (await calls(guest)).filter(c => c !== 'record_page_event_by_ref'); // 10.14: a chip tap may count one intent event (counts only, nothing is read back)
  const before = (await reads()).length;
  await guest.getByRole('button', { name: 'What are the fees?', exact: true }).click();
  await expect(guest.getByText('Fictional fee: 1500 a month.', { exact: true })).toBeVisible();
  expect(await reads(), 'a chip answer reads nothing new from the server').toHaveLength(before);
  expect(await calls(guest)).toContain('get_shared_coach_faq_by_ref');
  const box = guest.getByRole('textbox', { name: 'Your question', exact: true });
  await box.fill('Do you teach on Sundays?'); await box.press('Enter');
  await expect(guest.getByText('Fictional fee: 1500 a month.', { exact: true })).toHaveCount(0); // the new question replaced the fee answer (an answer or a plain not-known line)
  expect(await reads(), 'typing a question makes no network call').toHaveLength(before);

  // 4. Send a request; consent is required first (10.09).
  await guest.getByRole('button', { name: 'Ask for a trial in Fictional Watercolour 4 PM', exact: true }).click();
  await guest.getByRole('textbox', { name: 'Child first name', exact: true }).fill('Fictional Mira');
  await guest.getByRole('textbox', { name: 'Child age', exact: true }).fill('7');
  await guest.getByRole('textbox', { name: 'Your first name', exact: true }).fill('Fictional Anita');
  await guest.getByRole('textbox', { name: 'Your phone number', exact: true }).fill('98765 43210');
  await guest.getByRole('button', { name: 'Send request', exact: true }).click();
  expect((await calls(guest)).filter(c => c.startsWith('submit_visitor_request'))).toEqual([]);
  await guest.getByRole('checkbox', { name: /I agree to share these details with .* only\./ }).click();
  await guest.getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(guest.getByText('Thank you. The coach will contact you on the number you gave.')).toBeVisible();
  const guestCalls = await calls(guest);
  expect(guestCalls).not.toContain('get_my_coach_page'); // a guest never reads the coach's own (draft) page
  expect(guestCalls).not.toContain('GET visitor_requests'); // a guest can only insert
  await info.attach('V4P-W3-E2E-01--guest-request-sent', { body: await guest.screenshot({ fullPage: true, ...(process.env.V4PLUS_E2E_SHOTS ? { path: `${process.env.V4PLUS_E2E_SHOTS}/V4P-W3-E2E-01--guest-request-sent-412.png` } : {}) }), contentType: 'image/png' });
  await guest.close();

  // 5. The coach sees the request in the inbox (10.11, 10.13).
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Trials', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trial requests from your page', exact: true })).toBeVisible();
  await expect(page.getByText(/^1 new request$/)).toBeVisible();
  await expect(page.getByText('New · Fictional Mira · 9876543210', { exact: true })).toBeVisible();
  await expect(page.getByText(/Trial · .* · age 7 · parent Fictional Anita/)).toBeVisible();
  for (const width of [390, 1024, 1500]) {
    await page.setViewportSize({ width, height: 900 });
    const dir = process.env.V4PLUS_E2E_SHOTS;
    await info.attach(`V4P-W3-E2E-01--coach-inbox-${width}`, { body: await page.screenshot({ fullPage: true, ...(dir ? { path: `${dir}/V4P-W3-E2E-01--coach-inbox-${width}.png` } : {}) }), contentType: 'image/png' });
  }
});

test('V4P-W3-E2E-02 a refused publish keeps guests on the last shared version (W3.0, 8.12)', async ({ page, context }) => {
  await coachOnClassPage(page);
  await page.getByRole('button', { name: 'Share page by link', exact: true }).click();
  await expect(page.getByTestId('coach-page-status')).toHaveText('Shared by link');
  // The coach adds a phone number to "About"; the save republishes through the validator, which refuses it.
  const about = page.getByRole('textbox', { name: 'About your classes', exact: true });
  await about.fill('Weekend drawing classes, fictional. Call 98765 43210 to join.');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  // Refused before anything reaches parents (client check, then the server publish validator).
  await expect(page.getByText(/Do not put an address, phone number or email on this page|Remove phone numbers/).first()).toBeVisible();
  await expect(page.getByText('Changes saved. The page parents see is updated.', { exact: true })).toHaveCount(0);
  const guest = await context.newPage();
  await service(guest);
  await guest.goto(`/c/${TOKEN}`);
  await expect(guest.getByText(DRAFT.about, { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(guest.getByText(/98765 43210/)).toHaveCount(0);
});
// V4P-W3-E2E-03 (guest asks with an FAQ chip, 10.04–10.07) is BLOCKED until W3.2 mounts FaqChips on the public page; it is
// recorded as BLOCKED in results/RESULTS.csv rather than as a skipped test (contract-lock refuses skipped or focused tests).
