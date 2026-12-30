// Who else teaches here comes with the class rows (QA-DEF-15085): no class of another coach is offered to a recording. Fictional ids.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ loadPauses: async () => [] }));
const role = vi.hoisted(() => ({ batches: null as unknown[] | null }));
vi.mock('../src/staff/staffBatches', () => ({ loadStaffBatches: async () => role.batches }));
vi.mock('../src/v6/classes/teachFacts', () => ({ LESSONS_BACK: 0, WEEK_MARGIN: 0, loadTeachFacts: async () => ({ started: {}, weeks: {} }) }));
import { loadClassRows } from '../src/v6/classes/load';
import { STAFF_MS } from '../src/v6/classes/whoTeaches';
import { seen } from '../src/v6/shell/seen';
import { todayKey } from '../src/v6/today/model';
beforeEach(() => { seen.forget(); role.batches = null; });

const client = (staff: { data: unknown; error: unknown }) => ({ from: (table: string) => { const q: any = { then: (ok: (r: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(table === 'academy_staff' ? staff : { data: [], error: null }).then(ok, no) }; for (const k of ['select', 'eq', 'gte', 'lte', 'is', 'order', 'range', 'maybeSingle']) q[k] = () => q; return q; } });
const read = (staff: { data: unknown; error: unknown }) => loadClassRows({ academyId: 'a1', userId: 'owner', timezone: 'Asia/Kolkata', client: client(staff) });
const line = (user_id: string, role: string, batch_ids: string[]) => ({ user_id, role, batch_ids, granted_at: null });

it('the groups of the other coaches, never the reader’s own or an admin’s', async () => { expect((await read({ data: [line('coach-asha', 'coach', ['b2']), line('owner', 'coach', ['b1']), line('desk', 'admin', ['b3'])], error: null })).theirs).toEqual(['b2']); });
it('nobody else teaches here: none', async () => { expect((await read({ data: [], error: null })).theirs).toEqual([]); });
it('an administrator teaches no class and may not read who does: every class is another coach’s, whatever the list says (QA-DEF-15095)', async () => {
  const rooms = [{ id: 'b1', name: 'A' }, { id: 'b2', name: 'B' }], other = client({ data: [], error: null }), c = { from: (t: string) => { if (t !== 'batches') return other.from(t); const q: any = { then: (ok: any, no: any) => Promise.resolve({ data: rooms, error: null }).then(ok, no) }; for (const k of ['select', 'eq', 'order', 'range']) q[k] = () => q; return q; } };
  expect((await loadClassRows({ academyId: 'a1', userId: 'desk', timezone: 'Asia/Kolkata', client: c, admin: true })).theirs).toEqual(['b1', 'b2']);
});
it('the staff list cannot be read: the classes still are, and it is left out', async () => { const rows = await read({ data: null, error: { message: 'no' } }); expect(rows.sessions).toEqual([]); expect(rows.theirs).toBeUndefined(); });

// P413, B1 on #967: a list that is not known is never "nobody else". Each entry of `answers` is one request for the staff list; the last one is repeated.
describe('the staff list fails or is slow', () => {
  type Answer = { data: unknown; error: unknown } | 'never' | { after: number; data: unknown; error: unknown };
  const no = { data: null, error: { code: '500', message: 'no' } }, theirs = { data: [line('coach-asha', 'coach', ['b2'])], error: null }, alone = { data: [], error: null };
  let asked = 0;
  const server = (...answers: Answer[]) => { asked = 0; const other = client(alone); return { from: (table: string) => { if (table !== 'academy_staff') return other.from(table); const a = answers[Math.min(asked++, answers.length - 1)], q: any = { then: (ok: any, bad: any) => (a === 'never' ? new Promise(() => undefined) : 'after' in a ? new Promise(r => setTimeout(() => r(a), a.after)) : Promise.resolve(a)).then(ok, bad) }; for (const k of ['select', 'eq', 'is']) q[k] = () => q; return q; } }; };
  const load = (c: ReturnType<typeof server>, who: { userId?: string; academyId?: string; now?: Date } = {}) => loadClassRows({ academyId: 'a1', userId: 'owner', timezone: 'Asia/Kolkata', client: c, ...who });
  const home = (team: string[] | null, now = '2026-12-21T10:00:00Z') => seen.read(todayKey('a1', 'Asia/Kolkata'), async () => ({ teach: { now }, ...(team && { team: { theirs: team, joinedAt: null } }) }));
  afterEach(() => { vi.useRealTimers(); });

  it('the last list known is kept, and it is not asked twice', async () => { await load(server(theirs)); expect((await load(server(no))).theirs).toEqual(['b2']); expect(asked).toBe(1); });
  it('a coach who is known to work alone keeps their classes', async () => { await load(server(alone)); expect((await load(server(no))).theirs).toEqual([]); });
  it('what Home read counts too, also when something was changed since', async () => { await home(['b2']); seen.outdate('today '); expect((await load(server(no))).theirs).toEqual(['b2']); });
  it('of Home’s list and its own, the later one', async () => {
    await load(server(alone), { now: new Date('2026-12-21T09:00:00Z') }); await home(['b2']); expect((await load(server(no))).theirs).toEqual(['b2']);
    await load(server(alone), { now: new Date('2026-12-21T11:00:00Z') }); expect((await load(server(no))).theirs).toEqual([]);
  });
  it('never known: asked once more, and that answer counts', async () => { expect((await load(server(no, theirs))).theirs).toEqual(['b2']); expect(asked).toBe(2); });
  it('never known and twice no answer: not known, and no third time', async () => { expect((await load(server(no))).theirs).toBeUndefined(); expect(asked).toBe(2); });
  it('never the list of another coach or academy', async () => { await load(server(alone)); expect((await load(server(no), { userId: 'other' })).theirs).toBeUndefined(); expect((await load(server(no), { academyId: 'a2' })).theirs).toBeUndefined(); });
  it('signed out: forgotten, also an answer that comes after it', async () => {
    await load(server(alone)); seen.forget(); expect((await load(server(no))).theirs).toBeUndefined();
    vi.useFakeTimers(); const late = load(server({ after: 10, ...alone })); seen.forget(); await vi.advanceTimersByTimeAsync(3 * STAFF_MS); await late; vi.useRealTimers(); expect((await load(server(no))).theirs).toBeUndefined();
  });
  it('an invited coach reads only their own groups: nothing to wait for', async () => { role.batches = []; expect((await load(server('never'))).theirs).toEqual([]); });
  it('no answer never keeps the classes away: the known list after one wait, else not known after two', async () => {
    vi.useFakeTimers(); let rows: { theirs?: string[] } | null = null; const start = () => { rows = null; void load(server('never')).then(r => { rows = r; }); };
    start(); await vi.advanceTimersByTimeAsync(2 * STAFF_MS + 10); expect(rows).not.toBeNull(); expect(rows!.theirs).toBeUndefined();
    await home(['b2']); start(); await vi.advanceTimersByTimeAsync(STAFF_MS + 10); expect(rows!.theirs).toEqual(['b2']);
  });
  it('a slow answer that comes while it is asked again counts, and a later one is known the next time', async () => {
    vi.useFakeTimers(); const slow = load(server({ after: STAFF_MS + 200, ...theirs }, 'never')); await vi.advanceTimersByTimeAsync(STAFF_MS + 300); expect((await slow).theirs).toEqual(['b2']);
    seen.forget(); const later = load(server({ after: 5 * STAFF_MS, ...theirs }, 'never')); await vi.advanceTimersByTimeAsync(6 * STAFF_MS); expect((await later).theirs).toBeUndefined(); expect((await load(server(no))).theirs).toEqual(['b2']);
  });
});
