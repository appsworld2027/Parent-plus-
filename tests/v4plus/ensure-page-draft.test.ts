// 3.02 (lane 302): the automatic PRIVATE page draft. ensurePrivatePageDraft reads the coach's page first and writes only into an empty,
// unpublished one, through the existing save_coach_page RPC. It never publishes, never overwrites, and never throws (Today must not break).
// Fictional data only; the client is a fake with a one-row page store.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { derivePersona } from '../../src/persona';
import { draftFromPersona, ensurePrivatePageDraft, type PageDraftClient } from '../../src/space';
import { ananya, batch } from './fixtures';

const persona = derivePersona({ profileName: 'Ananya Rao', activityText: 'Watercolour classes', batches: ananya.batches });
const pack = getPack(persona.primary);
const EMPTY_V2 = { slug: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null };
const EMPTY_VALUES = { activity: '', about: '', age_group: '', area: '', price_note: '' };
type Page = { status: string; token: string | null; values: typeof EMPTY_VALUES; v2: typeof EMPTY_V2; published: unknown };
const blank = (): Page => ({ status: 'off', token: null, values: { ...EMPTY_VALUES }, v2: { ...EMPTY_V2 }, published: null });

// A fake of the real RPC behaviour: get_my_coach_page reports an empty "off" page when there is no row; save_coach_page upserts (overwrites).
function fake(page: Page, opts: { readError?: boolean; readThrows?: boolean; saveError?: boolean } = {}) {
  const calls: { name: string; args?: Record<string, unknown> }[] = [];
  const client: PageDraftClient = { rpc: async (name, args) => {
    calls.push({ name, args: args as Record<string, unknown> | undefined });
    // 3.02 residual: these tests cover the LEGACY path, so the atomic RPC is "not deployed" here (PostgREST PGRST202). The RPC path is in ensure-draft-rpc.test.ts.
    if (name === 'ensure_coach_page_draft') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ensure_coach_page_draft in the schema cache' } };
    if (name === 'get_my_coach_page') { if (opts.readThrows) throw new Error('network'); return opts.readError ? { data: null, error: { message: 'x' } } : { data: page, error: null }; }
    if (name === 'save_coach_page') {
      if (opts.saveError) return { data: null, error: { message: 'Get verified first' } };
      const a = args as Record<string, string>;
      page.values = { activity: a.p_activity, about: a.p_about, age_group: a.p_age_group, area: a.p_area, price_note: a.p_price_note };
      return { data: page, error: null };
    }
    return { data: null, error: { message: 'unexpected rpc' } };
  } };
  return { client, calls, page, saves: () => calls.filter(c => c.name === 'save_coach_page') };
}

describe('3.02 ensurePrivatePageDraft', () => {
  it('an empty page gets one private draft from the persona and pack, saved through save_coach_page only', async () => {
    const f = fake(blank());
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    expect(f.calls.map(c => c.name)).toEqual(['ensure_coach_page_draft', 'get_my_coach_page', 'save_coach_page']);
    expect(Object.keys(f.saves()[0].args!).sort()).toEqual(['p_about', 'p_activity', 'p_age_group', 'p_area', 'p_price_note']);
    expect(f.page.values.activity).toBe('Drawing (sketching)');
    expect(f.page.values.about.length).toBeGreaterThan(20);
    expect([f.page.values.area, f.page.values.price_note, f.page.values.age_group]).toEqual(['', '', '']); // unknown stays empty
    expect(f.page.status).toBe('off');
  });
  it('never publishes or touches the v2 / snapshot RPCs: the draft stays private', async () => {
    const f = fake(blank());
    await ensurePrivatePageDraft(f.client, persona, pack);
    expect(f.calls.map(c => c.name)).not.toContain('publish_coach_page');
    expect(f.calls.map(c => c.name)).not.toContain('save_coach_page_v2');
    expect(f.page.token).toBeNull();
  });
  it('is idempotent: a second run (or a retry) reports exists and saves nothing more', async () => {
    const f = fake(blank());
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('created');
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('exists');
    expect(f.saves()).toHaveLength(1);
  });
  it('never overwrites a page the coach already started (any v1 field)', async () => {
    for (const k of ['activity', 'about', 'age_group', 'area', 'price_note'] as const) {
      const p = blank(); p.values[k] = 'My own words'; const f = fake(p);
      expect(await ensurePrivatePageDraft(f.client, persona, pack), k).toBe('exists');
      expect(f.saves(), k).toHaveLength(0);
      expect(p.values[k]).toBe('My own words');
    }
  });
  it('never overwrites coach edits kept only in the v2 fields (slug, text, modes, programmes, channels, photo)', async () => {
    const edits: Partial<typeof EMPTY_V2>[] = [{ slug: 'my-art' }, { experience: 'x' }, { qualifications: 'x' }, { philosophy: 'x' }, { teaching_modes: ['online'] as never },
      { programmes: [{ name: 'A', outcomes: [] }] as never }, { contact_channels: ['call'] as never }, { photo_path: 'a/b.jpg' as never }];
    for (const e of edits) {
      const p = blank(); p.v2 = { ...EMPTY_V2, ...e }; const f = fake(p);
      expect(await ensurePrivatePageDraft(f.client, persona, pack), JSON.stringify(e)).toBe('exists');
      expect(f.saves()).toHaveLength(0);
    }
  });
  it('a shared or published page is left alone', async () => {
    for (const patch of [{ status: 'shared', token: 't'.repeat(64) }, { published: { version: 1 } }]) {
      const f = fake({ ...blank(), ...patch });
      expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('exists');
      expect(f.saves()).toHaveLength(0);
    }
  });
  it('fails closed and never throws: a failed or odd read writes nothing', async () => {
    for (const o of [{ readError: true }, { readThrows: true }]) {
      const f = fake(blank(), o);
      expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('failed');
      expect(f.saves()).toHaveLength(0);
    }
    const odd: PageDraftClient = { rpc: async () => ({ data: 'nope', error: null }) };
    expect(await ensurePrivatePageDraft(odd, persona, pack)).toBe('failed');
    expect(await ensurePrivatePageDraft(null, persona, pack)).toBe('failed');
  });
  it('a refused save (for example not verified yet) reports failed and does not throw', async () => {
    const f = fake(blank(), { saveError: true });
    expect(await ensurePrivatePageDraft(f.client, persona, pack)).toBe('failed');
    expect(f.page.values).toEqual(EMPTY_VALUES);
  });
  it('an unknown subject has nothing to prefill: no read and no write (skipped)', async () => {
    const p = derivePersona({ profileName: 'Sam', batches: [batch('g1', 'Saturday group')] });
    const f = fake(blank());
    expect(await ensurePrivatePageDraft(f.client, p, getPack('general'))).toBe('skipped');
    expect(f.calls).toEqual([]);
  });
  it('the draft is exactly the pack-and-persona prefill: nothing from rosters or children is added', async () => {
    const f = fake(blank());
    await ensurePrivatePageDraft(f.client, persona, pack);
    const d = draftFromPersona(persona, pack).values;
    expect(f.saves()[0].args).toEqual({ p_activity: d.activity, p_about: d.about, p_age_group: d.age_group, p_area: d.area, p_price_note: d.price_note });
  });
});
