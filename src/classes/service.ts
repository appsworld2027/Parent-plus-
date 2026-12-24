import { supabase } from '../auth/client';
import { diagnostics } from '../diagnostics';
import { loadPauses } from '../roster/service';
import { loadStaffBatches } from '../staff/staffBatches';
import type { ClassContext, ClassDraft, ClassSession, Marks } from './model';
import { classValues, dayRange, fingerprint } from './model';
import type { HistoryRow } from './history';

const SESSION_COLUMNS = 'id,batch_id,starts_at,ends_at,room,status,attendance_revision';
export function classFailure(error: unknown, fallback: string) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const status = error && typeof error === 'object' && 'status' in error ? Number(error.status) : 0; // P247: a refusal is a permission, not a lost connection
  const detail = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  const text = ['40001', 'P0409', '22023'].includes(code) && /not enrolled for this (session|class)|Roster changed/i.test(detail) ? 'The class roster changed (a child was paused, resumed, added or removed). Reload the class and try again.' : ['42703', '42883', 'PGRST202', 'PGRST204'].includes(code) ? 'The classes database update is needed. Your coding partner has the setup script.'
    : code === '42501' || status === 403 ? 'Your role is not allowed to change this class. Ask the academy owner to make the change. Your entries are still on this screen.'
    : code === '40001' || code === 'P0409' ? 'The saved class, roster or attendance changed. Reopen the class and review before saving.'
    : code === '23505' ? 'A class already exists for this batch and start time. Refresh the list before retrying.' : fallback;
  let reference = 'unavailable';
  try { reference = diagnostics.record('CLASS_FAILURE').reference; } catch { /* Keep the recovery path usable. */ }
  return `${text} Reference: ${reference}`;
}
export async function loadClasses(academy: string, date: string, timezone: string): Promise<ClassContext> {
  if (!supabase) throw new Error('Client unavailable');
  const range = dayRange(date, timezone);
  // The instructor and cancel-reason columns arrive with the P5 database update; an older database is read without them.
  const sessions = () => supabase!.from('class_sessions').select(`${SESSION_COLUMNS},instructor,cancel_reason`).eq('academy_id', academy).gte('starts_at', range.start).lt('starts_at', range.end).order('starts_at');
  const batches = () => supabase!.from('batches').select('id,name,room,monthly_fee_paise,archived_at,instructor').eq('academy_id', academy).order('name');
  const older = <T,>(newer: () => PromiseLike<T & { error: unknown }>, fallback: () => PromiseLike<T>) => Promise.resolve(newer()).then(result => result.error && ['42703', 'PGRST204'].includes(String((result.error as { code?: unknown }).code)) ? fallback() : result);
  // S-33/S-34: notice_state arrives with candidate 202612051820; an older database is read without it (held notices then live on this screen only).
  const withNotice = () => supabase!.from('class_sessions').select(`${SESSION_COLUMNS},instructor,cancel_reason,notice_state`).eq('academy_id', academy).gte('starts_at', range.start).lt('starts_at', range.end).order('starts_at');
  const withTold = () => supabase!.from('class_sessions').select(`${SESSION_COLUMNS},instructor,cancel_reason,notice_state,cancel_told`).eq('academy_id', academy).gte('starts_at', range.start).lt('starts_at', range.end).order('starts_at'); // cancel_told: 202612251600
  // P120: a Coach reads batch names through staff_batch_list (no fee); owner and admin keep the table read.
  const coachBatches = await loadStaffBatches(academy);
  const batchRead = coachBatches ? Promise.resolve({ data: coachBatches, error: null }) : older(batches, () => supabase!.from('batches').select('id,name,room,monthly_fee_paise,archived_at').eq('academy_id', academy).order('name'));
  const results = await Promise.all([
    older(withTold, () => older(withNotice, () => older(sessions, () => supabase!.from('class_sessions').select(SESSION_COLUMNS).eq('academy_id', academy).gte('starts_at', range.start).lt('starts_at', range.end).order('starts_at')))),
    batchRead,
    supabase.from('students').select('id,name,age_years,archived_at').eq('academy_id', academy).order('name'),
    supabase.from('enrolments').select('id,student_id,batch_id,starts_on,ends_on').eq('academy_id', academy),
  ]);
  for (const result of results) if (result.error) throw result.error;
  return { sessions: results[0].data ?? [], batches: results[1].data ?? [], students: results[2].data ?? [], enrolments: results[3].data ?? [], pauses: await loadPauses(academy) } as ClassContext;
}
// S-33/S-34: the coach told families about a cancelled class; flips the stored notice state once (a second call changes nothing).
// An older database without the function keeps working: the notice itself was already sent.
export async function markNoticeSent(session: string): Promise<void> {
  if (!supabase) return;
  try { await supabase.rpc('mark_class_notice_sent', { target_session: session }); } catch { /* the notice was sent; the stored flag is best effort */ }
}
export async function saveClass(academy: string, draft: ClassDraft, timezone: string) {
  if (!supabase) throw new Error('Client unavailable');
  const { starts, ends } = classValues(draft, timezone);
  const result = await supabase.rpc('save_class_session', { target_academy: academy, target_session: draft.id, target_batch: draft.batch,
    begins_at: starts, finishes_at: ends, class_room: draft.room.trim(), class_status: draft.status });
  if (result.error) throw result.error;
}
export async function loadAttendance(academy: string, id: string): Promise<{ session: ClassSession; marks: Marks }> {
  if (!supabase) throw new Error('Client unavailable');
  const [session, attendance] = await Promise.all([
    supabase.from('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academy).eq('id', id).single(),
    supabase.from('attendance').select('student_id,status').eq('academy_id', academy).eq('session_id', id),
  ]);
  if (session.error) throw session.error; if (attendance.error) throw attendance.error;
  return { session: session.data as ClassSession, marks: Object.fromEntries((attendance.data ?? []).map(row => [row.student_id, row.status])) };
}
export async function saveAttendance(session: ClassSession, marks: Marks): Promise<number> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('save_class_attendance_checked', { target_session: session.id, expected_revision: session.attendance_revision, expected_context: fingerprint(session),
    marks: Object.entries(marks).map(([student_id, status]) => ({ student_id, status })) });
  if (result.error) throw result.error;
  return result.data as number;
}
// Recent past classes of one batch that have saved attendance, newest first, with their marks (smart defaults, M2-09). Best effort.
export async function loadBatchHistory(academy: string, batch: string, before: string): Promise<{ sessions: string[]; marks: { session_id: string; student_id: string; status: string }[] }> {
  if (!supabase) throw new Error('Client unavailable');
  const sess = await supabase.from('class_sessions').select('id,status,attendance_revision').eq('academy_id', academy).eq('batch_id', batch).lt('starts_at', before).neq('status', 'cancelled').gt('attendance_revision', 0).order('starts_at', { ascending: false }).limit(5);
  if (sess.error) throw sess.error;
  const ids = (sess.data ?? []).map(x => x.id as string);
  if (!ids.length) return { sessions: [], marks: [] };
  // One request per class (each at most 500 children) so the 1000-row limit can never drop marks.
  const all: { session_id: string; student_id: string; status: string }[] = [];
  for (const id of ids) {
    const marks = await supabase.from('attendance').select('session_id,student_id,status').eq('academy_id', academy).eq('session_id', id).range(0, 999);
    if (marks.error) throw marks.error;
    all.push(...((marks.data ?? []) as { session_id: string; student_id: string; status: string }[]));
  }
  return { sessions: ids, marks: all };
}

// Parent signals for one class (M2-10). Coach-only read; newest first. A failure is thrown so the screen can hide the suggestion rather than imply none were sent.
export async function loadSessionSignals(academy: string, session: string): Promise<{ student_id: string; kind: string; changed_at: string }[]> {
  if (!supabase) throw new Error('Client unavailable');
  const r = await supabase.from('parent_signals').select('student_id,kind,changed_at').eq('academy_id', academy).eq('session_id', session).order('changed_at', { ascending: false }).limit(500);
  if (r.error) throw r.error;
  return (r.data ?? []) as { student_id: string; kind: string; changed_at: string }[];
}

// Correct saved marks with a reason (P5-2). The database refuses a stale revision, a missing reason and a no-change correction.
export async function correctAttendance(session: ClassSession, changes: { student_id: string; status: string }[], reason: string): Promise<number> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('correct_class_attendance', { target_session: session.id, expected_revision: session.attendance_revision, changes, change_reason: reason.trim() });
  if (result.error) throw result.error;
  return result.data as number;
}
// Coach-only read of every saved version of this class's marks. A failure is thrown so the screen never shows "no history" by mistake.
export async function loadAttendanceHistory(academy: string, session: string): Promise<HistoryRow[]> {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.from('attendance_history').select('student_id,version,previous_status,new_status,reason,changed_at').eq('academy_id', academy).eq('session_id', session).order('changed_at', { ascending: false }).range(0, 999);
  if (result.error) throw result.error;
  return (result.data ?? []) as HistoryRow[];
}

// P5-5: set or clear a class's own instructor (blank = use the batch's).
export async function setClassInstructor(session: string, name: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('set_class_instructor', { target_session: session, instructor_name: name.trim() });
  if (result.error) throw result.error;
}
// P5-6: cancel with a reason (3-300 characters, enforced by the database too).
export async function cancelClass(session: string, reason: string) {
  if (!supabase) throw new Error('Client unavailable');
  const result = await supabase.rpc('cancel_class', { target_session: session, reason: reason.trim() });
  if (result.error) throw result.error;
}

// Read-only window around today for the Schedule screen's Weekly rhythm and Missing attendance lists (30 days either way, up to 500 rows). A failure is thrown so the lists never show a made-up "all clear".
export async function loadScheduleOverview(academy: string, nowIso: string): Promise<ClassSession[]> {
  if (!supabase) throw new Error('Client unavailable');
  const now = Date.parse(nowIso), day = 86_400_000;
  const result = await supabase.from('class_sessions').select(SESSION_COLUMNS).eq('academy_id', academy)
    .gte('starts_at', new Date(now - 30 * day).toISOString()).lt('starts_at', new Date(now + 30 * day).toISOString()).order('starts_at').range(0, 499);
  if (result.error) throw result.error;
  return (result.data ?? []) as ClassSession[];
}
