// Attendance in the outbox. The server's own functions decide everything (save_class_attendance_checked, correct_class_attendance): a class that changed, or marks somebody else saved, are never written over.
import { changedMarks } from '../../classes/history';
import type { ClassSession, Marks } from '../../classes/model';
import { refusalOf, type Item, type NewItem } from './outbox';

export type AttendanceData = { session: ClassSession; /** Every child of the class; for a correction, the ones the coach touched are enough. */ want: Marks; /** Why saved marks change, in the coach's words. */ reason?: string;
  /** The reason written down when the coach only changed their own marks before hearing that the first ones had arrived: the database changes no saved mark without one. */ note: string };
export type AttendanceIO = { first: (session: ClassSession, marks: Marks) => Promise<unknown>; correct: (session: ClassSession, changes: { student_id: string; status: string }[], reason: string) => Promise<unknown>; read: (academy: string, id: string) => Promise<{ session: ClassSession; marks: Marks }>; /** The server has these marks now. */ saved?: (academy: string, session: string, marks: Marks) => void };

export function attendanceItem(a: { owner: string; academy: string; session: ClassSession; want: Marks; reason?: string; note: string }): NewItem<AttendanceData> {
  const { id, batch_id, starts_at, ends_at, status, attendance_revision } = a.session;
  // Ids and marks only. The place can hold a name ("Neha's home"), so it stays off the phone.
  return { kind: 'attendance', key: id, owner: a.owner, academy: a.academy, data: { session: { id, batch_id, starts_at, ends_at, room: '', status, attendance_revision }, want: a.want, note: a.note, ...(a.reason === undefined ? {} : { reason: a.reason }) } };
}
const holds = (saved: Marks, want: Marks) => Object.entries(want).every(([id, m]) => saved[id] === m);
export const createAttendanceSender = (io: AttendanceIO) => async (item: Item<AttendanceData>) => { await send(io, item); io.saved?.(item.academy, item.data.session.id, item.data.want); };
const send = async (io: AttendanceIO, { academy, data, before }: Item<AttendanceData>) => {
  const { session, want, reason, note } = data, fresh = reason === undefined && session.attendance_revision === 0; let no: unknown = null;
  // Nothing was saved when the coach marked the class: written straight away. A refusal may only mean that an earlier try arrived and its answer was lost.
  if (fresh) try { await io.first(session, want); return; } catch (error) { if (!refusalOf(error)) throw error; no = error; }
  // Otherwise what is saved now decides.
  let now; try { now = await io.read(academy, session.id); } catch (unread) { throw no && refusalOf(unread) ? no : unread; }
  if (holds(now.marks, want)) return;
  const same = now.session.attendance_revision === session.attendance_revision;
  if (no && same) throw no; // refused for another reason: the class moved, or its children changed
  if (!same && !before.some(b => holds(now.marks, b.want))) throw no ?? Object.assign(new Error('Attendance changed meanwhile'), { code: '40001' });
  // Only real changes: the database refuses a "correction" that changes nothing. A child without a saved mark needs the whole register, after the changes.
  const at = (attendance_revision: number) => ({ ...session, attendance_revision }), changes = changedMarks(now.marks, want); let revision = now.session.attendance_revision;
  if (changes.length) revision = Number(await io.correct(at(revision), changes, reason ?? note));
  if (Object.keys(want).some(id => !now.marks[id])) await io.first(at(revision), want);
};
