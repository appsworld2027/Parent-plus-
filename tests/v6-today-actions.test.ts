// Today's three writes: Approve and send all (V6-R-24, V6-R-26), End class (V6-ACT-41), Remind me later.
import { describe, expect, test, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { endClass, sendAll } from '../src/v6/today/actions';
import type { DraftRows } from '../src/v6/today/model';

const item = (id: string, studentId: string | null, text: string, extra: Partial<DraftRows['items'][number]> = {}) =>
  ({ id, studentId, name: null, text, scope: studentId ? 'student' as const : 'batch' as const, sendable: true, ...extra });
const kids = { b1: [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }] };
const everyone = [...kids.b1, { id: 'k9', name: 'Zoya Khan' }]; // Zoya is in another class
const read = { scripts: [], said: [] }, who = { everyone, owner: true, spellings: read };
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

import { NOTHING_KNOWN } from '../src/shared/ownSpelling';
describe('Approve and send all', () => {
  test('a name that could not be checked in the language of a message opens the review, which says it; nothing is sent (QA-DEF-13758)', async () => {
    const s = server(), draft = (scope: 'batch' | 'student', studentId: string | null, text: string) => ({ draftId: 'd', batchId: 'b1', items: [{ id: 'i', studentId, name: null, text, scope, sendable: true }] }), said = (...l: [string, string | null][]) => ({ scripts: ['devanagari' as const], said: l.map(([student, written]) => ({ student, script: 'devanagari' as const, written })) });
    const all = [{ id: 'k1', name: 'Aarav' }, { id: 'k2', name: 'Mira' }], go = (d: ReturnType<typeof draft>, spellings?: any) => sendAll({ academyId: 'a1', ...who, everyone: all, drafts: [d], kids: { b1: all }, client: s.client, spellings });
    expect(await go(draft('batch', null, 'आज सबने अच्छा गाया'), said(['k1', 'आरव'], ['k2', null]))).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]);
    expect(await go(draft('student', 'k2', 'आज अच्छा गाया'), said(['k1', 'आरव']))).toMatchObject({ ok: true }); // her own note: the only name that is not checked is her own
    expect(await go(draft('batch', null, 'Everyone sang well'), said())).toMatchObject({ ok: true }); 
    // Not known, for whatever reason: the review, which says so (QA-DEF-13780), but only for a message in other letters than a name. Else Review has nothing to say, and the button would never send (P284).
    const n = s.calls.length; for (const unknown of [undefined, NOTHING_KNOWN]) expect(await go(draft('batch', null, 'आज सबने अच्छा गाया'), unknown)).toEqual({ ok: false, review: true }); expect(s.calls).toHaveLength(n);
    for (const unknown of [undefined, NOTHING_KNOWN]) expect(await go(draft('batch', null, 'Everyone sang well'), unknown)).toMatchObject({ ok: true, sent: 1 });
  });
  test('sends exactly the words shown, each child’s note to that child only', async () => {
    const s = server();
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good], kids, client: s.client })).toEqual({ ok: true, sent: 2, children: ['k1', 'k2'] });
    const queued = s.calls.filter(c => c[0] === 'queue_parent_feedback').map(c => c[1].selected_students);
    expect(queued).toEqual([['k1'], ['k1', 'k2']]);
    expect(s.calls.filter(c => c[0] === 'save_observation').map(c => c[1].note_text)).toEqual(['Aarav mixed two colours well.', 'We practised shading today.']);
  });
  test('words of Voice on this phone go the same way: no draft is closed on the server, and they are told to wait no longer (QA-DEF-15048)', async () => {
    const s = server(), gone = vi.fn(); expect(await sendAll({ academyId: 'a1', ...who, drafts: [{ ...good, here: true }], kids, client: s.client, gone })).toEqual({ ok: true, sent: 2, children: ['k1', 'k2'] });
    expect(s.calls.map(c => c[0]).filter(n => /voice/.test(n))).toEqual([]); expect(gone.mock.calls).toEqual([['d1']]);
    const f = server(['save_observation']), kept = vi.fn(); expect((await sendAll({ academyId: 'a1', ...who, drafts: [{ ...good, here: true }], kids, client: f.client, gone: kept })).ok).toBe(false); expect(kept).not.toHaveBeenCalled();
  });
  test('a line about harm that waits on this phone alone is left where it is, and the others go (P358)', async () => {
    const s = server(), gone = vi.fn(), harm: DraftRows = { draftId: 'h', batchId: 'b1', here: true, harm: true, items: [item('x', 'k2', 'Mira fell.', { sendable: false })] };
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [harm, { ...good, here: true }], kids, client: s.client, gone })).toEqual({ ok: true, sent: 2, children: ['k1', 'k2'] }); expect(gone.mock.calls).toEqual([['d1']]); expect(JSON.stringify(s.calls)).not.toContain('fell');
    const n = s.calls.length; expect(await sendAll({ academyId: 'a1', ...who, drafts: [harm], kids, client: s.client })).toEqual({ ok: false, review: true }); expect(s.calls).toHaveLength(n);
  });
  test('a whole-class note is not sent to, or counted for, a child who is paused; a note about them is', async () => {
    const { client, calls } = server(), kids = { b1: [{ id: 'k1', name: 'Aarav' }, { id: 'k2', name: 'Mira', paused: true }] }, everyone = kids.b1;
    const draft = (id: string, scope: 'batch' | 'student', studentId: string | null) => ({ draftId: id, batchId: 'b1', items: [{ id: `i-${id}`, studentId, name: null, text: 'Kind work today.', scope, sendable: true }] });
    expect(await sendAll({ academyId: 'a1', drafts: [draft('g', 'batch', null)], kids, everyone, owner: true, spellings: read, client })).toEqual({ ok: true, sent: 1, children: ['k1'] });
    expect(calls.find(c => c[0] === 'queue_parent_feedback')![1].selected_students).toEqual(['k1']);
    expect(await sendAll({ academyId: 'a1', drafts: [draft('o', 'student', 'k2')], kids, everyone, owner: true, spellings: read, client })).toEqual({ ok: true, sent: 1, children: ['k2'] });
  });
  test('a message that is too long opens the review, which shows which one and by how much; nothing goes (review of #876)', async () => {
    const s = server(), long: DraftRows = { draftId: 'd2', batchId: 'b1', items: [item('i3', 'k1', 'We drew circles. '.repeat(200))] };
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good, long], kids, client: s.client })).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]);
  });
  test('a word that may be a child’s name opens the review, which asks; nothing goes, also when only the server knows the word', async () => {
    const s = server(), like: DraftRows = { draftId: 'd2', batchId: 'b1', items: [item('i3', 'k1', 'Aarav danced with Zoyabhai.')] };
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good, like], kids, client: s.client })).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]);
    const known = server(), client = { ...known.client, rpc: async (name: string, args: Record<string, any>) => (name === 'save_observation' ? { data: null, error: { code: 'P0409', message: 'A word may be a child\'s name. Say whether it is, or use another word.' } } : name === 'v6_words_to_ask' ? { data: ['mixed'], error: null } : known.client.rpc(name, args)) };
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good], kids, client })).toEqual({ ok: false, review: true });
  });
  test('sends nothing at all when any note needs a look first', async () => {
    const s = server(), unclear: DraftRows = { draftId: 'd2', batchId: 'b1', items: [item('i3', null, 'x', { scope: 'student', sendable: false })] };
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good, unclear], kids, client: s.client })).toEqual({ ok: false, review: true });
    expect(s.calls).toEqual([]);
  });
  test('a note naming another child sends nothing and says why', async () => {
    const s = server();
    const r = await sendAll({ academyId: 'a1', ...who, drafts: [{ ...good, items: [item('i1', 'k1', 'Aarav helped Mira today.')] }], kids, client: s.client });
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('names another child') }); expect(JSON.stringify(r)).not.toContain('Mira');
    expect(s.calls).toEqual([]);
  });
  test('a note may not name a child from another class either', async () => {
    const s = server();
    const r = await sendAll({ academyId: 'a1', ...who, drafts: [{ ...good, items: [item('i1', 'k1', 'Aarav helped Zoya today.')] }], kids, client: s.client });
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('names another child') }); expect(JSON.stringify(r)).not.toContain('Zoya');
    expect(s.calls).toEqual([]);
  });
  test('only the academy owner sends: anyone else is taken to review, and nothing is written', async () => {
    const s = server();
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good], kids, owner: false, client: s.client })).toEqual({ ok: false, review: true });
    expect(s.calls).toEqual([]);
  });
  test('a failure is told to the coach in words', async () => {
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good], kids, client: server(['save_observation']).client })).toMatchObject({ ok: false, message: expect.stringContaining('nothing was sent just now') });
  });
});

describe('two waiting drafts (review of #734)', () => {
  const second = (text: string): DraftRows => ({ draftId: 'd2', batchId: 'b1', items: [item('i9', 'k2', text)] });
  test('every draft is checked before any is sent', async () => {
    const s = server();
    const r = await sendAll({ academyId: 'a1', ...who, drafts: [good, second('Mira worked with Aarav.')], kids, client: s.client });
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('names another child') }); expect(JSON.stringify(r)).not.toContain('Aarav');
    expect(s.calls).toEqual([]);
  });
  test('a second draft naming a child of another class stops both', async () => {
    const s = server();
    const r = await sendAll({ academyId: 'a1', ...who, drafts: [good, second('Mira worked with Zoya.')], kids, client: s.client });
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining('names another child') }); expect(JSON.stringify(r)).not.toContain('Zoya');
    expect(s.calls).toEqual([]);
  });
  test('when a later draft fails, the coach is told some were sent, never that nothing was', async () => {
    const s = server(), rpc = s.client.rpc;
    s.client.rpc = async (name, args) => name === 'save_observation' && args.target_observation === 'i9' ? { data: null, error: { code: 'P0409' } } : rpc(name, args);
    expect(await sendAll({ academyId: 'a1', ...who, drafts: [good, second('Lovely shading.')], kids, client: s.client })).toEqual({ ok: false, partly: true, message: null });
    expect(s.calls.filter(c => c[0] === 'queue_parent_feedback')).toHaveLength(2);
  });
});

describe('End class', () => {
  test('asks the database to end this class date', async () => {
    const rpc = vi.fn(async () => ({ data: {}, error: null }));
    expect(await endClass('s1', { rpc })).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith('end_class', { target_session: 's1' });
  });
  test.each([async () => ({ data: null, error: { code: 'P0409' } }), async () => { throw new TypeError('offline'); }])('says so when it cannot', async rpc => {
    expect(await endClass('s1', { rpc: rpc as never })).toEqual({ ok: false });
  });
});
