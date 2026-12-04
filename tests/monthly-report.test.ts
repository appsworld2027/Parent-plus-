// M2-23 MR-01..08
import { describe, expect, it } from 'vitest';
import { monthlyReport, previousMonth } from '../src/reports/monthlyReport';
import { sendMonthlyReportInApp, isSentReport } from '../src/reports/sendReport';

const tz = 'Asia/Kolkata';
const marks = [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }, { status: 'late', starts_at: '2026-11-10T12:00:00Z' }, { status: 'absent', starts_at: '2026-11-17T12:00:00Z' }, { status: 'present', starts_at: '2026-10-27T12:00:00Z' }];
describe('monthly report', () => {
  it('MR-01 counts attended, late and missed for the month only', () => { const r = monthlyReport('Fictional Academy', 'Asha', '2026-11', tz, marks, []); expect([r.held, r.attended, r.late, r.absent]).toEqual([3, 2, 1, 1]); });
  it('MR-02 text names academy, month and child', () => { const t = monthlyReport('Fictional Academy', 'Asha', '2026-11', tz, marks, []).text; expect(t).toContain('Fictional Academy — November 2026 progress for Asha'); expect(t).toContain('attended 2 of 3 (1 late), missed 1'); });
  it('MR-03 includes up to 3 newest coach notes of that month', () => {
    const notes = [1, 2, 3, 4].map(d => ({ recorded_at: `2026-11-0${d}T08:00:00Z`, note: `Note ${d}` })).concat([{ recorded_at: '2026-10-30T08:00:00Z', note: 'Old' }]);
    expect(monthlyReport('A', 'B', '2026-11', tz, [], notes).notes).toEqual(['Note 4', 'Note 3', 'Note 2']);
  });
  it('MR-04 empty month is flagged and says so honestly', () => { const r = monthlyReport('A', 'B', '2026-09', tz, marks, []); expect(r.empty).toBe(true); expect(r.text).toContain('Nothing was recorded this month.'); });
  it('MR-05 month boundary uses the academy timezone', () => expect(monthlyReport('A', 'B', '2026-12', tz, [{ status: 'present', starts_at: '2026-11-30T19:00:00Z' }], []).held).toBe(1));
  it('MR-06 blank notes are skipped and long ones trimmed', () => { const r = monthlyReport('A', 'B', '2026-11', tz, [], [{ recorded_at: '2026-11-02T00:00:00Z', note: '   ' }, { recorded_at: '2026-11-03T00:00:00Z', note: 'x'.repeat(500) }]); expect(r.notes).toEqual(['x'.repeat(300)]); });
  it('MR-07 previousMonth wraps the year', () => { expect(previousMonth('2026-01')).toBe('2025-12'); expect(previousMonth('2026-11')).toBe('2026-10'); });
  it('MR-08 no attendance means no class line', () => expect(monthlyReport('A', 'B', '2026-11', tz, [], [{ recorded_at: '2026-11-02T00:00:00Z', note: 'Good' }]).text).not.toContain('Classes:'));
});

describe('independent review fixes', () => {
  it('MR-12 only present/late count as attended; unknown statuses are ignored', () => {
    const r = monthlyReport('A', 'B', '2026-11', tz, [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }, { status: 'excused', starts_at: '2026-11-04T12:00:00Z' }, { status: 'absent', starts_at: '2026-11-05T12:00:00Z' }], []);
    expect([r.held, r.attended, r.absent]).toEqual([2, 1, 1]);
  });
});

describe('in-app delivery (W1-T8)', () => {
  const text = 'Fictional Academy — November 2026 progress for Asha\nClasses: attended 2 of 3';
  const args = (over = {}) => ({ academy: 'a1', student: 's1', text, observationId: 'o1', requestId: 'r1', previewed: true, ...over });
  const harness = (rpcResult: (name: string) => { data?: unknown; error?: unknown }) => {
    const calls: { name: string; args: any }[] = [];
    const db: any = {
      rpc: (name: string, a: any) => { calls.push({ name, args: a }); const r = rpcResult(name); const out = { data: r.data ?? null, error: r.error ?? null }; return { single: async () => out, then: (f: any, g: any) => Promise.resolve(out).then(f, g) }; },
      from: () => { const ch: any = { select: () => ch, eq: () => ch, is: () => ch, order: () => ch, limit: async () => ({ data: [{ batch_id: 'b1' }], error: null }) }; return ch; },
    };
    return { db, calls };
  };
  it('SR-01 refuses to send without a preview and makes no database call', async () => {
    const { db, calls } = harness(() => ({}));
    await expect(sendMonthlyReportInApp(db, args({ previewed: false }))).rejects.toThrow(/preview/i); expect(calls).toHaveLength(0);
    await expect(sendMonthlyReportInApp(db, args({ text: '   ' }))).rejects.toThrow(/preview/i); expect(calls).toHaveLength(0);
  });
  it('SR-02 saves one recorded note for that child only, then queues it for that child only', async () => {
    const { db, calls } = harness(n => n === 'save_observation' ? { data: { id: 'o1', revision: 1, status: 'recorded' } } : { data: ['h1'] });
    expect(await sendMonthlyReportInApp(db, args())).toEqual(['h1']);
    expect(calls.map(c => c.name)).toEqual(['save_observation', 'queue_parent_feedback']);
    expect(calls[0].args).toMatchObject({ audience_kind: 'student', recipient_ids: ['s1'], desired_status: 'recorded', target_batch: 'b1', note_text: text });
    expect(calls[1].args).toMatchObject({ selected_students: ['s1'], selected_media: [], target_request: 'r1', expected_revision: 1 });
  });
  it('SR-03 a failed save stops before queueing', async () => {
    const { db, calls } = harness(() => ({ error: { code: '42501' } }));
    await expect(sendMonthlyReportInApp(db, args())).rejects.toBeTruthy(); expect(calls.map(c => c.name)).toEqual(['save_observation']);
  });
  it('SR-04 a sent report is recognised so it never feeds a later report as a coach note', () => {
    expect(isSentReport(text)).toBe(true); expect(isSentReport('Ria mixed two colours today.')).toBe(false);
  });
});
