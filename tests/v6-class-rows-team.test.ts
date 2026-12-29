// Who else teaches here comes with the class rows (QA-DEF-15085): no class of another coach is offered to a recording. Fictional ids.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ loadPauses: async () => [] }));
vi.mock('../src/staff/staffBatches', () => ({ loadStaffBatches: async () => null }));
vi.mock('../src/v6/classes/teachFacts', () => ({ LESSONS_BACK: 0, WEEK_MARGIN: 0, loadTeachFacts: async () => ({ started: {}, weeks: {} }) }));
import { loadClassRows } from '../src/v6/classes/load';

const client = (staff: { data: unknown; error: unknown }) => ({ from: (table: string) => { const q: any = { then: (ok: (r: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(table === 'academy_staff' ? staff : { data: [], error: null }).then(ok, no) }; for (const k of ['select', 'eq', 'gte', 'lte', 'is', 'order', 'range', 'maybeSingle']) q[k] = () => q; return q; } });
const read = (staff: { data: unknown; error: unknown }) => loadClassRows({ academyId: 'a1', userId: 'owner', timezone: 'Asia/Kolkata', client: client(staff) });
const line = (user_id: string, role: string, batch_ids: string[]) => ({ user_id, role, batch_ids, granted_at: null });

it('the groups of the other coaches, never the reader’s own or an admin’s', async () => { expect((await read({ data: [line('coach-asha', 'coach', ['b2']), line('owner', 'coach', ['b1']), line('desk', 'admin', ['b3'])], error: null })).theirs).toEqual(['b2']); });
it('nobody else teaches here: none', async () => { expect((await read({ data: [], error: null })).theirs).toEqual([]); });
it('the staff list cannot be read: the classes still are, and it is left out', async () => { const rows = await read({ data: null, error: { message: 'no' } }); expect(rows.sessions).toEqual([]); expect(rows.theirs).toBeUndefined(); });
