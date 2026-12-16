// V4+ W3.8/W3.9 guest enquiry journey (lane L10): a guest opens the shared coach page, picks a published batch, must tick the
// consent line, sends the request; the coach sees it in the inbox with the counts line. Requirements 10.09, 10.10, 10.11, 10.13.
// Fictional data and a fictional backend stand-in (same wire shape as the V4 RPCs); no hosted service is called.
// Who may read or insert visitor requests is proven on a disposable database in the V4 visitor database tests.
import { expect, test, type Page } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { complete, ids, newStore, providerBackend } from '../../../e2e/support/providerBackend';

// Flag-on journey, named *.e2e.ts so only testing/v4plus/e2e/playwright.config.ts runs it (the root config matches *.spec.ts
// with the flag off).
const TOKEN = 'e'.repeat(64);
const PAGE = { status: 'shared', token: TOKEN, values: { activity: 'Fictional Drawing', about: 'Weekend drawing classes for young children, fictional.', age_group: '6 to 9', area: 'Sample Area', price_note: 'Sample 1500 per month' } };
const BATCHES = [{ id: 'batch-5pm', name: 'Fictional 5 PM', seats: 'open' }, { id: 'batch-sat', name: 'Fictional Saturday', seats: 'full' }];

// Fictional coach-page and visitor-request service, kept in localStorage so the guest tab and the coach tab share it.
async function service(page: Page) {
  await page.addInitScript(({ seed, batches }) => {
    if (!localStorage.getItem('__coach_page')) localStorage.setItem('__coach_page', JSON.stringify(seed));
    const original = window.fetch.bind(window);
    const rows = () => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]') as any[];
    const log = (k: string) => { const c = JSON.parse(localStorage.getItem('__calls') ?? '[]'); c.push(k); localStorage.setItem('__calls', JSON.stringify(c)); };
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      log(`${method} ${url.pathname.replace(/^\/rest\/v1\//, '')}${init?.method === 'HEAD' || /count=/.test(String((init?.headers as Record<string, string> | undefined)?.Prefer ?? '')) ? ' (count)' : ''}`);
      const pg = JSON.parse(localStorage.getItem('__coach_page')!);
      if (url.pathname.endsWith('/visitor_requests') && method === 'GET') {
        const st = (url.searchParams.get('status') ?? '').replace(/^eq\./, '');
        return reply(st ? rows().filter(r => r.status === st) : rows());
      }
      const rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname)?.[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (rpc === 'get_shared_coach_page') return reply(pg.status === 'shared' && body.p_token === pg.token ? { coach_name: 'Fictional Ananya', ...pg.values } : null);
      if (rpc === 'get_shared_page_batches') return reply(body.p_token === pg.token ? batches : []);
      // V4+ page (flag on, W3.1/W3.2 #488): the guest page reads public_coach_page_v2 and sends the request by ref; it never holds the token.
      if (rpc === 'public_coach_page_v2') return reply(pg.status === 'shared' && body.p_ref === pg.token ? { coach_name: 'Fictional Ananya', ...pg.values, experience: '', qualifications: '', philosophy: '',
        teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: null, timings: [] } : null);
      if (rpc === 'record_page_event_by_ref') return reply(null); // 10.14 (P163): the guest view count; counts only, nothing returned
      if (rpc === 'get_page_batches_by_ref') return reply(body.p_ref === pg.token ? batches : []);
      if (rpc === 'get_shared_coach_faq_by_ref') return reply(body.p_ref === pg.token ? {} : null); // W3.2 (10.04): published FAQ answers by ref; the chips read it, never the token
      if (rpc === 'submit_visitor_request_v2' || rpc === 'submit_visitor_request_v2_by_ref') {
        if ((body.p_token ?? body.p_ref) !== pg.token || !batches.some(b => b.id === body.batch_in)) return reply(false);
        const r = rows(); r.push({ id: `visitor-${r.length + 1}`, child_name: body.child_in, guardian_phone: body.phone_in, note: body.note_in || null, status: 'new',
          created_at: new Date(1797200000000 + r.length * 1000).toISOString(), batch_id: body.batch_in, kind: body.kind_in, child_age: body.age_in, parent_first_name: body.parent_in, trial_request_id: null });
        localStorage.setItem('__visitor_requests', JSON.stringify(r)); return reply(true);
      }
      if (rpc === 'move_visitor_request_to_trials') {
        const r = rows(), row = r.find(x => x.id === body.target_request); if (!row || row.trial_request_id) return reply({ message: 'Already moved to Trial requests' }, 400);
        row.trial_request_id = 'trial-1'; row.status = 'seen'; localStorage.setItem('__visitor_requests', JSON.stringify(r)); return reply('trial-1');
      }
      if (rpc === 'get_my_coach_page') return reply({ eligible: true, status: pg.status, token: pg.token, shared_at: null, values: pg.values });
      return original(input, init);
    };
  }, { seed: PAGE, batches: BATCHES });
}
const calls = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('__calls') ?? '[]') as string[]);

test('V4P-W3-E2E-L10-01 guest enquiry: published batch, consent required, request reaches the coach inbox (10.09, 10.10, 10.11, 10.13)', async ({ page, context }, info) => {
  const guest = await context.newPage();
  // M1 (QA): every backend request the guest page makes, seen on the network and through the stand-in.
  const guestNetwork: string[] = []; guest.on('request', r => { if (new URL(r.url()).hostname.endsWith('.supabase.co')) guestNetwork.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await service(guest);
  await guest.goto(`/c/${TOKEN}`);
  await expect(guest.getByRole('heading', { name: 'Fictional Drawing', exact: true })).toBeVisible();
  // 10.10: the published batches are offered; a full batch offers the waitlist.
  await expect(guest.getByRole('button', { name: 'Join the waitlist for Fictional Saturday', exact: true })).toBeVisible();
  await guest.getByRole('button', { name: 'Ask for a trial in Fictional 5 PM', exact: true }).click();
  await expect(guest.getByRole('heading', { name: 'Ask for a trial · Fictional 5 PM', exact: true })).toBeVisible(); // the tapped batch is the one in the form
  await guest.getByRole('textbox', { name: 'Child first name', exact: true }).fill('Fictional Ria');
  await guest.getByRole('textbox', { name: 'Child age', exact: true }).fill('6');
  await guest.getByRole('textbox', { name: 'Your first name', exact: true }).fill('Fictional Anita');
  await guest.getByRole('textbox', { name: 'Your phone number', exact: true }).fill('98765 43210');
  // 10.09: the consent line is required with the V4+ flag on; nothing is sent before it is ticked.
  const consent = guest.getByRole('checkbox', { name: 'I agree to share these details with Fictional Ananya only.', exact: true });
  await expect(consent).toBeVisible();
  await guest.getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(guest.getByRole('alert').filter({ hasText: 'Please agree to share these details with Fictional Ananya only.' })).toBeVisible();
  expect((await calls(guest)).filter(c => c.includes('submit_visitor_request'))).toEqual([]);
  await consent.click();
  await guest.getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(guest.getByText('Thank you. The coach will contact you on the number you gave.')).toBeVisible();
  await info.attach('guest-enquiry-sent', { body: await guest.screenshot({ fullPage: true }), contentType: 'image/png' });
  // Anon can only insert: the guest made only these three published-page calls, nothing else (no table read, no count, no other RPC).
  // With the V4+ flag on (#488) the page reads public_coach_page_v2 and sends batches and the request by ref; get_shared_coach_page is the
  // consent line's coach name (10.09).
  const ALLOWED = ['POST rpc/public_coach_page_v2', 'POST rpc/get_shared_coach_page', 'POST rpc/get_page_batches_by_ref', 'POST rpc/get_shared_coach_faq_by_ref', 'POST rpc/submit_visitor_request_v2_by_ref', 'POST rpc/record_page_event_by_ref' /* 10.14 P163: the guest page counts one view by ref (counts only) */];
  const guestCalls = await calls(guest);
  expect(guestCalls).toContain('POST rpc/submit_visitor_request_v2_by_ref');
  expect(guestCalls.filter(c => !ALLOWED.includes(c))).toEqual([]);
  expect(guestNetwork).toEqual([]); // nothing reached the network around the stand-in
  await guest.close();

  // 10.11 / 10.13: the coach sees the request with its batch, the counts line and the move into Trial requests.
  const store = newStore(); store.profiles[ids.coach] = complete('verified');
  await providerBackend(page, store, 'coach'); await service(page); await login(page);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Trials', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Trial requests from your page', exact: true })).toBeVisible();
  await expect(page.getByText(/^1 new request$/)).toBeVisible();
  await expect(page.getByText('New · Fictional Ria · 9876543210', { exact: true })).toBeVisible();
  await expect(page.getByText(/Trial · .* · age 6 · parent Fictional Anita/)).toBeVisible();
  await page.getByRole('button', { name: 'Move Fictional Ria to Trial requests', exact: true }).click();
  await expect(page.getByText('Fictional Ria is now in Trial requests. Propose a time there.', { exact: true })).toBeVisible();
  await expect(page.getByText('Moved to Trial requests', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]')[0].trial_request_id)).toBe('trial-1');
  await info.attach('coach-enquiry-inbox', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});
