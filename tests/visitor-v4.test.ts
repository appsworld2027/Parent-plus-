// QA-DEF-2407 visitor v4 rules and service (VT4-01..VT4-07). Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkVisitorV4, loadPageBatches, moveToTrials, submitVisitorV4, type RpcLike } from '../src/visitors/rules';
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
const tok = 'a'.repeat(64);
const ok = { child: 'Fictional Ria', age: '6', parent: 'Fictional Anita', phone: '98765 43210', note: '' };
describe('visitor v4 rules', () => {
  it('VT4-01 page batches: only well-formed rows are kept; a bad token, failure or odd answer is an empty list with ok false', async () => {
    const c = rpc({ data: [{ id: 'b1', name: 'Fictional Pots', seats: 'open' }, { id: 'b2', name: 'Fictional Weekend', seats: 'full' }, { id: 3, name: 'x', seats: 'open' }, { id: 'b4', name: 'y', seats: 'maybe' }] });
    expect(await loadPageBatches(c, tok)).toEqual({ ok: true, batches: [{ id: 'b1', name: 'Fictional Pots', seats: 'open' }, { id: 'b2', name: 'Fictional Weekend', seats: 'full' }] });
    expect(c.calls[0]).toEqual(['get_shared_page_batches', { p_token: tok }]);
    expect(await loadPageBatches(rpc({ data: true }), tok)).toEqual({ ok: false, batches: [] });
    expect(await loadPageBatches(rpc('throw'), tok)).toEqual({ ok: false, batches: [] });
    expect(await loadPageBatches(rpc({ error: { message: 'x' } }), tok)).toEqual({ ok: false, batches: [] });
    expect(await loadPageBatches(null, tok)).toEqual({ ok: false, batches: [] }); expect(await loadPageBatches(rpc({ data: [] }), 'short')).toEqual({ ok: false, batches: [] });
  });
  it('VT4-03 age 2 to 17 whole years, parent first name 1 to 40 without contact details, then the v1 checks', () => {
    expect(checkVisitorV4(ok)).toBeNull();
    for (const age of ['', '1', '18', '6.5', 'six']) expect(checkVisitorV4({ ...ok, age }), age).toContain('age');
    expect(checkVisitorV4({ ...ok, age: ' 17 ' })).toBeNull(); expect(checkVisitorV4({ ...ok, age: '2' })).toBeNull();
    expect(checkVisitorV4({ ...ok, parent: '  ' })).toContain('your first name'); expect(checkVisitorV4({ ...ok, parent: 'x'.repeat(41) })).toContain('40');
    expect(checkVisitorV4({ ...ok, parent: 'a@b.co' })).toContain('first name only'); expect(checkVisitorV4({ ...ok, child: '' })).toContain('child'); expect(checkVisitorV4({ ...ok, phone: '12' })).toContain('phone');
  });
  it('VT4-02 submit sends batch, kind and cleaned fields; invalid input never reaches the database', async () => {
    const c = rpc({ data: true }); expect(await submitVisitorV4(c, tok, { ...ok, batch: 'b2', kind: 'waitlist', note: ' Saturdays ' })).toEqual({ ok: true });
    expect(c.calls[0]).toEqual(['submit_visitor_request_v2', { p_token: tok, batch_in: 'b2', kind_in: 'waitlist', child_in: 'Fictional Ria', age_in: 6, parent_in: 'Fictional Anita', phone_in: '9876543210', note_in: 'Saturdays' }]);
    const b = rpc({}); expect((await submitVisitorV4(b, tok, { ...ok, age: '1', batch: 'b1', kind: 'trial' })).ok).toBe(false); expect((await submitVisitorV4(b, 'short', { ...ok, batch: 'b1', kind: 'trial' })).ok).toBe(false); expect(b.calls).toHaveLength(0);
  });
  it('VT4-03 a refusal, throw or false answer is one generic message', async () => {
    for (const c of [rpc({ data: false }), rpc('throw'), rpc({ error: { message: 'x' } })]) { const r = await submitVisitorV4(c, tok, { ...ok, batch: 'b1', kind: 'trial' }); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toContain('could not be sent'); }
  });
  it('VT4-06 move calls the coach function; known refusals read plainly', async () => {
    const c = rpc({ data: 't1' }); expect(await moveToTrials(c, 'v1', null)).toEqual({ ok: true, trialId: 't1' }); expect(c.calls[0]).toEqual(['move_visitor_request_to_trials', { target_request: 'v1', target_batch: null }]);
    expect(await moveToTrials(rpc({ error: { message: 'Already moved to Trial requests' } }), 'v1', null)).toEqual({ ok: false, reason: 'This request is already in Trial requests.' });
    expect(await moveToTrials(rpc({ error: { message: 'Choose a batch first' } }), 'v1', null)).toEqual({ ok: false, reason: 'Choose a batch first.' });
    for (const x of [rpc('throw'), rpc({ error: { message: 'Not available' } })]) expect((await moveToTrials(x, 'v1', 'b1')).ok).toBe(false);
    expect((await moveToTrials(null, 'v1', 'b1')).ok).toBe(false);
  });
});
