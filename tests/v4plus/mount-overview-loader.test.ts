// L13 mount 6a: overviewLoaderFor reads what L12's CoachingOverview needs, owner-scoped by academy: every past class
// (milestones count all of them), marks per class as {date, present, marked} (late counts as present), today's open
// enrolments, fee invoices as {due_on, paid} (voided ones left out) and active parent links. Any failed read fails the
// whole load (the screen then says so). Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { overviewLoaderFor } from '../../src/space/mount/service';

type Row = Record<string, unknown>;
function fake(tables: Record<string, Row[]>, fail?: string) {
  const calls: string[] = [];
  const client = { rpc: async () => ({ data: null, error: null }), from: (table: string) => {
    calls.push(table);
    let rows = [...(tables[table] ?? [])];
    const q: Record<string, unknown> = {};
    q.select = () => q; q.order = () => q;
    q.eq = (c: string, v: unknown) => { rows = rows.filter(r => r[c] === v); return q; };
    q.lte = (c: string, v: string) => { rows = rows.filter(r => String(r[c]) <= v); return q; };
    q.in = (c: string, vs: unknown[]) => { rows = rows.filter(r => vs.includes(r[c])); return q; };
    q.is = (c: string, v: unknown) => { rows = rows.filter(r => (r[c] ?? null) === v); return q; };
    q.range = (a: number, b: number) => { rows = rows.slice(a, b + 1); return q; };
    q.then = (res: (r: unknown) => unknown) => Promise.resolve(table === fail ? { data: null, error: { message: 'x' } } : { data: rows, error: null }).then(res);
    return q;
  } };
  return { client, calls };
}
const A = 'acad-1';
const s = (id: string, starts_at: string, status = 'completed') => ({ id, academy_id: A, batch_id: 'b1', starts_at, ends_at: starts_at, room: '', status, attendance_revision: 0 });
const tables = () => ({
  class_sessions: [s('s1', '2026-11-02T10:30:00Z'), s('s2', '2026-11-04T10:30:00Z'), s('s3', '2026-12-20T10:30:00Z', 'scheduled'), { ...s('x1', '2026-11-03T10:30:00Z'), academy_id: 'other' }],
  attendance: [
    { academy_id: A, session_id: 's1', student_id: 'k1', status: 'present' }, { academy_id: A, session_id: 's1', student_id: 'k2', status: 'late' },
    { academy_id: A, session_id: 's1', student_id: 'k3', status: 'absent' }, { academy_id: A, session_id: 's2', student_id: 'k1', status: 'absent' },
  ],
  enrolments: [{ academy_id: A, student_id: 'k1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }],
  fee_invoice_balances: [{ academy_id: A, due_on: '2026-11-05', balance_paise: 0, voided_at: null }, { academy_id: A, due_on: '2026-12-05', balance_paise: 150000, voided_at: null }, { academy_id: A, due_on: '2026-10-05', balance_paise: 1, voided_at: '2026-10-06T00:00:00Z' }],
  parent_coach_links: [{ academy_id: A, active: true, linked_at: '2026-11-10T05:00:00Z' }, { academy_id: A, active: false, linked_at: '2026-11-01T05:00:00Z' }],
});

describe('overviewLoaderFor', () => {
  it('maps every past class, marks per class date, enrolments, fees and active parent links for this academy', async () => {
    const { client } = fake(tables());
    const x = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => new Date('2026-12-14T03:30:00Z') })();
    expect(x.history.map(h => h.id)).toEqual(['s1', 's2']);
    expect(x.attendance).toEqual([{ date: '2026-11-02', present: 2, marked: 3 }, { date: '2026-11-04', present: 0, marked: 1 }]);
    expect(x.enrolments).toEqual([{ starts_on: '2026-10-01', ends_on: null }]);
    expect(x.fees).toEqual([{ due_on: '2026-11-05', paid: true }, { due_on: '2026-12-05', paid: false }]);
    expect(x.parentConnections).toEqual([{ connected_at: '2026-11-10T05:00:00Z' }]);
  });
  it('any failed read fails the whole load', async () => {
    for (const t of ['class_sessions', 'attendance', 'enrolments', 'fee_invoice_balances', 'parent_coach_links']) {
      const { client } = fake(tables(), t);
      await expect(overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => new Date('2026-12-14T03:30:00Z') })()).rejects.toThrow();
    }
  });
});

// 5.08: one summary call (public.coach_overview_summary, candidate 202612151970) replaces the five paged reads. Until that candidate is applied
// the function does not exist; then (and only then) the loader falls back to the paged reads. Any other error fails the load.
describe('overviewLoaderFor with the summary query', () => {
  const summary = { history: [{ id: 'h1', batch_id: 'b1', starts_at: '2026-11-02T10:30:00Z', ends_at: '2026-11-02T11:30:00Z', room: '', status: 'completed', attendance_revision: 0 }],
    attendance: [{ date: '2026-11-02', present: 2, marked: 3 }], enrolments: [{ starts_on: '2026-10-01', ends_on: null }], fees: [{ due_on: '2026-11-05', paid: true }], parentConnections: [{ connected_at: '2026-11-10T05:00:00Z' }] };
  const now = () => new Date('2026-12-14T03:30:00Z');
  it('one rpc call, no table read, the summary is returned as is', async () => {
    const { client, calls } = fake(tables());
    const rpc = vi.fn(async () => ({ data: summary, error: null }));
    const x = await overviewLoaderFor({ client: { ...client, rpc } as never, academy: A, timezone: 'Asia/Kolkata', now })();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('coach_overview_summary', { p_academy: A, p_tz: 'Asia/Kolkata', p_now: '2026-12-14T03:30:00.000Z' });
    expect(calls).toEqual([]);
    expect(x).toEqual(summary);
  });
  it('a missing function (not applied yet) falls back to the paged reads', async () => {
    for (const error of [{ code: 'PGRST202' }, { code: '42883' }]) {
      const { client, calls } = fake(tables());
      const x = await overviewLoaderFor({ client: { ...client, rpc: async () => ({ data: null, error }) } as never, academy: A, timezone: 'Asia/Kolkata', now })();
      expect(calls.length).toBeGreaterThan(0);
      expect(x.history.map(h => h.id)).toEqual(['s1', 's2']);
    }
  });
  it('any other rpc error, or a malformed result, fails the load (no silent partial overview)', async () => {
    for (const r of [{ data: null, error: { code: '42501' } }, { data: { history: 'x' }, error: null }]) {
      const { client } = fake(tables());
      await expect(overviewLoaderFor({ client: { ...client, rpc: async () => r } as never, academy: A, timezone: 'Asia/Kolkata', now })()).rejects.toThrow();
    }
  });
});
