// Journeys lane: a fictional coach-page RPC stand-in (same wire shape as get_my_coach_page / save_coach_page / publish_coach_page) that
// counts every write in sessionStorage, so a journey can assert "exactly 1 save, 0 publish". Registered AFTER seedCoach/backend so it sees requests first.
// Also an optional product_events recorder (16.11). No hosted service is called.
import type { Page } from '@playwright/test';

export type StubPage = { status: 'off' | 'shared'; values: Record<string, string>; v2?: Record<string, unknown> };
export const EMPTY_PAGE: StubPage = { status: 'off', values: { activity: '', about: '', age_group: '', area: '', price_note: '' } };

export async function stubCoachPage(page: Page, seed: StubPage = EMPTY_PAGE, opts: { productEvents?: 'ok' | 'missing'; draftRpc?: 'atomic' | 'absent' } = {}) {
  await page.addInitScript(({ seed, productEvents, draftRpc }) => {
    if (!sessionStorage.getItem('__stub_page')) sessionStorage.setItem('__stub_page', JSON.stringify(seed));
    const inner = window.fetch.bind(window);
    const log = (k: string, body?: unknown) => { const c = JSON.parse(sessionStorage.getItem('__stub_calls') ?? '[]'); c.push(body === undefined ? k : { k, body }); sessionStorage.setItem('__stub_calls', JSON.stringify(c)); };
    const reply = (data: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      const pg = JSON.parse(sessionStorage.getItem('__stub_page')!);
      const mine = () => ({ eligible: true, status: pg.status, token: pg.status === 'shared' ? 'a'.repeat(64) : null, shared_at: null, values: pg.values, v2: pg.v2 ?? {}, version: 1 });
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (url.pathname.endsWith('/rest/v1/product_events') && method === 'POST') {
        if (productEvents === 'missing') { log('product_events (missing table)'); return reply({ code: '42P01', message: 'relation "public.product_events" does not exist' }, 404); }
        log('product_events', body); return reply(null, 201);
      }
      // 8.06: the roadmap source selects academy_id, which the shared V4 fixture does not return; add the fixture academy id.
      if (url.pathname.endsWith('/rest/v1/batches') && method === 'GET' && (url.searchParams.get('select') ?? '').includes('academy_id')) {
        const r = await inner(input, init); const rows = await r.json() as Record<string, unknown>[];
        return reply(rows.map(b => ({ ...b, academy_id: 'academy-test' })));
      }
      const rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname)?.[1];
      if (rpc === 'get_my_coach_page') { log('get_my_coach_page'); return reply(mine()); }
      // 3.02 residual: the atomic insert-if-empty RPC (candidate 202612160800). 'absent' answers like PostgREST for a function that is not deployed, so Today takes the legacy path.
      if (rpc === 'ensure_coach_page_draft') {
        if (draftRpc === 'absent') { log('ensure_coach_page_draft (absent)'); return reply({ code: 'PGRST202', message: 'Could not find the function public.ensure_coach_page_draft in the schema cache' }, 404); }
        log('ensure_coach_page_draft');
        const empty = !Object.values(pg.values).some(v => String(v).trim() !== '') && !Object.values(pg.v2 ?? {}).some(v => Array.isArray(v) ? v.length > 0 : v != null && v !== '');
        if (empty && pg.status === 'off') { log('ensure_coach_page_draft (created)'); pg.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note }; sessionStorage.setItem('__stub_page', JSON.stringify(pg)); }
        return reply({ ...mine(), created: empty && pg.status === 'off' });
      }
      if (rpc === 'save_coach_page') {
        log('save_coach_page'); pg.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note };
        sessionStorage.setItem('__stub_page', JSON.stringify(pg)); return reply(mine());
      }
      if (rpc === 'publish_coach_page') { log('publish_coach_page'); return reply(mine()); }
      return inner(input, init);
    };
  }, { seed, productEvents: opts.productEvents, draftRpc: opts.draftRpc ?? 'atomic' });
}
export const stubCalls = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__stub_calls') ?? '[]') as (string | { k: string; body: unknown })[]);
export const stubKinds = async (page: Page) => (await stubCalls(page)).map(c => typeof c === 'string' ? c : c.k);
export const storedStubPage = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__stub_page') ?? 'null') as StubPage);

// Seeds an APPROVED teaching-path roadmap for a batch into the device store (same chunk format as src/auth/storage createSessionStorage).
export async function seedApprovedRoadmap(page: Page, batchId: string, stages: { name: string; when: string; acts: string[]; signs: string[] }[], academy = 'academy-test') {
  await page.addInitScript(({ batchId, stages, academy }) => {
    const key = `teachingpath:v1:${academy}:${batchId}`;
    if (sessionStorage.getItem(key)) return;
    const value = JSON.stringify({ batchId, draft: null, versions: [{ version: 1, stages, approvedAt: '2026-12-01T10:00:00.000Z' }] });
    const encoded = encodeURIComponent(value), gen = 'seed-1', count = Math.max(1, Math.ceil(encoded.length / 1500));
    for (let i = 0; i < count; i++) sessionStorage.setItem(`${key}.${gen}.${i}`, encoded.slice(i * 1500, (i + 1) * 1500));
    sessionStorage.setItem(key, JSON.stringify({ version: 1, generation: gen, count }));
  }, { batchId, stages, academy });
}
