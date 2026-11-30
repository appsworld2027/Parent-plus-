// loadReport wiring (RP-02, RP-03): reads only this academy's tables and builds the same report as the pure rules.
import { describe, expect, it } from 'vitest';
import { fakeSupabase } from './support/fakeSupabase';
import { loadReport } from '../src/reports/reportService';
const data: Record<string, unknown[]> = {
  students: [{ id: 's', name: 'Fictional Ria', archived_at: null }], batches: [{ id: 'b', name: 'Clay' }], enrolments: [{ id: 'e', student_id: 's', batch_id: 'b', starts_on: '2026-01-01', ends_on: null }],
  fee_invoices: [{ id: 'i', enrolment_id: 'e', billing_month: '2026-11-01', amount_paise: 100000 }], fee_payments: [{ invoice_id: 'i', amount_paise: 40000 }],
  class_sessions: [{ id: 'c', batch_id: 'b', starts_at: '2026-11-10T10:00:00Z', status: 'completed' }], attendance: [{ session_id: 'c', student_id: 's', status: 'excused' }],
};
const { client, calls } = fakeSupabase(c => ({ data: c.offset === 0 ? data[c.table] ?? [] : [] }));
describe('loadReport', () => {
  it('RP-03 collection joins invoice to child name and subtracts payments', async () => { const r = await loadReport(client as any, 'Collection', 'acad', 'Asia/Kolkata', '2026-11-30'); expect(r.rows[1]).toEqual(['Fictional Ria', '2026-11', '1000.00', '400.00', '600.00']); });
  it('RP-01 enrolment', async () => { expect((await loadReport(client as any, 'Enrolment', 'acad', 'Asia/Kolkata', '2026-11-30')).rows[1]).toEqual(['Fictional Ria', 'Clay', '2026-01-01']); });
  it('RP-02 attendance keeps excused; every read is scoped to the academy', async () => {
    expect((await loadReport(client as any, 'Attendance', 'acad', 'Asia/Kolkata', '2026-11-30', new Date('2026-11-30T00:00:00Z'))).tally).toEqual({ excused: 1 });
    expect(calls.every(c => c.filters.some(f => f[0] === 'eq' && f[1] === 'academy_id' && f[2] === 'acad'))).toBe(true);
  });
});
