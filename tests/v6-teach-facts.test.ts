// What a class is taught from, read once for every screen; a database without the newer function still answers the owner.
import { beforeEach, expect, test, vi } from 'vitest';
import { batchFacts, weeksFit } from '../src/v6/classes/picked';
import { loadPack } from '../src/curriculum';
import { forgetTeachFacts, loadTeachFacts } from '../src/v6/classes/teachFacts';

vi.mock('../src/auth/client', () => ({ supabase: null }));
const table = (rows: unknown[]) => { const q: Record<string, unknown> = { then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) }; for (const k of ['select', 'eq', 'order']) q[k] = () => q; return q; };
const paths = [{ batch_id: 'b1', created_at: '2026-12-10', version: 2, stages: [{ name: 'Paint' }] }, { batch_id: 'b1', created_at: '2026-12-01', version: 1, stages: [{ name: 'Old' }] }];
test('one answer holds the course, its weeks and the kit, and lets the question be asked', async () => {
  let read = 0; const client = { from: () => { read++; return table([]); }, rpc: async () => ({ data: [{ batch_id: 'b1', started_at: '2026-12-01', weeks: ['Lines'], kit: ['mats'], no_kit: ['cones'], subjects: ['phonetics'], ages: '9-12' }, { batch_id: 'b2', started_at: null, weeks: null, kit: [], no_kit: [] }], error: null }) };
  expect(await loadTeachFacts('a', client)).toEqual({ started: { b1: '2026-12-01' }, weeks: { b1: ['Lines'] }, kit: [{ batch_id: 'b1', item: 'mats', have: true }, { batch_id: 'b1', item: 'cones', have: false }], subjects: { b1: ['phonetics'], b2: [] }, ages: { b1: '9-12' }, asks: true }); expect(read).toBe(0);
});
const old = { started: { b1: '2026-12-01' }, weeks: { b1: ['Paint'] }, kit: [] };
test.each([['PGRST202', { code: 'PGRST202' }], ['42883', { code: '42883' }]])('a database without the function (%s): the table is read, the newest weeks count, and nothing is asked', async (_, error) => { expect(await loadTeachFacts('a', { from: () => table(paths), rpc: async () => ({ data: null, error }) })).toEqual(old); });
test('an academy the function has no class for asks the table', async () => expect(await loadTeachFacts('a', { from: () => table(paths), rpc: async () => ({ data: [], error: null }) })).toEqual(old));
beforeEach(() => forgetTeachFacts());
const said = { data: [{ batch_id: 'b1', started_at: '2026-12-01', weeks: ['Lines'], kit: [], no_kit: ['mats'] }], error: null }, fails = (code: string) => ({ from: () => table(paths), rpc: async () => ({ data: null, error: { code } }) });
test.each(['57014', '42501', 'XX000'])('only this question fails (%s): the last good answer stays, so "no mats" is not lost and no screen closes', async code => {
  const good = await loadTeachFacts('a', { from: () => table([]), rpc: async () => said }); expect(await loadTeachFacts('a', fails(code))).toEqual(good); expect((await loadTeachFacts('another', fails(code))).unread).toBe(true);
});
test('nothing known yet, or an answer about kit was saved since: the course still shows, and no class counts as having mats', async () => {
  await loadTeachFacts('a', { from: () => table([]), rpc: async () => ({ data: [{ batch_id: 'b1', started_at: null, weeks: null, kit: ['mats'] }], error: null }) }); forgetTeachFacts();
  const facts = await loadTeachFacts('a', fails('57014')); expect(facts).toEqual({ ...old, unread: true });
  const rows = { timezone: 'Asia/Kolkata', batches: [{ id: 'b1', name: 'Gymnastics' }], students: [], enrolments: [], sessions: [], ...facts } as never; expect(batchFacts(rows, ['gymnastics'], 'b1', new Date('2026-12-21T10:00:00Z')).lacks).toEqual(['mats']);
  const pack = await loadPack('gymnastics'), about = batchFacts(rows, ['gymnastics'], 'b1', new Date('2026-12-21T10:00:00Z')), week = pack.roadmaps.flatMap(r => r.weeks).map(w => w.theme).filter(name => !weeksFit(pack, { ...about, unread: undefined }, [name]))[0];
  expect(week).toBeTruthy(); expect(weeksFit(pack, about, [week])).toBe(true); // the weeks parents were given are not called outdated because a read failed
  const none = { from: () => { throw { code: '57014' }; }, rpc: async () => ({ data: null, error: { code: '57014' } }) }; expect(await loadTeachFacts('b', none)).toEqual({ kit: [], started: {}, weeks: {}, unread: true });
});
test.each([['a lost line', async () => { throw new Error('Failed to fetch'); }], ['the same, answered as an error', async () => ({ data: null, error: { message: 'Failed to fetch' } })]])('%s throws: then the whole screen shows what was there before', async (_, rpc) => {
  await loadTeachFacts('a', { from: () => table([]), rpc: async () => said }); await expect(loadTeachFacts('a', { from: () => table(paths), rpc })).rejects.toBeTruthy();
});
test('the newest question counts, also when an older one is answered later; a lost line in the second read throws', async () => {
  const answer = (item: object) => ({ data: [{ batch_id: 'b1', started_at: null, weeks: null, kit: [], ...item }], error: null }); let late: (v: unknown) => void = () => {};
  const slow = loadTeachFacts('a', { from: () => table([]), rpc: () => new Promise(done => { late = done as never; }) as never }); await loadTeachFacts('a', { from: () => table([]), rpc: async () => answer({ no_kit: ['mats'] }) }); late(answer({ kit: ['mats'] })); await slow;
  expect((await loadTeachFacts('a', fails('57014'))).kit).toEqual([{ batch_id: 'b1', item: 'mats', have: false }]);
  await expect(loadTeachFacts('b', { from: () => { throw new TypeError('Failed to fetch'); }, rpc: async () => ({ data: null, error: { code: '57014' } }) })).rejects.toBeTruthy();
});
test('a table that is not there is no course', async () => {
  const failing = (error: unknown) => ({ from: () => ({ ...table([]), then: undefined, select: () => ({ eq: () => ({ order: async () => ({ data: null, error }) }) }) }), rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) });
  expect(await loadTeachFacts('a', failing({ code: 'PGRST205' }))).toEqual({ started: {}, weeks: {}, kit: [] }); expect((await loadTeachFacts('b', failing({ code: '57014' }))).unread).toBe(true);
});
