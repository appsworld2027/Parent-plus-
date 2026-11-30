import { localParts } from '../classes/model';
import { attendanceReport, collectionReport, enrolmentReport, type ReportKey, type ReportResult } from './reportRules';
import { loadAttendanceData, pagedRows, type ReadClient } from './data';
const WINDOW_DAYS = 90;
export async function loadReport(c: ReadClient, key: ReportKey, academy: string, tz: string, today: string, now = new Date()): Promise<ReportResult> {
  const names = () => pagedRows<{ id: string; name: string; archived_at: string | null }>(c, 'students', 'id,name,archived_at', academy), batches = () => pagedRows<{ id: string; name: string }>(c, 'batches', 'id,name', academy);
  const enrolments = () => pagedRows<{ id: string; student_id: string; batch_id: string; starts_on: string; ends_on: string | null }>(c, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy);
  if (key === 'Attendance') { const [d, s, b] = await Promise.all([loadAttendanceData(c, academy, new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString()), names(), batches()]); return attendanceReport(d.sessions, d.marks, s, b, tz); }
  if (key === 'Enrolment') { const [e, s, b] = await Promise.all([enrolments(), names(), batches()]); return enrolmentReport(e, s, b, today || localParts(now.toISOString(), tz).date); }
  const [inv, pay, e, s] = await Promise.all([pagedRows<{ id: string; enrolment_id: string; billing_month: string; amount_paise: number }>(c, 'fee_invoices', 'id,enrolment_id,billing_month,amount_paise', academy), pagedRows<{ invoice_id: string; amount_paise: number }>(c, 'fee_payments', 'id,invoice_id,amount_paise', academy), enrolments(), names()]);
  const sn = new Map(s.map(x => [x.id, x.name])); return collectionReport(inv, pay, Object.fromEntries(e.map(x => [x.id, sn.get(x.student_id) ?? 'Unknown'])));
}
