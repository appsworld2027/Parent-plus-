import { loadAttendanceData, pagedRows, type ReadClient } from './data';
import { attendanceReport, collectionReport, enrolmentReport, type Report, type ReportKey } from './reportRules';

const ATTENDANCE_DAYS = 90;
export async function loadReport(c: ReadClient, key: ReportKey, academy: string, tz: string, today: string, now = new Date()): Promise<Report> {
  if (key === 'Attendance') {
    const { sessions, marks } = await loadAttendanceData(c, academy, new Date(now.getTime() - ATTENDANCE_DAYS * 86_400_000).toISOString());
    const [students, batches] = await Promise.all([pagedRows<{ id: string; name: string }>(c, 'students', 'id,name', academy), pagedRows<{ id: string; name: string }>(c, 'batches', 'id,name', academy)]);
    return attendanceReport(sessions, marks, students, batches, tz);
  }
  const [students, batches] = await Promise.all([pagedRows<{ id: string; name: string; archived_at: string | null }>(c, 'students', 'id,name,archived_at', academy), pagedRows<{ id: string; name: string }>(c, 'batches', 'id,name', academy)]);
  const enrolments = await pagedRows<{ id: string; student_id: string; batch_id: string; starts_on: string; ends_on: string | null }>(c, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy);
  if (key === 'Enrolment') return enrolmentReport(enrolments, students, batches, today);
  const [invoices, payments] = await Promise.all([pagedRows<{ id: string; enrolment_id: string; billing_month: string; amount_paise: number }>(c, 'fee_invoices', 'id,enrolment_id,billing_month,amount_paise', academy), pagedRows<{ invoice_id: string; amount_paise: number }>(c, 'fee_payments', 'id,invoice_id,amount_paise', academy)]);
  const names = new Map(students.map(s => [s.id, s.name])); const byEnrol: Record<string, string> = {}; for (const e of enrolments) byEnrol[e.id] = names.get(e.student_id) ?? 'Child';
  return collectionReport(invoices, payments, byEnrol);
}
