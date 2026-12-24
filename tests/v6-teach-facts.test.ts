// What a class is taught from, read once for every screen; a database without the newer function still answers the owner.
import { expect, test, vi } from 'vitest';
import { loadTeachFacts } from '../src/v6/classes/teachFacts';

vi.mock('../src/auth/client', () => ({ supabase: null }));
const table = (rows: unknown[]) => { const q: Record<string, unknown> = { then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) }; for (const k of ['select', 'eq', 'order', 'limit']) q[k] = () => q; return q; };
const paths = [{ batch_id: 'b1', created_at: '2026-12-10', version: 2, stages: [{ name: 'Paint', acts: ['Colour mixing magic'] }] }, { batch_id: 'b1', created_at: '2026-12-01', version: 1, stages: [{ name: 'Old' }] }];
test('one answer holds the course, its weeks and the kit, and lets the question be asked', async () => {
  let read = 0; const client = { from: () => { read++; return table([]); }, rpc: async (name: string) => name === 'class_lessons' ? { data: [{ batch_id: 'b1', first_class: '2026-11-30', months: [{ at: '2026-12-01', weeks: [{ name: 'Lines', lessons: ['Lines that dance'] }] }], taught: { s1: { pack: 'phonetics', lesson: 'ph-x' } } }, { batch_id: 'b2', first_class: null, months: [], taught: {} }], error: null } : ({ data: [{ batch_id: 'b1', started_at: '2026-12-01', weeks: ['Lines'], kit: ['mats'], no_kit: ['cones'], subjects: ['phonetics'], ages: '9-12' }, { batch_id: 'b2', started_at: null, weeks: null, kit: [], no_kit: [] }], error: null }) };
  expect(await loadTeachFacts('a', client)).toEqual({ started: { b1: '2026-12-01' }, weeks: { b1: ['Lines'] }, kit: [{ batch_id: 'b1', item: 'mats', have: true }, { batch_id: 'b1', item: 'cones', have: false }], subjects: { b1: ['phonetics'], b2: [] }, ages: { b1: '9-12' }, asks: true, first: { b1: '2026-11-30' }, months: { b1: [{ at: '2026-12-01', weeks: [{ name: 'Lines', lessons: ['Lines that dance'] }] }] }, taught: { s1: { pack: 'phonetics', lesson: 'ph-x' } } }); expect(read).toBe(0);
});
const months = [{ at: '2026-12-01', weeks: [{ name: 'Old', lessons: [] }] }, { at: '2026-12-10', weeks: [{ name: 'Paint', lessons: ['Colour mixing magic'] }] }];
const old = { started: { b1: '2026-12-01' }, weeks: { b1: ['Paint'] }, kit: [], months: { b1: months }, taught: { s1: { pack: 'drawing', lesson: 'dr-x' }, s2: { pack: 'drawing', lesson: '' } } };
const tables = (name: string) => table(name === 'session_plans' ? [{ session_id: 's1', pack: 'drawing', lesson: 'dr-x' }, { session_id: 's2', pack: 'drawing', lesson: null }] : paths);
test.each([['PGRST202', { code: 'PGRST202' }], ['42883', { code: '42883' }]])('a database without the function (%s): the table is read, the newest weeks count, and nothing is asked', async (_, error) => { expect(await loadTeachFacts('a', { from: tables, rpc: async () => ({ data: null, error }) })).toEqual(old); });
test('an academy the function has no class for asks the table', async () => expect(await loadTeachFacts('a', { from: tables, rpc: async () => ({ data: [], error: null }) })).toEqual(old));
test.each([['a timeout', async () => ({ data: null, error: { code: '57014' } })], ['no connection', async () => { throw new Error('offline'); }], ['an error without a code', async () => ({ data: null, error: { message: 'Failed to fetch' } })], ['a refusal', async () => ({ data: null, error: { code: '42501' } })]])('%s throws, so a "no mats" the phone already knows is never replaced by nothing', async (_, rpc) => {
  await expect(loadTeachFacts('a', { from: () => table(paths), rpc })).rejects.toBeTruthy();
});
test('the table that cannot be read throws too; one that is not there is no course', async () => {
  const failing = (error: unknown) => ({ from: () => ({ ...table([]), then: undefined, select: () => ({ eq: () => ({ order: async () => ({ data: null, error }) }), order: () => ({ limit: async () => ({ data: null, error }) }) }) }), rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) });
  await expect(loadTeachFacts('a', failing({ code: '57014' }))).rejects.toBeTruthy(); expect(await loadTeachFacts('a', failing({ code: 'PGRST205' }))).toEqual({ started: {}, weeks: {}, kit: [], months: {}, taught: {} });
});
test('a coach whose database has class_teaching but not class_lessons yet goes by the start and the newest weeks', async () => {
  const told = { batch_id: 'b1', started_at: '2026-12-01', weeks: ['Lines'], kit: [], no_kit: [], subjects: [] };
  expect(await loadTeachFacts('a', { from: () => table([]), rpc: async (name: string) => (name === 'class_teaching' ? { data: [told], error: null } : { data: null, error: { code: 'PGRST202' } }) })).toMatchObject({ months: { b1: [{ at: '2026-12-01', weeks: [{ name: 'Lines', lessons: [] }] }] }, asks: true });
});
