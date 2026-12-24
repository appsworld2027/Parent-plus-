// What a class is taught from, read once for every screen; a database without the newer function still answers the owner.
import { expect, test, vi } from 'vitest';
import { loadTeachFacts } from '../src/v6/classes/teachFacts';

vi.mock('../src/auth/client', () => ({ supabase: null }));
const table = (rows: unknown[]) => { const q: Record<string, unknown> = { then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) }; for (const k of ['select', 'eq', 'order']) q[k] = () => q; return q; };
const paths = [{ batch_id: 'b1', created_at: '2026-12-10', version: 2, stages: [{ name: 'Paint' }] }, { batch_id: 'b1', created_at: '2026-12-01', version: 1, stages: [{ name: 'Old' }] }];
test('one answer holds the course, its weeks and the kit, and lets the question be asked', async () => {
  let read = 0; const client = { from: () => { read++; return table([]); }, rpc: async () => ({ data: [{ batch_id: 'b1', started_at: '2026-12-01', weeks: ['Lines'], kit: ['mats'], no_kit: ['cones'], subjects: ['phonetics'], ages: '9-12' }, { batch_id: 'b2', started_at: null, weeks: null, kit: [], no_kit: [] }], error: null }) };
  expect(await loadTeachFacts('a', client)).toEqual({ started: { b1: '2026-12-01' }, weeks: { b1: ['Lines'] }, kit: [{ batch_id: 'b1', item: 'mats', have: true }, { batch_id: 'b1', item: 'cones', have: false }], subjects: { b1: ['phonetics'], b2: [] }, ages: { b1: '9-12' }, asks: true }); expect(read).toBe(0);
});
test.each([['refused', async () => ({ data: null, error: { code: 'PGRST202' } })], ['an odd answer', async () => ({ data: [{}], error: null })], ['no connection', async () => { throw new Error('offline'); }]])('%s: the table is read, the newest weeks count, and nothing is asked', async (_, rpc) => {
  expect(await loadTeachFacts('a', { from: () => table(paths), rpc })).toEqual({ started: { b1: '2026-12-01' }, weeks: { b1: ['Paint'] }, kit: [] });
});
test('nothing readable is no reason to stop a screen', async () => expect(await loadTeachFacts('a', { from: () => { throw new Error('no'); } })).toEqual({ started: {}, weeks: {}, kit: [] }));
