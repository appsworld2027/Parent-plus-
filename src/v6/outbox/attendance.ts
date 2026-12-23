// Attendance in the outbox. The server's own functions decide everything (save_class_attendance_checked, correct_class_attendance): a class that changed, or marks somebody else saved, are never written over.
import { changedMarks } from '../../classes/history';
import type { ClassSession, Marks } from '../../classes/model';
import { refusalOf, type Item, type NewItem } from './outbox';

export type AttendanceData = { session: ClassSession; /** Every child for a first save; only the changed ones for a correction. */ want: Marks; /** A correction says why. */ reason?: string };
export type AttendanceIO = { first: (session: ClassSession, marks: Marks) => Promise<unknown>; correct: (session: ClassSession, changes: { student_id: string; status: string }[], reason: string) => Promise<unknown>; read: (academy: string, id: string) => Promise<{ session: ClassSession; marks: Marks }> };

export function attendanceItem(a: { owner: string; academy: string; session: ClassSession; want: Marks; reason?: string }): NewItem<AttendanceData> {
  const { id, batch_id, starts_at, ends_at, status, attendance_revision } = a.session;
  // Ids and marks only. The place can hold a name ("Neha's home"), so it stays off the phone.
  return { kind: 'attendance', key: id, owner: a.owner, academy: a.academy, data: { session: { id, batch_id, starts_at, ends_at, room: '', status, attendance_revision }, want: a.want, ...(a.reason === undefined ? {} : { reason: a.reason }) } };
}
const holds = (saved: Marks, want: Marks) => Object.entries(want).every(([id, m]) => saved[id] === m);
export const createAttendanceSender = (io: AttendanceIO) => async ({ academy, data, before }: Item<AttendanceData>) => {
  const write = (session: ClassSession, want: Marks, saved?: Marks) => data.reason === undefined ? io.first(session, want) : io.correct(session, saved ? changedMarks(saved, want) : Object.entries(want).map(([student_id, status]) => ({ student_id, status })), data.reason);
  try { await write(data.session, data.want); }
  catch (error) {
    if (!refusalOf(error)) throw error;
    // Refused. Perhaps because an earlier try did arrive and only its answer was lost: look before telling the coach so.
    let now; try { now = await io.read(academy, data.session.id); } catch (unread) { throw refusalOf(unread) ? error : unread; }
    if (holds(now.marks, data.want)) return;
    if (!before.some(b => holds(now.marks, b.want))) throw error;
    await write({ ...data.session, attendance_revision: now.session.attendance_revision }, data.want, now.marks);
  }
};
