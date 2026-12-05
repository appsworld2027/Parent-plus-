import { localParts } from '../classes/model';
import type { Enrolment, Student } from '../roster/model';
import { loadAttendanceData, pagedRows, type ReadClient } from '../reports/data';
import { checkinCandidates, type Checkin } from './streakRules';

export type CheckinRow = Checkin & { batch: string };
const WINDOW_DAYS = 45;
export async function loadCheckins(c: ReadClient, academy: string, timezone: string, now = new Date()): Promise<CheckinRow[]> {
  const { sessions, marks } = await loadAttendanceData(c, academy, new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString());
  if (!sessions.length) return [];
  const [students, enrolments, batches] = await Promise.all([pagedRows<Student>(c, 'students', 'id,name,age_years,archived_at', academy), pagedRows<Enrolment>(c, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy), pagedRows<{ id: string; name: string }>(c, 'batches', 'id,name', academy)]);
  const found = checkinCandidates(sessions, marks, students, enrolments, localParts(now.toISOString(), timezone).date, now);
  if (!found.length) return [];
  const names = new Map(batches.map(b => [b.id, b.name]));
  return found.map(f => ({ ...f, batch: names.get(f.batchId) ?? 'Batch'}));
}
