// G6 reports (RP-01..04): pure rules. Counts equal the rows listed; excused is never counted as absent; CSV cells never start a formula.
export type ReportKey = 'Attendance' | 'Enrolment' | 'Collection';
export type Row = (string | number)[];
export type ReportResult = { rows: Row[]; tally: Record<string, number> };
export const EXPORT_CAP = 5000;
export const REPORTS: { key: ReportKey; definition: string }[] = [
  { key: 'Attendance', definition: 'One row per saved mark per child per class in the last 90 days. Excused is listed as excused, never as absent.' },
  { key: 'Enrolment', definition: 'One row per child per batch for current enrolments. Archived children and ended enrolments are left out.' },
  { key: 'Collection', definition: 'Invoiced, paid and balance in rupees for each invoice. A balance is never shown below zero.' },
];
const day = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
type S = { id: string; batch_id: string; starts_at: string }; type M = { session_id: string; student_id: string; status: string };
export function attendanceReport(sessions: S[], marks: M[], students: { id: string; name: string }[], batches: { id: string; name: string }[], tz: string): ReportResult {
  const ss = new Map(sessions.map(s => [s.id, s])), st = new Map(students.map(s => [s.id, s.name])), bn = new Map(batches.map(b => [b.id, b.name]));
  const rows: Row[] = [['Date', 'Batch', 'Child', 'Mark']], tally: Record<string, number> = {};
  const kept = marks.filter(m => ss.has(m.session_id) && st.has(m.student_id)).sort((a, b) => Date.parse(ss.get(a.session_id)!.starts_at) - Date.parse(ss.get(b.session_id)!.starts_at) || st.get(a.student_id)!.localeCompare(st.get(b.student_id)!));
  for (const m of kept) { const s = ss.get(m.session_id)!; rows.push([day(s.starts_at, tz), bn.get(s.batch_id) ?? 'Batch', st.get(m.student_id)!, m.status]); tally[m.status] = (tally[m.status] ?? 0) + 1; }
  return { rows, tally };
}
export function enrolmentReport(enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[], students: { id: string; name: string; archived_at: string | null }[], batches: { id: string; name: string }[], today: string): ReportResult {
  const st = new Map(students.filter(s => !s.archived_at).map(s => [s.id, s.name])), bn = new Map(batches.map(b => [b.id, b.name])), seen = new Set<string>(), rows: Row[] = [['Child', 'Batch', 'Since']];
  for (const e of [...enrolments].sort((a, b) => a.starts_on.localeCompare(b.starts_on))) {
    if (e.starts_on > today || (e.ends_on && e.ends_on < today) || !st.has(e.student_id)) continue; const k = `${e.student_id}|${e.batch_id}`; if (seen.has(k)) continue; seen.add(k);
    rows.push([st.get(e.student_id)!, bn.get(e.batch_id) ?? 'Batch', e.starts_on]);
  }
  return { rows, tally: rows.length > 1 ? { Enrolments: rows.length - 1 } : {} };
}
const rupees = (p: number) => (Math.max(0, p) / 100).toFixed(2);
export function collectionReport(invoices: { id: string; enrolment_id: string; billing_month: string; amount_paise: number }[], payments: { invoice_id: string; amount_paise: number }[], names: Record<string, string>): ReportResult {
  const paid = new Map<string, number>(); for (const p of payments) paid.set(p.invoice_id, (paid.get(p.invoice_id) ?? 0) + Number(p.amount_paise));
  const rows: Row[] = [['Child', 'Month', 'Invoiced ₹', 'Paid ₹', 'Balance ₹']]; let inv = 0, pd = 0;
  for (const i of invoices) { const a = Number(i.amount_paise), p = paid.get(i.id) ?? 0; inv += a; pd += p; rows.push([names[i.enrolment_id] ?? 'Unknown', i.billing_month.slice(0, 7), rupees(a), rupees(p), rupees(a - p)]); }
  return { rows, tally: rows.length > 1 ? { 'Invoiced ₹': inv / 100, 'Paid ₹': pd / 100 } : {} };
}
// A cell that a spreadsheet could read as a formula gets a leading apostrophe. Numbers are written as they are.
export const neutralise = (v: string | number) => typeof v === 'number' ? String(v) : /^\s*[=+\-@]|^[\t\r]/.test(v) ? `'${v}` : v;
const cell = (v: string | number) => { const t = neutralise(v); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function toCsv(rows: Row[]): string {
  const cut = rows.length > EXPORT_CAP + 1, out = (cut ? rows.slice(0, EXPORT_CAP + 1) : rows).map(r => r.map(cell).join(',') + '\r\n');
  if (cut) out.push(`Export limited to ${EXPORT_CAP} rows.\r\n`); return out.join('');
}
