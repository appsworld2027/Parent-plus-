import { localParts } from '../classes/model';
import type { Enrolment, Student } from '../roster/model';
import { whatsappNumber } from '../outbound/familyWhatsapp';
import { loadAttendanceData, pagedRows, type ReadClient } from '../reports/data';
import { checkinCandidates, type Checkin } from './streakRules';

export type CheckinRow = Checkin & { batch: string; phone: string | null };
const WINDOW_DAYS = 45;
export async function loadCheckins(c: ReadClient, academy: string, timezone: string, now = new Date()): Promise<CheckinRow[]> {
  const { sessions, marks } = await loadAttendanceData(c, academy, new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString());
  if (!sessions.length) return [];
  const [students, enrolments, batches] = await Promise.all([pagedRows<Student>(c, 'students', 'id,name,age_years,archived_at', academy), pagedRows<Enrolment>(c, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy), pagedRows<{ id: string; name: string }>(c, 'batches', 'id,name', academy)]);
  const found = checkinCandidates(sessions, marks, students, enrolments, localParts(now.toISOString(), timezone).date, now);
  if (!found.length) return [];
  const names = new Map(batches.map(b => [b.id, b.name])), phones = new Map<string, string>();
  try { // a missing or unreadable phone only removes the WhatsApp button
    const ids = found.map(f => f.studentId);
    for (let i = 0; i < ids.length; i += 100) for (const r of await pagedRows<{ student_id: string; phone: string | null }>(c, 'student_contacts', 'id,student_id,phone', academy, b => b.in('student_id', ids.slice(i, i + 100)))) if (r.phone && whatsappNumber(r.phone) && !phones.has(r.student_id)) phones.set(r.student_id, r.phone);
  } catch { /* no phone */ }
  return found.map(f => ({ ...f, batch: names.get(f.batchId) ?? 'Batch', phone: phones.get(f.studentId) ?? null }));
}
