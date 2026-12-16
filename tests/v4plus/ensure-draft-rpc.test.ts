// 3.02 residual: ensurePrivatePageDraft prefers the ONE atomic server call ensure_coach_page_draft and falls back to the legacy read-then-save path only when
// that RPC is not deployed. Fake client with a one-row page store whose RPC behaves like INSERT ... ON CONFLICT DO NOTHING. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { derivePersona } from '../../src/persona';
import { ensurePrivatePageDraft, type PageDraftClient } from '../../src/space';
import { ananya } from './fixtures';

const persona = derivePersona({ profileName: 'Ananya Rao', activityText: 'Watercolour classes', batches: ananya.batches });
const pack = getPack(persona.primary);
type Page = { exists: boolean; values: Record<string, string> };
function fake(page: Page, mode: 'rpc' | 'absent' | { error: Record<string, unknown> } | { throws: true } | { odd: unknown } = 'rpc') {
  const calls: string[] = [];
  const client: PageDraftClient = { rpc: async (name, args) => {
    calls.push(name); const a = (args ?? {}) as Record<string, string>;
    if (name === 'ensure_coach_page_draft') {
      if (mode === 'absent') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ensure_coach_page_draft in the schema cache' } };
      if (typeof mode === 'object' && 'error' in mode) return { data: null, error: mode.error };
      if (typeof mode === 'object' && 'throws' in mode) throw new Error('network');
      if (typeof mode === 'object' && 'odd' in mode) return { data: mode.odd, error: null };
      const created = !page.exists;
      if (created) { page.exists = true; page.values = { activity: a.p_activity, about: a.p_about, age_group: a.p_age_group, area: a.p_area, price_note: a.p_price_note }; }
      return { data: { created, status: 'off', values: page.values }, error: null };
    }
    if (name === 'get_my_coach_page') return { data: { status: 'off', token: null, published: null, v2: {}, values: page.exists ? page.values : { activity: '', about: '', age_group: '', area: '', price_note: '' } }, error: null };
    if (name === 'save_coach_page') { page.exists = true; page.values = { activity: a.p_activity, about: a.p_about, age_group: a.p_age_group, area: a.p_area, price_note: a.p_price_note }; return { data: page, error: null }; }
    return { data: null, error: { message: 'unexpected rpc' } };
  } };
  return { client, calls, page };
}
const blank = (): Page => ({ exists: false, values: {} });

describe('3.02 ensurePrivatePageDraft: atomic RPC path', () => {
  it('uses ONE server call: no read, no save_coach_page, reports created', async () => {
    const f = fake(blank());
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    expect(f.calls).toEqual(['ensure_coach_page_draft']);
    expect(f.page.values.activity).toBe('Drawing (sketching)');
  });
  it('sends only the five approved draft fields', async () => {
    let sent: Record<string, unknown> = {};
    const c: PageDraftClient = { rpc: async (_n, a) => { sent = a ?? {}; return { data: { created: true }, error: null }; } };
    await ensurePrivatePageDraft(c, persona, pack);
    expect(Object.keys(sent).sort()).toEqual(['p_about', 'p_activity', 'p_age_group', 'p_area', 'p_price_note']);
  });
  it('the second device is a no-op: exists, and the first device\'s values stay', async () => {
    const f = fake(blank());
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    const first = { ...f.page.values };
    expect(await ensurePrivatePageDraft(f.client, persona, pack, { ageBand: '6-8' })).toBe('exists');
    expect(f.page.values).toEqual(first);
  });
  it('a coach who already has a page is never touched', async () => {
    const f = fake({ exists: true, values: { activity: 'Mine', about: 'My own words about my class here.', age_group: '', area: '', price_note: '' } });
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('exists');
    expect(f.page.values.activity).toBe('Mine');
  });
  it('a real refusal (not verified, invalid page) fails closed and does NOT fall back to the legacy write', async () => {
    for (const error of [{ code: '42501', message: 'Get verified first' }, { code: '22023', message: 'Invalid page' }, { message: 'boom' }]) {
      const f = fake(blank(), { error });
      expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('failed');
      expect(f.calls).toEqual(['ensure_coach_page_draft']);
    }
  });
  it('a thrown call or an odd answer fails closed, never throws, writes nothing', async () => {
    const t = fake(blank(), { throws: true }); expect(await ensurePrivatePageDraft(t.client, persona, pack)).toBe('failed'); expect(t.page.exists).toBe(false);
    for (const odd of [null, 'nope', { status: 'off' }, { created: 'yes' }]) {
      const f = fake(blank(), { odd }); expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('failed');
    }
  });
});

describe('3.02 ensurePrivatePageDraft: RPC not deployed yet (deploy order does not matter)', () => {
  it('falls back to the legacy read-then-save and still creates one draft', async () => {
    const f = fake(blank(), 'absent');
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    expect(f.calls).toEqual(['ensure_coach_page_draft', 'get_my_coach_page', 'save_coach_page']);
  });
  it('the fallback still never overwrites a page the coach started', async () => {
    const f = fake({ exists: true, values: { activity: 'Mine', about: 'My own words about my class here.', age_group: '', area: '', price_note: '' } }, 'absent');
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('exists');
    expect(f.calls).not.toContain('save_coach_page');
  });
  it('recognises "absent" by PostgREST code, Postgres 42883 or the message', async () => {
    for (const error of [{ code: 'PGRST202' }, { code: '42883' }, { message: 'function public.ensure_coach_page_draft(text) does not exist' }]) {
      const f = fake(blank(), { error });
      expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    }
  });
});
