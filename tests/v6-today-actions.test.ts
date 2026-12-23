// Today's three writes: Approve and send all (V6-R-24, V6-R-26), End class (V6-ACT-41), Remind me later.
import { describe, expect, test, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { endClass, sendAll } from '../src/v6/today/actions';
import type { DraftRows } from '../src/v6/today/model';

const item = (id: string, studentId: string | null, text: string, extra: Partial<DraftRows['items'][number]> = {}) =>
  ({ id, studentId, name: null, text, scope: studentId ? 'student' as const : 'batch' as const, sendable: true, ...extra });
const kids = { b1: [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }] };
const good: DraftRows = { draftId: 'd1', batchId: 'b1', items: [item('i1', 'k1', 'Aarav mixed two colours well.'), item('i2', null, 'We practised shading today.')] };
function server(fail: string[] = []) {
  const calls: [string, Record<string, any>][] = [];
  return { calls, client: {
    pending: async () => [],
    rpc: async (name: string, args: Record<string, any>) => {
      calls.push([name, args]);
      if (fail.includes(name)) return { data: null, error: { code: 'P0409' } };
      if (name === 'save_observation') return { data: { id: args.target_observation, revision: 1, status: 'recorded' }, error: null };
      if (name === 'queue_parent_feedback') return { data: args.selected_students.map(() => ({})), error: null };
      return { data: null, error: null };
    } } };
}

describe('Approve and send all', () => {
  test('sends exactly the words shown, each child’s note to that child only', async () => {
    const s = server();
    expect(await sendAll({ academyId: 'a1', drafts: [good], kids, client: s.client })).toEqual({ ok: true, sent: 2 });
    const queued = s.calls.filter(c => c[0] === 'queue_parent_feedback').map(c => c[1].selected_students);
    expect(queued).toEqual([['k1'], ['k1', 'k2']]);
    expect(s.calls.filter(c => c[0] === 'save_observation').map(c => c[1].note_text)).toEqual(['Aarav mixed two colours well.', 'We practised shading today.']);
  });
  test('sends nothing at all when any note needs a look first', async () => {
    const s = server(), unclear: DraftRows = { draftId: 'd2', batchId: 'b1', items: [item('i3', null, 'x', { scope: 'student', sendable: false })] };
    expect(await sendAll({ academyId: 'a1', drafts: [good, unclear], kids, client: s.client })).toEqual({ ok: false, review: true });
    expect(s.calls).toEqual([]);
  });
  test('a note naming another child sends nothing and says why', async () => {
    const s = server();
    const r = await sendAll({ academyId: 'a1', drafts: [{ ...good, items: [item('i1', 'k1', 'Aarav helped Mira today.')] }], kids, client: s.client });
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('Mira') });
    expect(s.calls).toEqual([]);
  });
  test('a failure is told to the coach in words', async () => {
    expect(await sendAll({ academyId: 'a1', drafts: [good], kids, client: server(['save_observation']).client })).toMatchObject({ ok: false, message: expect.stringContaining('Nothing was sent') });
  });
});

describe('End class', () => {
  test('asks the database to end this class date', async () => {
    const rpc = vi.fn(async () => ({ data: {}, error: null }));
    expect(await endClass('s1', { rpc })).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith('end_class', { target_session: 's1' });
  });
  test.each([async () => ({ data: null, error: { code: 'P0409' } }), async () => { throw new TypeError('offline'); }])('says so when it cannot', async rpc => {
    expect(await endClass('s1', { rpc: rpc as never })).toEqual({ ok: false, message: 'The class could not be ended. Try again.' });
  });
});
