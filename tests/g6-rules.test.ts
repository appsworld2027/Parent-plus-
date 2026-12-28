// G6 rules: kind check-in (KC-*), academy report (AR-*), export and closure (EX-*, CL-*). Fictional data only.
import { describe, expect, it } from 'vitest';
import { recentAbsences, draftCheckIn, checkCheckIn, sendCheckIn } from '../src/checkins/rules';
import { academyAttendance, REPORT_DEFINITIONS } from '../src/reports/academyReport';
import { buildExport, EXPORT_ORDER, EXPORT_TABLES, readForExport, requestClosure, cancelClosure } from '../src/account/rules';
const rpc = (r: { error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; return { calls, rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); if (r === 'throw') throw new Error('x'); return { data: true, error: (r.error as any) ?? null }; } }; };
const S = (id: string, at: string, status = 'scheduled') => ({ id, starts_at: at, status });
const NOW = new Date('2026-11-30T10:00:00Z');
describe('kind check-in', () => {
  it('KC-01 counts the latest unbroken run of absences, newest first, ignoring cancelled and future classes', () => {
    const sessions = [S('1', '2026-11-10T10:00:00Z'), S('2', '2026-11-12T10:00:00Z'), S('3', '2026-11-14T10:00:00Z', 'cancelled'), S('4', '2026-11-16T10:00:00Z'), S('5', '2026-12-05T10:00:00Z')];
    const marks = [{ session_id: '1', status: 'present' }, { session_id: '2', status: 'absent' }, { session_id: '4', status: 'absent' }, { session_id: '5', status: 'absent' }];
    expect(recentAbsences(sessions, marks, NOW)).toEqual({ count: 2, dates: ['2026-11-12', '2026-11-16'] });
    expect(recentAbsences(sessions, [{ session_id: '4', status: 'present' }, { session_id: '2', status: 'absent' }], NOW).count).toBe(0);
    expect(recentAbsences([], [], NOW).count).toBe(0);
  });
  it('KC-02 the draft states a fact and asks, with no prediction or pressure', () => {
    const d = draftCheckIn('Fictional Ria', 'Fictional Studio', { count: 3, dates: ['2026-11-10', '2026-11-12', '2026-11-16'] });
    expect(d).toContain('Fictional Ria'); expect(d).toContain('3'); expect(d).toContain('Is everything okay'); expect(checkCheckIn(d)).toBeNull();
  });
  it('KC-03 a prediction, deadline, comparison, blank or over-long text is refused', () => {
    for (const t of ['She will drop out soon', 'Ria is at risk of leaving', 'She is behind the others', 'Pay by Friday', 'She dropped out', "She'll stop coming", 'She might quit', 'at-risk of leaving', 'falling behind', 'Ria will\u200B leave', 'gonna quit', 'We will see her soon', '   ', 'x'.repeat(1001)]) expect(checkCheckIn(t)).not.toBeNull();
    expect(checkCheckIn('We missed Ria on 10 Nov. Is everything okay?')).toBeNull();
  });
  it('KC-03b the academy name is not judged, only the message', () => { expect(checkCheckIn('Best Chess Academy\nRia was marked absent. Is everything okay?', 'Best Chess Academy')).toBeNull(); expect(checkCheckIn('Best Chess Academy\nRia is falling behind', 'Best Chess Academy')).not.toBeNull(); });
  it('KC-04 sending needs the coach-approved text and uses the family message function', async () => {
    const c = rpc({}); expect((await sendCheckIn(c, 'l1', 'She will drop out')).ok).toBe(false); expect(c.calls).toHaveLength(0);
    expect((await sendCheckIn(c, 'l1', 'We missed Ria. Is everything okay?')).ok).toBe(true); expect(c.calls[0]).toEqual(['send_family_message', { target_link: 'l1', body_in: 'We missed Ria. Is everything okay?' }]);
    expect((await sendCheckIn(rpc({ error: { message: 'x' } }), 'l1', 'Is everything okay?')).ok).toBe(false); expect((await sendCheckIn(rpc('throw'), 'l1', 'Is everything okay?')).ok).toBe(false); expect((await sendCheckIn(null, 'l1', 'Is everything okay?')).ok).toBe(false);
  });
});
describe('academy report', () => {
  it('AR-01 counts held classes and marks for the month; rate = attended of (attended + absent); excused and unmarked left out', () => {
    const sessions = [S('1', '2026-11-03T10:00:00Z'), S('2', '2026-11-05T10:00:00Z'), S('3', '2026-11-07T10:00:00Z', 'cancelled'), S('4', '2026-10-30T10:00:00Z'), S('5', '2026-11-09T10:00:00Z')];
    const marks = [{ session_id: '1', student_id: 'a', status: 'present' }, { session_id: '1', student_id: 'b', status: 'absent' }, { session_id: '2', student_id: 'a', status: 'late' }, { session_id: '2', student_id: 'b', status: 'excused' }, { session_id: '4', student_id: 'a', status: 'absent' }, { session_id: '3', student_id: 'a', status: 'absent' }];
    expect(academyAttendance(sessions, marks, '2026-11', 'Asia/Kolkata')).toMatchObject({ held: 3, cancelled: 1, present: 1, late: 1, absent: 1, excused: 1, ratePercent: 67, empty: false });
  });
  it('AR-02 no marks gives no rate (never a zero) and says so; definitions are written for every figure', () => {
    const r = academyAttendance([S('1', '2026-11-03T10:00:00Z')], [], '2026-11', 'Asia/Kolkata'); expect(r.ratePercent).toBeNull(); expect(r.held).toBe(1);
    expect(academyAttendance([], [], '2026-11', 'Asia/Kolkata').empty).toBe(true);
    expect(REPORT_DEFINITIONS.map(d => d.name)).toEqual(['Classes held', 'Attendance rate', 'Excused']); expect(REPORT_DEFINITIONS.every(d => d.text.length > 20)).toBe(true);
  });
});
describe('export and closure', () => {
  it('EX-01 builds a dated JSON file with every listed table and a count', () => {
    const f = buildExport({ students: [{ id: 's1', name: 'Fictional Ria' }], batches: [] }, 'Fictional Studio', new Date('2026-11-30T05:00:00Z'));
    expect(f.filename).toBe('fictional-studio-export-2026-11-30.json'); const j = JSON.parse(f.json);
    expect(j.academy).toBe('Fictional Studio'); expect(j.counts.students).toBe(1); expect(j.counts.batches).toBe(0); expect(Object.keys(j.tables)).toEqual(EXPORT_TABLES.slice(0, 8));
    expect(buildExport({}, '???', NOW).filename).toBe('academy-export-2026-11-30.json');
  });
  it('EX-02 (V6 W5) what was seen in each child is in the export, in a stable order', () => { expect(EXPORT_TABLES).toContain('feedback_facts'); expect(EXPORT_ORDER.feedback_facts).toEqual(['observation_id']); });
  it('EX-03 only the facts table may be missing on an older server; every other failure stops the export', async () => {
    const missing = async () => { throw { code: 'PGRST205' }; }; expect(await readForExport('feedback_facts', missing)).toEqual([]);
    await expect(readForExport('students', missing)).rejects.toBeTruthy(); await expect(readForExport('feedback_facts', async () => { throw { code: '42501' }; })).rejects.toBeTruthy();
  });
  it('CL-01 closure is requested through a database function and can be cancelled', async () => {
    const c = rpc({}); expect((await requestClosure(c, 'a')).ok).toBe(true); expect(c.calls[0]).toEqual(['request_account_closure', { target_academy: 'a' }]);
    expect((await cancelClosure(c, 'a')).ok).toBe(true); expect(c.calls[1][0]).toBe('cancel_account_closure');
    for (const x of [() => requestClosure(rpc({ error: { message: 'x' } }), 'a'), () => cancelClosure(rpc('throw'), 'a'), () => requestClosure(null, 'a')]) { const r = await x(); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
});
describe('S-45 wired closure request: unconfirmed e-mail', () => {
  it('the closure request names the reason when the e-mail is not confirmed, and nothing changes', async () => {
    const { requestClosure } = await import('../src/account/rules');
    expect(await requestClosure({ rpc: async () => ({ data: null, error: { message: 'Confirm your e-mail address first' } }) }, 'a')).toEqual({ ok: false, reason: 'Confirm your e-mail address first. Nothing was recorded.' });
  });
});
