// G4 venue note rules, service and history wording (VR-01, 02, 05, 07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkVenue, saveVenueNote, moveText, type RpcLike } from '../src/classes/venue';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('venue rules', () => {
  it('VR-02 limits: venue 200, rent note 300, boundaries accepted, blank both is allowed (clears)', () => {
    expect(checkVenue('x'.repeat(201), '')).toContain('200'); expect(checkVenue('', 'y'.repeat(301))).toContain('300');
    expect(checkVenue('x'.repeat(200), 'y'.repeat(300))).toBeNull(); expect(checkVenue('', '')).toBeNull();
  });
  it('VR-01 save trims and calls once; invalid never reaches the database', async () => {
    const c = rpc({ data: true }); expect((await saveVenueNote(c, 'b', ' Hall ', ' paid ')).ok).toBe(true); expect(c.calls).toEqual([['save_venue_note', { target_batch: 'b', venue_in: 'Hall', rent_in: 'paid' }]]);
    const bad = rpc({}); expect((await saveVenueNote(bad, 'b', 'x'.repeat(201), '')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
  });
  it('VR-07 failure, throw and null client give readable results', async () => {
    for (const f of [() => saveVenueNote(rpc({ error: { message: 'x' } }), 'b', 'a', ''), () => saveVenueNote(rpc('throw'), 'b', 'a', ''), () => saveVenueNote(null, 'b', 'a', '')]) { const r = await f(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
  it('VR-05 move text shows old and new local times', () => {
    const t = moveText({ id: 'm', old_starts_at: '2026-12-05T10:30:00Z', new_starts_at: '2026-12-06T10:30:00Z', created_at: '2026-12-01T00:00:00Z' }, 'Asia/Kolkata');
    expect(t).toContain('2026-12-05 16:00'); expect(t).toContain('2026-12-06 16:00'); expect(t).toContain('→');
  });
});
