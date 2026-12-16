// G+4 evidence (lane P195): performance-and-scale items for the coaching overview (D-V4P-L13-13, requirement 5.08).
//  1. attendance is queried 100 classes per query; 2. no table is read past 10,000 rows (pages of 1,000), oldest first;
//  3. 5.08: ONE summary call (coach_overview_summary) replaces all the paged reads, with a safe fall-back while it is missing.
// Counting fake client; no network, no hosted database. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { overviewLoaderFor } from '../../src/space/mount/service';

type Row = Record<string, unknown>;
type Call = { table: string; range?: [number, number]; inSize?: number };
function fake(tables: Record<string, Row[]>, rpc?: () => Promise<{ data: unknown; error: unknown }>) {
  const calls: Call[] = []; const rpcCalls: string[] = [];
  const client = {
    ...(rpc ? { rpc: async (fn: string) => { rpcCalls.push(fn); return rpc(); } } : {}),
    from: (table: string) => {
      const call: Call = { table }; calls.push(call);
      let rows = [...(tables[table] ?? [])];
      const q: Record<string, unknown> = {};
      q.select = () => q; q.order = () => q; q.is = () => q;
      q.eq = (c: string, v: unknown) => { rows = rows.filter(r => r[c] === v); return q; };
      q.lte = (c: string, v: string) => { rows = rows.filter(r => String(r[c]) <= v); return q; };
      q.in = (c: string, vs: unknown[]) => { call.inSize = vs.length; rows = rows.filter(r => vs.includes(r[c])); return q; };
      q.range = (a: number, b: number) => { call.range = [a, b]; rows = rows.slice(a, b + 1); return q; };
      q.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(res);
      return q;
    },
  };
  return { client, calls, rpcCalls };
}
const A = 'acad-g4';
const NOW = new Date('2026-12-14T03:30:00Z');
const at = (i: number) => new Date(Date.parse('2020-01-01T10:00:00Z') + i * 3_600_000).toISOString(); // far in the past, oldest first
const klass = (i: number) => ({ id: `s${i}`, academy_id: A, batch_id: 'b1', starts_at: at(i), ends_at: at(i), room: '', status: 'completed', attendance_revision: 1 });
const mark = (i: number, k: number) => ({ academy_id: A, session_id: `s${i}`, student_id: `k${k}`, status: k % 3 ? 'present' : 'absent' });

describe('G+4 scale: attendance is queried 100 classes per query', () => {
  it('250 classes with 3 marks each: attendance is read in 3 batches (100, 100, 50), never with more than 100 ids, and the result is complete', async () => {
    const tables = { class_sessions: Array.from({ length: 250 }, (_, i) => klass(i)), attendance: Array.from({ length: 250 }, (_, i) => [1, 2, 3].map(k => mark(i, k))).flat() };
    const { client, calls } = fake(tables);
    const out = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    const att = calls.filter(c => c.table === 'attendance');
    expect(att.map(c => c.inSize)).toEqual([100, 100, 50]);
    expect(Math.max(...att.map(c => c.inSize!))).toBeLessThanOrEqual(100);
    expect(out.history).toHaveLength(250);
    expect(out.attendance.reduce((n, a) => n + a.marked, 0)).toBe(750);
  });
  it('a batch of 100 classes with 4,500 marks is paged inside the query (pages of 1,000, 5 reads) so no mark is lost', async () => {
    const tables = { class_sessions: Array.from({ length: 100 }, (_, i) => klass(i)), attendance: Array.from({ length: 100 }, (_, i) => Array.from({ length: 45 }, (_, k) => mark(i, k))).flat() };
    const { client, calls } = fake(tables);
    const out = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    const att = calls.filter(c => c.table === 'attendance');
    expect(att).toHaveLength(5);
    expect(att.map(c => c.range)).toEqual([[0, 999], [1000, 1999], [2000, 2999], [3000, 3999], [4000, 4999]]);
    expect(out.attendance.reduce((n, a) => n + a.marked, 0)).toBe(4500);
  });
});

describe('G+4 scale: 10,000-row cap per table (D-V4P-L13-13)', () => {
  it('15,000 past classes: class_sessions is read in exactly 10 pages of 1,000 and stops; the OLDEST 10,000 are counted', async () => {
    const tables = { class_sessions: Array.from({ length: 15_000 }, (_, i) => klass(i)) };
    const { client, calls } = fake(tables);
    const out = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    const pages = calls.filter(c => c.table === 'class_sessions');
    expect(pages).toHaveLength(10);
    expect(pages[0].range).toEqual([0, 999]);
    expect(pages[9].range).toEqual([9000, 9999]);
    expect(out.history).toHaveLength(10_000);
    expect(out.history[0].id).toBe('s0');
    expect(out.history.at(-1)!.id).toBe('s9999');
  });
  it('exactly 10,000 rows ends with one empty probe at most (never an unbounded loop), and 999 rows is a single read', async () => {
    const exact = fake({ enrolments: Array.from({ length: 10_000 }, (_, i) => ({ academy_id: A, starts_on: '2026-01-01', ends_on: null, id: i })) });
    const o = await overviewLoaderFor({ client: exact.client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    expect(o.enrolments).toHaveLength(10_000);
    expect(exact.calls.filter(c => c.table === 'enrolments')).toHaveLength(10);
    const small = fake({ enrolments: Array.from({ length: 999 }, (_, i) => ({ academy_id: A, starts_on: '2026-01-01', ends_on: null, id: i })) });
    await overviewLoaderFor({ client: small.client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    expect(small.calls.filter(c => c.table === 'enrolments')).toHaveLength(1);
  });
});

describe('G+4 requirement 5.08: one summary query', () => {
  const summary = { history: [], attendance: [{ date: '2026-12-01', present: 4, marked: 5 }], enrolments: [], fees: [], parentConnections: [] };
  it('with coach_overview_summary applied: ONE rpc call and zero table reads, whatever the volume', async () => {
    const { client, calls, rpcCalls } = fake({ class_sessions: Array.from({ length: 15_000 }, (_, i) => klass(i)) }, async () => ({ data: summary, error: null }));
    const out = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
    expect(rpcCalls).toEqual(['coach_overview_summary']);
    expect(calls).toEqual([]);
    expect(out).toEqual(summary);
  });
  it('while the function is not applied (PGRST202 or 42883): falls back to the paged reads', async () => {
    for (const code of ['PGRST202', '42883']) {
      const { client, calls, rpcCalls } = fake({ class_sessions: [klass(1)] }, async () => ({ data: null, error: { code } }));
      const out = await overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })();
      expect(rpcCalls).toHaveLength(1);
      expect(calls.some(c => c.table === 'class_sessions')).toBe(true);
      expect(out.history).toHaveLength(1);
    }
  });
  it('any other error or a malformed result fails the load closed (no half-numbers on screen)', async () => {
    for (const r of [{ data: null, error: { code: '42501' } }, { data: { history: 'x' }, error: null }]) {
      const { client } = fake({}, async () => r);
      await expect(overviewLoaderFor({ client, academy: A, timezone: 'Asia/Kolkata', now: () => NOW })()).rejects.toThrow('overview read failed');
    }
  });
});
