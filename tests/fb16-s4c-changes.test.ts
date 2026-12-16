import { describe, expect, it } from 'vitest';
import { applyOverlay, changeStatusAt, changesService, checkPatch, parseChanges } from '../src/spaces/changes';

const row = (o: Record<string, unknown> = {}) => ({ id: 'c1', entity: 'batch', entity_id: 'b1', action: 'update', patch: { room: 'R2' }, status: 'pending', created_at: '2026-12-16T10:00:00Z', due_at: '2026-12-17T10:00:00Z', exempt: false, mine: true, proposer_name: 'Fictional Meera', ...o });
describe('FB16-S4c client rules', () => {
  it('mirrors the 24 hour rule by time and the guardian phone exemption', () => {
    const t = '2026-12-16T10:00:00Z';
    expect(changeStatusAt('pending', t, false, new Date('2026-12-17T09:59:59Z'))).toBe('pending');
    expect(changeStatusAt('pending', t, false, new Date('2026-12-17T10:00:00Z'))).toBe('approved');
    expect(changeStatusAt('pending', t, true, new Date('2027-01-01T00:00:00Z'))).toBe('pending');
    expect(changeStatusAt('rejected', t, false, new Date('2027-01-01T00:00:00Z'))).toBe('rejected');
  });
  it('checks patches like the database (listed fields, ranges)', () => {
    expect(checkPatch('batch', 'update', { name: 'A', room: 'R', capacity: 12 })).toBeNull();
    for (const bad of [{}, { capacity: 0 }, { capacity: 501 }, { monthly_fee_paise: 1 }, { name: '' }]) expect(checkPatch('batch', 'update', bad)).not.toBeNull();
    expect(checkPatch('batch', 'create', { room: 'R' })).not.toBeNull();
    expect(checkPatch('student', 'update', { age_years: 121 })).not.toBeNull();
    expect(checkPatch('guardian_phone', 'update', { phone: '+910000000002' })).toBeNull();
    expect(checkPatch('fees' as never, 'update', { name: 'A' })).not.toBeNull();
  });
  it('parseChanges drops malformed rows', () => {
    expect(parseChanges([row(), row({ id: '' }), row({ status: 'weird' }), null, row({ entity: 'fees' })]).map(c => c.id)).toEqual(['c1']);
    expect(parseChanges('x')).toEqual([]);
  });
  it('overlays only the coach own pending updates on the base rows; the base is never mutated', () => {
    const base = [{ id: 'b1', name: 'Clay', room: 'R1' }, { id: 'b2', name: 'Chess', room: 'R3' }];
    const changes = parseChanges([row(), row({ id: 'c2', entity_id: 'b2', mine: false }), row({ id: 'c3', status: 'rejected', entity_id: 'b2', mine: true })]);
    const out = applyOverlay(base, 'batch', changes);
    expect(out[0]).toMatchObject({ id: 'b1', room: 'R2', pendingChange: 'c1' }); expect(out[1]).toEqual(base[1]); expect(base[0].room).toBe('R1');
  });
  it('service calls: POST settle first, fail closed with one message', async () => {
    const calls: string[] = [];
    const c = { rpc: async (n: string) => { calls.push(n); return { data: n === 'list_pending_changes' ? [row()] : 'x', error: null }; } };
    expect((await changesService.list(c, 'a')).length).toBe(1); expect(calls).toEqual(['list_pending_changes']);
    expect(await changesService.propose(null, { academy: 'a', entity: 'batch', entityId: 'b1', action: 'update', patch: { room: 'R' } })).toMatchObject({ ok: false });
    expect(await changesService.propose(c, { academy: 'a', entity: 'batch', entityId: 'b1', action: 'update', patch: { capacity: 0 } })).toMatchObject({ ok: false });
    expect(await changesService.decide({ rpc: async () => ({ data: null, error: { m: 1 } }) }, 'c1', true)).toMatchObject({ ok: false });
    expect(await changesService.decide({ rpc: async () => ({ data: 'approved', error: null }) }, 'c1', true)).toEqual({ ok: true, result: 'approved' });
  });
});
