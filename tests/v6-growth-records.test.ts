// QA-DEF-13440 and 13448: praise and starting numbers come from the coach's own records, never from V6's samples. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { heldEveryWeek, loadSteady, loadStart, startFrom } from '../src/v6/growth/records';

const NOW = new Date('2026-12-21T04:11:00Z'), ago = (days: number, status = 'scheduled') => ({ ends_at: new Date(NOW.getTime() - days * 86_400_000).toISOString(), status, attendance_revision: 1 });
const client = (answers: Record<string, unknown>) => { const asked: string[] = []; return { asked, from: (n: string) => { asked.push(n); const q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any) => Promise.resolve(answers[n] ?? { data: [], error: null }).then(ok) : () => q }); return q; } }; };
describe('heldEveryWeek', () => {
  it('a class in each of the last four weeks', () => expect(heldEveryWeek([ago(1), ago(8), ago(15), ago(22)], NOW)).toBe(true));
  it('not minutes after setup, not with a week missing, not for cancelled or future classes', () => {
    for (const rows of [[], [ago(1), ago(8), ago(22)], [ago(1), ago(8, 'cancelled'), ago(15), ago(22)], [ago(-1), ago(-8), ago(-15), ago(-22)], [ago(1), ago(2), ago(3), ago(4)]]) expect(heldEveryWeek(rows, NOW)).toBe(false);
  });
  it('dates in the timetable alone are no record: a coach away for weeks is not praised (QA-DEF-13618); a class run in the app counts', async () => {
    const planned = [1, 8, 15, 22].map((d, i) => ({ ...ago(d), id: `s${i}`, attendance_revision: 0 })); expect(heldEveryWeek(planned, NOW)).toBe(false); expect(heldEveryWeek(planned, NOW, new Set(['s0', 's1', 's2', 's3']))).toBe(true);
    const runs = { data: planned.map(s => ({ session_id: s.id })), error: null }; expect(await loadSteady('a', NOW, client({ class_sessions: { data: planned, error: null } }))).toBe(false); expect(await loadSteady('a', NOW, client({ class_sessions: { data: planned, error: null }, class_runs: runs }))).toBe(true);
  });
  it('a failed read never praises', async () => { expect(await loadSteady('a', NOW, client({ class_sessions: { data: null, error: { code: 'x' } } }))).toBe(false); expect(await loadSteady('a', NOW, null)).toBe(false); });
});
describe('startFrom', () => {
  const fee = (id: string, monthly_fee_paise: number | null) => ({ id, monthly_fee_paise }), kids = (batch: string, n: number) => Array.from({ length: n }, () => ({ batch_id: batch }));
  it('the coach’s usual class size and fee, on the sliders’ steps', () => expect(startFrom([fee('a', 150000), fee('b', 150000), fee('c', 400000)], [...kids('a', 10), ...kids('b', 14), ...kids('gone', 9)])).toEqual({ students: 12, fee: 1500 }));
  it('nothing recorded: the lowest place on each slider, not a sample number', () => { expect(startFrom([], [])).toEqual({ students: 4, fee: 500 }); expect(startFrom([fee('a', null), fee('b', 0)], [])).toEqual({ students: 4, fee: 500 }); });
  it('stays inside the sliders', () => expect(startFrom([fee('a', 900000)], kids('a', 44))).toEqual({ students: 30, fee: 5000 }));
  it('a staff coach’s fees are never asked for; a failed read starts at the lowest place', async () => {
    const c = client({}); expect(await loadStart('a', false, c)).toEqual({ students: 4, fee: 500 }); expect(c.asked).toEqual([]);
    expect(await loadStart('a', true, client({ batches: { data: null, error: { code: 'x' } } }))).toEqual({ students: 4, fee: 500 });
  });
});
