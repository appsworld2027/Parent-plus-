// Browserless: Students-row signals read the right tables, page past 500 rows, and fail as a whole.
import { describe, expect, it, vi } from 'vitest';
import { fakeSupabase, type Call } from './support/fakeSupabase';
const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { loadStudentSignals } from '../src/roster/service';
import { summariseStudents } from '../src/roster/studentSummary';

function use(h: (c: Call) => { data?: unknown[]; error?: unknown }) { const f = fakeSupabase(h); holder.client = f.client; return f; }
const att = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => ({ session_id: `x${offset + i}`, student_id: 'a', status: 'present' }));

describe('loadStudentSignals', () => {
  it('joins recorded observations to recipients, scopes by academy and overdue filter', async () => {
    const f = use(c => c.table === 'attendance' ? { data: att(2) } : c.table === 'observations' ? { data: [{ id: 'o1', created_at: '2026-11-26T08:00:00Z' }] }
      : c.table === 'observation_recipients' ? { data: [{ observation_id: 'o1', student_id: 'a' }, { observation_id: 'draft', student_id: 'a' }] }
      : { data: [{ id: 'i1', enrolment_id: 'e1' }] });
    const r = await loadStudentSignals('acad', '2026-12-01');
    expect(r.updates).toEqual([{ student_id: 'a', at: '2026-11-26T08:00:00Z' }]); // unrecorded (draft) observation ignored
    expect(r.overdueEnrolments).toEqual(['e1']);
    expect(f.calls.every(c => c.filters.some(x => x[0] === 'eq' && x[1] === 'academy_id' && x[2] === 'acad'))).toBe(true);
    expect(f.calls.find(c => c.table === 'observations')!.filters).toEqual(expect.arrayContaining([['eq', 'status', 'recorded']]));
    expect(f.calls.find(c => c.table === 'attendance')!.filters).toEqual(expect.arrayContaining([['gte', 'updated_at', '2026-09-02T00:00:00.000Z']]));
    const fee = f.calls.find(c => c.table === 'fee_invoice_balances')!;
    expect(fee.filters).toEqual(expect.arrayContaining([['lt', 'due_on', '2026-12-01'], ['gt', 'balance_paise', 0], ['is', 'voided_at', null]]));
    expect(summariseStudents({ ...r, enrolmentStudent: { e1: 'a' } }).a).toMatchObject({ attendancePct: 100, overdue: true });
  });
  it('pages attendance beyond 500 rows', async () => {
    const f = use(c => c.table === 'attendance' ? { data: att(c.offset === 0 ? 500 : 3, c.offset) } : {});
    const r = await loadStudentSignals('acad', '2026-12-01');
    expect(r.attendance).toHaveLength(503);
    expect(f.calls.filter(c => c.table === 'attendance').map(c => c.offset)).toEqual([0, 500]);
  });
  it('rejects when any read fails so the screen shows plain rows', async () => {
    use(c => c.table === 'fee_invoice_balances' ? { error: { message: 'boom' } } : {});
    await expect(loadStudentSignals('acad', '2026-12-01')).rejects.toBeTruthy();
  });
});
