// V4 lane L4 (P42) scenario tests S-15, S-16, S-17, S-19 against the real source. Fictional data only.
import { describe, expect, it } from 'vitest';
import { createRepeats, planRepeats, previewMatches, repeatKey, type RepeatInput } from '../../../../src/classes/repeat';
import { weekWarnings, MIN_TRAVEL_MINUTES, type WeekEvent } from '../../../../src/classes/weekClash';
import { eligibleStudents, completeMarks, type ClassContext, type ClassSession, type Marks } from '../../../../src/classes/model';
import { unmarkedNames, unmarkedProblem, rosterReview, saveRoute, createSaveOnce } from '../../../../src/classes/attendanceRules';
import { correctionProblem, changedMarks } from '../../../../src/classes/history';
import { decideSave, reconnectPrompt, isStaleOnReconnect } from '../../../../src/classes/offlineSave';
import { createAttendanceDrafts } from '../../../../src/classes/drafts';

const TZ = 'Asia/Kolkata';
let n = 0; const ctx = (over: Record<string, unknown> = {}) => ({ timezone: TZ, existing: [], newId: () => `id${++n}`, ...over });
// Saturday 5 pm weekly for 8 weeks from Sat 2026-01-03 (no national holiday on a Saturday we use below).
const weekly: RepeatInput = { batch: 'b1', startDate: '2026-02-07', startTime: '17:00', endTime: '18:00', room: 'Hall', weeks: 8 };

describe('S-15 repeating schedule preview', () => {
  it('S-15 preview lists weekly dates and skips a holiday and an existing class', () => {
    const existing = [{ batch_id: 'b1', starts_at: '2026-02-21T11:30:00.000Z' }];
    const r = planRepeats(weekly, ctx({ existing, holidayDates: ['2026-02-14'] })); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-02-07', '2026-02-28', '2026-03-07', '2026-03-14', '2026-03-21', '2026-03-28']);
    expect(r.skipped.map(s => [s.date, s.reason])).toEqual([['2026-02-14', 'holiday'], ['2026-02-21', 'already scheduled']]);
  });
  it('S-15 0 and 53 occurrences are refused; nothing planned', () => {
    for (const weeks of [0, 53, -1, 1.5]) { const r = planRepeats({ ...weekly, weeks }, ctx()); expect(r.ok, String(weeks)).toBe(false); }
  });
  it('S-15 month-end start keeps weekly steps and stays one class per week', () => {
    const r = planRepeats({ ...weekly, startDate: '2026-01-31', weeks: 3 }, ctx()); if (!r.ok) throw new Error(r.reason);
    expect(r.items.map(i => i.date)).toEqual(['2026-01-31', '2026-02-07', '2026-02-14']);
  });
  it('S-15 a retry after a lost save creates no duplicates (re-plan skips what exists; same call twice sends each class once per plan)', async () => {
    const db: { batch_id: string; starts_at: string }[] = []; let calls = 0;
    const save = async (_a: string, d: { batch: string; startDate: string; startTime: string }) => { calls++; if (calls === 3) throw new Error('lost'); db.push({ batch_id: d.batch, starts_at: new Date(`${d.startDate}T${d.startTime}:00+05:30`).toISOString() }); };
    const first = planRepeats({ ...weekly, weeks: 4 }, ctx({ existing: db })); if (!first.ok) throw new Error(first.reason);
    const r1 = await createRepeats('a1', first.items, TZ, save); expect(r1).toMatchObject({ created: 3, failed: 1 });
    const again = planRepeats({ ...weekly, weeks: 4 }, ctx({ existing: db })); if (!again.ok) throw new Error(again.reason);
    expect(again.items).toHaveLength(1); expect(again.skipped.filter(s => s.reason === 'already scheduled')).toHaveLength(3);
    await createRepeats('a1', again.items, TZ, save); expect(new Set(db.map(d => d.starts_at)).size).toBe(db.length); expect(db).toHaveLength(4);
  });
  it('S-15 changing the rule after a preview makes that preview stale (needs a new preview)', () => {
    const key = repeatKey(weekly);
    expect(previewMatches(key, weekly)).toBe(true);
    for (const change of [{ weeks: 9 }, { startTime: '16:00' }, { startDate: '2026-02-14' }, { endTime: '19:00' }, { batch: 'b2' }, { room: 'Other' }]) expect(previewMatches(key, { ...weekly, ...change }), JSON.stringify(change)).toBe(false);
    expect(previewMatches(null, weekly)).toBe(false);
  });
});

const ev = (id: string, academy: string, start: string, end: string, kind: WeekEvent['kind'], venue: string): WeekEvent => ({ id, academy, kind, venue, startsAt: `2026-02-07T${start}:00+05:30`, endsAt: `2026-02-07T${end}:00+05:30` });
describe('S-16 private lesson clash and venue travel', () => {
  it('S-16 a private lesson overlapping a batch is a clash for both', () => {
    const w = weekWarnings([ev('b', 'A1', '17:00', '18:00', 'batch', 'Hall A'), ev('p', 'A1', '17:30', '18:30', 'private', 'Hall A')]);
    expect(w.map(x => [x.id, x.kind]).sort()).toEqual([['b', 'clash'], ['p', 'clash']]);
  });
  it('S-16 different venues exactly 30 minutes apart: no warning; 29: travel warning', () => {
    expect(MIN_TRAVEL_MINUTES).toBe(30);
    expect(weekWarnings([ev('a', 'A1', '16:00', '17:00', 'batch', 'Hall A'), ev('b', 'A1', '17:30', '18:30', 'private', 'Hall B')])).toEqual([]);
    const w = weekWarnings([ev('a', 'A1', '16:00', '17:00', 'batch', 'Hall A'), ev('b', 'A1', '17:29', '18:30', 'private', 'Hall B')]);
    expect(w.map(x => [x.id, x.kind]).sort()).toEqual([['a', 'travel'], ['b', 'travel']]);
  });
  it('S-16 same venue back to back has no travel warning; 20 minutes between venues warns', () => {
    expect(weekWarnings([ev('a', 'A1', '16:00', '17:00', 'batch', 'Hall A'), ev('b', 'A1', '17:00', '18:00', 'batch', 'Hall A')])).toEqual([]);
    expect(weekWarnings([ev('a', 'A1', '16:00', '17:00', 'batch', 'Hall A'), ev('b', 'A1', '17:20', '18:00', 'private', 'Hall B')])).toHaveLength(2);
  });
  it('S-16 events in two academies clash by time only and the result carries no student or child data', () => {
    const w = weekWarnings([ev('x', 'A1', '17:00', '18:00', 'batch', 'Hall A'), ev('y', 'A2', '17:30', '18:30', 'batch', 'Hall C')]);
    expect(w).toHaveLength(2);
    for (const item of w) expect(Object.keys(item).sort()).toEqual(['academy', 'id', 'kind', 'with']);
  });
  it('S-16 all-day and cancelled events never warn', () => {
    const allDay: WeekEvent = { ...ev('d', 'A1', '00:00', '23:59', 'batch', 'Hall A'), allDay: true };
    expect(weekWarnings([allDay, ev('p', 'A1', '17:30', '18:30', 'private', 'Hall A')])).toEqual([]);
    expect(weekWarnings([{ ...ev('c', 'A1', '17:00', '18:00', 'batch', 'Hall A'), cancelled: true }, ev('p', 'A1', '17:30', '18:30', 'private', 'Hall A')])).toEqual([]);
  });
});

const session = (rev = 0): ClassSession => ({ id: 's1', batch_id: 'b1', starts_at: '2026-02-07T11:30:00Z', ends_at: '2026-02-07T12:30:00Z', room: '', status: 'scheduled', attendance_revision: rev });
const kids = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `k${i + 1}`, name: `Child ${i + 1}`, age_years: 8, archived_at: null }));
const context = (count: number): ClassContext => ({ sessions: [session()], batches: [{ id: 'b1', name: 'Art', room: '', monthly_fee_paise: 0, archived_at: null }] as never,
  students: kids(count) as never, enrolments: kids(count).map(k => ({ student_id: k.id, batch_id: 'b1', starts_on: '2020-01-01', ends_on: null })) as never });
describe('S-17 attendance rules', () => {
  it('S-17 nobody is pre-marked: a fresh class has no marks and the full list is unmarked', () => {
    const c = context(12); const names = unmarkedNames({}, c, session(), TZ);
    expect(names).toHaveLength(12); expect(completeMarks({}, c, session(), TZ)).toBe(false);
  });
  it('S-17 saving with unmarked children lists their names and refuses', () => {
    const c = context(12); const marks: Marks = Object.fromEntries(kids(12).slice(0, 10).map(k => [k.id, 'present' as const]));
    expect(unmarkedNames(marks, c, session(), TZ)).toEqual(['Child 11', 'Child 12']);
    expect(unmarkedProblem(marks, c, session(), TZ)).toBe('Mark these children before saving: Child 11, Child 12.');
    expect(unmarkedProblem(Object.fromEntries(kids(12).map(k => [k.id, 'excused' as const])), c, session(), TZ)).toBeNull(); // all Excused is allowed
  });
  it('S-17 saving with 0 marks is refused; a long list is shortened but still counted', () => {
    expect(unmarkedProblem({}, context(2), session(), TZ)).toContain('Child 1, Child 2');
    expect(unmarkedProblem({}, context(30), session(), TZ)).toMatch(/and 20 more\.$/);
  });
  it('S-17 two children added after the class opened prompt a review before saving', () => {
    const opened = eligibleStudents(context(10), session(), TZ).map(s => s.id);
    const now = eligibleStudents(context(12), session(), TZ).map(s => s.id);
    const r = rosterReview(opened, now); expect(r).toMatchObject({ needsReview: true, added: ['k11', 'k12'], removed: [] });
    expect(rosterReview(opened, opened).needsReview).toBe(false);
    expect(rosterReview(opened, opened.slice(1))).toMatchObject({ needsReview: true, removed: ['k1'] }); // child leaves mid-marking
  });
  it('S-17 a saved class cannot be saved twice: the route is correction with a reason', () => {
    expect(saveRoute(session(0))).toBe('first-save'); expect(saveRoute(session(1))).toBe('correction'); expect(saveRoute({ ...session(0), status: 'cancelled' })).toBe('blocked');
    expect(correctionProblem('')).not.toBeNull(); expect(correctionProblem('  ')).not.toBeNull(); expect(correctionProblem('Marked wrong child')).toBeNull();
    expect(changedMarks({ k1: 'present' }, { k1: 'absent', k2: 'present' })).toEqual([{ student_id: 'k1', status: 'absent' }]);
  });
  it('S-17 a double tap sends one save only', async () => {
    let sent = 0; const once = createSaveOnce(async () => { sent++; await new Promise(r => setTimeout(r, 5)); return 1; });
    const [a, b] = await Promise.all([once(), once()]); expect(sent).toBe(1); expect(a).toBe(1); expect(b).toBeNull();
    await once(); expect(sent).toBe(2); // allowed again after the first finished
  });
});

describe('S-19 offline save keeps the draft', () => {
  it('S-19 offline: nothing saved, draft kept, no success message, ask to review on reconnect', () => {
    const d = decideSave({ online: false, revision: 0 });
    expect(d).toMatchObject({ send: false, keepDraft: true, success: null, onReconnect: 'review' });
    expect(d.message).toMatch(/not saved/i); expect(d.message).not.toMatch(/saved to your class\./i);
  });
  it('S-19 online sends; the success text never appears from an offline decision', () => {
    expect(decideSave({ online: true, revision: 0 })).toMatchObject({ send: true });
    expect(decideSave({ online: false, revision: 3 }).success).toBeNull();
  });
  it('S-19 reconnect asks for review and never sends silently', () => {
    const p = reconnectPrompt({ hasDraft: true }); expect(p).toMatchObject({ autoSend: false, ask: true }); expect(p.text).toMatch(/review/i);
    expect(reconnectPrompt({ hasDraft: false }).ask).toBe(false);
  });
  it('S-19 a class edited meanwhile on another device is stale on reconnect', () => {
    expect(isStaleOnReconnect({ draftRevision: 0, serverRevision: 1 })).toBe(true); expect(isStaleOnReconnect({ draftRevision: 1, serverRevision: 1 })).toBe(false);
  });
  it('S-19 the draft survives a refresh (new draft store on the same storage reads it back)', async () => {
    const mem = new Map<string, string>(); const storage = { getItem: async (k: string) => mem.get(k) ?? null, setItem: async (k: string, v: string) => { mem.set(k, v); }, removeItem: async (k: string) => { mem.delete(k); } };
    await createAttendanceDrafts(storage as never).save({ version: 1, owner: 'u1', academy: 'a1', session: 's1', fingerprint: 'b1|x', revision: 0, marks: { k1: 'present' }, savedAt: '2026-02-07T10:00:00Z' });
    expect((await createAttendanceDrafts(storage as never).read())?.marks).toEqual({ k1: 'present' });
  });
});
