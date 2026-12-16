import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import { batchNames } from '../staff/staffBatches';
import type { Invoice } from '../fees/model';
import { allMonthInvoices } from '../fees/service';
import type { ClassSession } from '../classes/model';
import type { Batch } from '../roster/model';
import { attendanceBounds, nextClass, type AttendanceWindow, type NextClass } from './todayTiles';

// Reads only: this month's invoices (existing fee view) and the next scheduled class (existing tables). Each part fails alone.
export type TodayHeaderData = { invoices: Invoice[] | null; next: NextClass | null; nextFailed: boolean; attendance?: AttendanceWindow | null };

export const ATT_SESSION_CAP = 1000;
// Last 30 days of classes and their marks (existing tables). Throws on any failure or when the class list may be cut off, so the tile says Not available.
export async function loadAttendanceWindow(academyId: string, now: Date = new Date(), client: any = supabase, timezone = 'Asia/Kolkata'): Promise<AttendanceWindow> {
  if (!client) throw new Error('Client unavailable');
  const bounds = attendanceBounds(now, timezone);
  const s = await client.from('class_sessions').select('id,starts_at,status').eq('academy_id', academyId).gte('starts_at', bounds.from).lte('starts_at', bounds.to).order('starts_at', { ascending: false }).limit(ATT_SESSION_CAP);
  if (s.error) throw s.error;
  const sessions = (s.data ?? []) as AttendanceWindow['sessions'];
  if (sessions.length >= ATT_SESSION_CAP) throw new Error('Too many classes to total');
  const marks: AttendanceWindow['marks'] = [];
  for (let i = 0; i < sessions.length; i += 100) {
    const ids = sessions.slice(i, i + 100).map(x => x.id);
    for (let offset = 0; ; offset += 1000) {
      assertWithinPages(offset, 1000, 'attendance');
      const m = await client.from('attendance').select('session_id,status').eq('academy_id', academyId).in('session_id', ids).order('session_id').order('student_id').range(offset, offset + 999);
      if (m.error) throw m.error;
      marks.push(...((m.data ?? []) as AttendanceWindow['marks']));
      if ((m.data?.length ?? 0) < 1000) break;
    }
  }
  return { sessions, marks, ...bounds };
}

export async function loadTodayHeader(academyId: string, timezone: string, month: string, now: Date = new Date()): Promise<TodayHeaderData> {
  if (!supabase) throw new Error('Client unavailable');
  const classes = async () => {
    const [s, b] = await Promise.all([
      supabase!.from('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academyId).eq('status', 'scheduled').gte('starts_at', now.toISOString()).order('starts_at').limit(1),
      // P121: a Coach reads names through staff_batch_list (a refusal marks the tile failed); owner and admin keep the table read.
      batchNames(academyId, () => supabase!.from('batches').select('id,name').eq('academy_id', academyId)),
    ]);
    if (s.error) throw s.error;
    if (b.error) throw b.error;
    return nextClass((s.data ?? []) as ClassSession[], (b.data ?? []) as Batch[], now, timezone);
  };
  const [fees, next, att] = await Promise.allSettled([allMonthInvoices(academyId, month), classes(), loadAttendanceWindow(academyId, now, supabase, timezone)]);
  return { invoices: fees.status === 'fulfilled' ? fees.value : null, next: next.status === 'fulfilled' ? next.value : null, nextFailed: next.status === 'rejected', attendance: att.status === 'fulfilled' ? att.value : null };
}
