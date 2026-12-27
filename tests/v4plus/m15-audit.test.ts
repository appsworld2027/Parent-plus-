// BUILD-PLAN W2.10, lane L7: M15 "Prepared workspace" audit of the existing V4 everyday features (03-MODULE-SPECS M15,
// founder master list 15.01-15.07). "P1 audit = a test or a recorded check that the V4 feature is reachable from the V4+ Today;
// no parallel copies." Each describe names its requirement ID and proves the acceptance wording against the real V4 code.
// 15.03 is W4 (feedback chips), not audited here. Fictional data only.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { batchStudents, type Roster } from '../../src/roster/model';
import { eligibleStudents, completeMarks, type ClassContext, type ClassSession } from '../../src/classes/model';
import { unmarkedProblem, saveRoute, rosterReview } from '../../src/classes/attendanceRules';
import { cancelProblem, cancelNote, affectedFamiliesText, savedAttendanceWarning } from '../../src/classes/cancel';
import { NOT_TOLD, RESTORE_ASK, RESTORE_SEND, noticeHeld, sendNoticeLabel } from '../../src/classes/cancelNotice';
import { NOTE_LIMIT } from '../../src/classes/scheduleNotice';
import { monthlyReport } from '../../src/reports/monthlyReport';
import { canRemindClass, classReminder } from '../../src/classes/classReminder';
import { wrapUp, classesLine } from '../../src/today/wrapUp';
import { personalisedSpaceEnabled } from '../../src/space/flag';

const root = join(__dirname, '..', '..');
const src = (p: string) => readFileSync(join(root, p), 'utf8');
const tz = 'Asia/Kolkata';
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });
}
const allSrc = [...walk(join(root, 'src')), join(root, 'App.tsx')].map(p => ({ p, text: readFileSync(p, 'utf8') }));
// "No parallel copies": the named V4 export is defined in exactly one file.
const definers = (name: string) => allSrc.filter(f => new RegExp(`export (async )?(function|const) ${name}\\b`).test(f.text)).map(f => f.p.slice(root.length + 1));

// Fictional academy: two batches, four children (one paused, one archived, one left).
const roster: Roster = {
  students: [
    { id: 'k1', name: 'Fictional Ria', age_years: 8, archived_at: null },
    { id: 'k2', name: 'Fictional Dev', age_years: 9, archived_at: null },
    { id: 'k3', name: 'Fictional Mina', age_years: 7, archived_at: '2026-11-01T00:00:00Z' },
    { id: 'k4', name: 'Fictional Sam', age_years: 10, archived_at: null },
    { id: 'k5', name: 'Fictional Zoe', age_years: 8, archived_at: null },
  ],
  contacts: [],
  batches: [
    { id: 'b1', name: 'Fictional Clay Club', room: 'Studio 1', monthly_fee_paise: 0, archived_at: null },
    { id: 'b2', name: 'Fictional Sketch Club', room: 'Studio 2', monthly_fee_paise: 0, archived_at: null },
  ],
  enrolments: [
    { id: 'e1', student_id: 'k1', batch_id: 'b1', starts_on: '2026-11-01', ends_on: null },
    { id: 'e2', student_id: 'k2', batch_id: 'b1', starts_on: '2026-11-01', ends_on: null },
    { id: 'e3', student_id: 'k3', batch_id: 'b1', starts_on: '2026-11-01', ends_on: null },
    { id: 'e4', student_id: 'k4', batch_id: 'b2', starts_on: '2026-11-01', ends_on: null },
    { id: 'e5', student_id: 'k5', batch_id: 'b1', starts_on: '2026-11-01', ends_on: '2026-12-01' },
    { id: 'e6', student_id: 'k2', batch_id: 'b2', starts_on: '2026-11-01', ends_on: null },
  ],
  pauses: [{ enrolment_id: 'e6', paused_from: '2026-12-10', paused_until: null }],
};
const session = (over: Partial<ClassSession> = {}): ClassSession => ({ id: 's1', batch_id: 'b1', starts_at: '2026-12-14T10:30:00.000Z', ends_at: '2026-12-14T11:30:00.000Z', room: 'Studio 1', status: 'scheduled', attendance_revision: 0, ...over });
const ctx = (sessions: ClassSession[]): ClassContext => ({ sessions, batches: roster.batches, students: roster.students, enrolments: roster.enrolments, pauses: roster.pauses });

describe('M15 reachability from the V4+ Today (P1 audit rule)', () => {
  it('the Today feed mounts the V4 class card for every coach, not behind the personalisedSpace flag, so flag on and off both reach 15.01-15.07', () => {
    const app = src('src/earlier/EarlierApp.tsx');
    expect(app).toMatch(/\{auth\.academy && <TodayClasses [^>]*onOpen=\{\(\) => navigate\('Schedule'\)\}[^>]*onOpenSession=/);
    expect(app).not.toMatch(/personalisedSpace[^\n]*<TodayClasses/);
    expect(personalisedSpaceEnabled({})).toBe(true); // default on: V4+ Today for every coach; env off is the kill switch
  });
  it('the Schedule screen (opened from Today) hosts attendance, class close, cancel notice and reminders', () => {
    const screen = src('src/classes/ClassesScreen.tsx');
    for (const used of ['<ClassCloseKit', 'noticeHeld(', 'sendNoticeLabel(', 'canRemindClass(', 'classReminder(', 'cancelProblem(', 'affectedFamiliesText(', 'cancelNote(']) expect(screen).toContain(used);
  });
});

describe('15.01 Automatic digital batch registers: a register for each configured batch', () => {
  it('each batch has its own register built from enrolments; no manual list to keep', () => {
    expect(batchStudents(roster, 'b1', '2026-12-14').map(s => s.name)).toEqual(['Fictional Ria', 'Fictional Dev']);
    expect(batchStudents(roster, 'b2', '2026-12-05').map(s => s.name)).toEqual(['Fictional Dev', 'Fictional Sam']);
  });
  it('archived, left and paused children drop out of that day’s register only', () => {
    expect(batchStudents(roster, 'b1', '2026-11-20').map(s => s.id)).toEqual(['k1', 'k2', 'k5']); // Zoe there before leaving; Mina archived
    expect(batchStudents(roster, 'b2', '2026-12-14').map(s => s.id)).toEqual(['k4']); // Dev paused in b2 from 10 Dec, still in b1
  });
  it('the class register (attendance) uses the same rule as the batch register', () => {
    for (const day of ['2026-11-20', '2026-12-14']) for (const b of ['b1', 'b2']) {
      const s = session({ batch_id: b, starts_at: `${day}T10:30:00.000Z` });
      expect(eligibleStudents(ctx([s]), s, tz).map(x => x.id)).toEqual(batchStudents(roster, b, day).map(x => x.id));
    }
  });
  it('no parallel copy of the register rule', () => {
    expect(definers('batchStudents')).toEqual(['src/roster/model.ts']);
    expect(definers('eligibleStudents')).toEqual(['src/classes/model.ts']);
  });
});

describe('15.02 Attendance-ready sessions: attendance is prepared for upcoming classes', () => {
  it('a scheduled class opens straight to a first save; a saved one to a correction; a cancelled one is blocked', () => {
    expect(saveRoute(session())).toBe('first-save');
    expect(saveRoute(session({ attendance_revision: 2 }))).toBe('correction');
    expect(saveRoute(session({ status: 'cancelled' }))).toBe('blocked');
  });
  it('nobody is pre-marked: every unmarked child is named before saving, and an all-marked register is complete', () => {
    const s = session(); const c = ctx([s]);
    expect(unmarkedProblem({}, c, s, tz)).toBe('Not marked: Fictional Ria, Fictional Dev.');
    expect(completeMarks({ k1: 'present' }, c, s, tz)).toBe(false);
    expect(completeMarks({ k1: 'present', k2: 'absent' }, c, s, tz)).toBe(true);
    expect(unmarkedProblem({ k1: 'present', k2: 'late' }, c, s, tz)).toBeNull();
  });
  it('a roster change after opening the class asks for review instead of silently saving', () => {
    expect(rosterReview(['k1', 'k2'], ['k1', 'k2', 'k4'])).toEqual({ added: ['k4'], removed: [], needsReview: true });
  });
  it('Today’s classes arrive in start-time order: every class_sessions read in loadClasses orders by starts_at (P126 follow-up)', () => {
    const service = src('src/classes/service.ts');
    const body = service.slice(service.indexOf('export async function loadClasses'), service.indexOf('\n}\n', service.indexOf('export async function loadClasses')));
    const reads = body.split('\n').filter(line => line.includes("from('class_sessions')"));
    expect(reads.length).toBeGreaterThanOrEqual(3);
    for (const read of reads) expect(read).toContain(".order('starts_at')");
  });
  it('Today lists each active class with a Start class / Open attendance button (TodayClasses source)', () => {
    const card = src('src/classes/TodayClasses.tsx');
    expect(card).toContain("session.attendance_revision>0?'Open attendance':'Start class'");
    expect(card).toContain('accessibilityLabel={`Open attendance for ');
  });
});

describe('15.04 Smart class closure: one journey for attendance, observation and the group update', () => {
  it('the close kit appears only after attendance is saved for that class (ClassesScreen)', () => {
    expect(src('src/classes/ClassesScreen.tsx')).toMatch(/active\.session\.attendance_revision >= 1 && <ClassCloseKit /);
  });
  it('the kit never writes attendance and keeps updates in the app (ClassCloseKit source)', () => {
    const kit = src('src/classshare/ClassCloseKit.tsx');
    expect(kit).not.toMatch(/saveAttendance|Mark all present/);
    expect(kit).toContain('Class updates stay inside the app. They are not sent to WhatsApp.');
    expect(kit).toContain("status: 'recorded'"); // tap notes are private observations, not published
  });
});

describe('15.05 Cancellation communication toolkit: editable messages and replacement options', () => {
  it('the coach writes the reason (3-300 characters); it becomes the family notice, shortened only in the notice', () => {
    expect(cancelProblem('  ')).toMatch(/at least 3 characters/);
    expect(cancelProblem('Heavy rain')).toBeNull();
    expect(cancelNote('  Heavy rain ')).toBe('Reason: Heavy rain');
    const long = cancelNote('x'.repeat(400)); expect(long.length).toBe(NOTE_LIMIT); expect(long.endsWith('…')).toBe(true);
  });
  it('nothing is sent at cancel time; the coach sends once when ready', () => {
    expect(affectedFamiliesText(3)).toContain('Nothing is sent until you choose to notify.');
    expect(affectedFamiliesText(0)).toContain('no family will be told');
    const c = session({ status: 'cancelled', notice_state: 'not_sent' } as Partial<ClassSession>);
    expect(noticeHeld(c, new Set(), new Set())).toBe(true);
    expect(NOT_TOLD).toBe('Families have not been told about this change.');
    expect(sendNoticeLabel(2)).toBe('Send notice to 2 families');
  });
  it('replacement options: restore the class and tell families it is on again; saved attendance is kept', () => {
    expect(RESTORE_ASK).toMatch(/have not been told it is on again/);
    expect(RESTORE_SEND).toBe('Tell families the class is on again');
    expect(savedAttendanceWarning).toMatch(/marks stay in your records/);
  });
});

describe('15.06 Monthly reporting workspace: reports organise themselves as real data arrives', () => {
  const marks = [
    { status: 'present', starts_at: '2026-12-02T10:30:00Z' }, { status: 'late', starts_at: '2026-12-09T10:30:00Z' },
    { status: 'absent', starts_at: '2026-12-16T10:30:00Z' }, { status: 'present', starts_at: '2026-11-25T10:30:00Z' },
  ];
  it('reachable: Students → an active child’s profile shows the monthly report card, which builds on monthlyReport (P126 follow-up)', () => {
    expect(src('src/roster/RosterScreen.tsx')).toMatch(/\{!profile\.archived_at && <MonthlyReportCard [^>]*student=\{profile\.id\}/);
    expect(src('src/reports/MonthlyReportCard.tsx')).toMatch(/\bmonthlyReport\(/);
    expect(src('src/earlier/EarlierApp.tsx')).toMatch(/navigate\('Students'\)/);
  });
  it('an empty month says nothing was recorded; it never invents progress', () => {
    const r = monthlyReport('Fictional Art Studio', 'Fictional Ria', '2027-01', tz, marks, []);
    expect(r.empty).toBe(true); expect(r.text).toContain('Nothing was recorded this month.');
  });
  it('counts only that month’s recorded classes and adds recorded notes as they arrive', () => {
    const before = monthlyReport('Fictional Art Studio', 'Fictional Ria', '2026-12', tz, marks.slice(0, 1), []);
    expect(before.thin).toBe(true);
    const after = monthlyReport('Fictional Art Studio', 'Fictional Ria', '2026-12', tz, marks, [{ recorded_at: '2026-12-09T12:00:00Z', note: 'Shaped a pinch pot on her own.' }]);
    expect(after).toMatchObject({ held: 3, attended: 2, late: 1, absent: 1, empty: false, thin: false });
    expect(after.text).toContain('Classes: attended 2 of 3 (1 late), missed 1.');
    expect(after.text).toContain('Shaped a pinch pot on her own.');
  });
  it('privacy: a note naming another child is left out of this child’s report', () => {
    const r = monthlyReport('Fictional Art Studio', 'Fictional Ria', '2026-12', tz, marks, [{ recorded_at: '2026-12-09T12:00:00Z', note: 'Helped Dev with glazing.' }], undefined, ['Fictional Dev']);
    expect(r.namedNotes).toBe(1); expect(r.text).not.toContain('Dev');
  });
});

describe('15.07 Contextual coach reminders: optional, from upcoming classes and unfinished tasks, no child details', () => {
  const now = new Date('2026-12-14T04:00:00Z');
  it('a reminder is offered only for an upcoming scheduled class and sent only when the coach taps it', () => {
    expect(canRemindClass(session(), now)).toBe(true);
    expect(canRemindClass(session({ status: 'cancelled' }), now)).toBe(false);
    expect(canRemindClass(session({ starts_at: '2026-12-14T03:00:00.000Z' }), now)).toBe(false);
    expect(src('src/classes/ClassesScreen.tsx')).toMatch(/canRemindClass\(session, new Date\(\)\) && <Button title=\{`Remind families about/);
  });
  it('the reminder text carries the class, day, time and place only; never a child’s name', () => {
    const text = classReminder('Fictional Clay Club', session(), tz, now);
    expect(text).toBe('Reminder: Fictional Clay Club class today at 16:00 (Studio 1). See you there!');
    for (const child of roster.students) expect(text).not.toContain(child.name);
  });
  it('unfinished tasks: Today’s wrap-up counts today’s started classes still without attendance', () => {
    const sessions = [session({ starts_at: '2026-12-14T03:00:00.000Z' }), session({ id: 's2', starts_at: '2026-12-14T03:30:00.000Z', attendance_revision: 1 }), session({ id: 's3' })];
    expect(wrapUp(sessions, 2, tz, now)).toEqual({ classesNeedingAttendance: 1, feedbackDrafts: 2 });
    expect(classesLine(1)).toBe('1 class needs attendance');
  });
  it('no parallel copy of the reminder or report builders', () => {
    expect(definers('classReminder')).toEqual(['src/classes/classReminder.ts']);
    expect(definers('monthlyReport')).toEqual(['src/reports/monthlyReport.ts']);
    expect(definers('cancelProblem')).toEqual(['src/classes/cancel.ts']);
  });
});
