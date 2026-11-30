// G6 reports and CSV export (RP-01..04). Built from rows the coach can already read; nothing is sent anywhere.
export const EXPORT_CAP = 5000;
export const PREVIEW_ROWS = 40;
export type ReportKey = 'Attendance' | 'Enrolment' | 'Collection';
export const REPORTS: { key: ReportKey; definition: string }[] = [
  { key: 'Attendance', definition: 'One row per saved mark in the last 90 days, each child counted once per class. Excused is shown as excused, never as absent. Cancelled classes are left out.' },
  { key: 'Enrolment', definition: 'Current enrolments, one row per child per batch. Archived children and ended enrolments are left out.' },
  { key: 'Collection', definition: 'Each invoice with the payments recorded against it. The balance is never below zero.' },
];
export type Report = { rows: (string | number)[][]; tally: Record<string, number> };
const day = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
export function attendanceReport(sessions: { id: string; batch_id: string; starts_at: string; status?: string }[], marks: { session_id: string; student_id: string; status: string }[], students: { id: string; name: string }[], batches: { id: string; name: string }[], tz: string): Report {
  const ses = new Map(sessions.map(s => [s.id, s])), stu = new Map(students.map(s => [s.id, s.name])), bat = new Map(batches.map(b => [b.id, b.name]));
  const data: (string | number)[][] = []; const tally: Record<string, number> = {};
  for (const m of marks) {
    const s = ses.get(m.session_id), name = stu.get(m.student_id); if (!s || !name || s.status === 'cancelled') continue;
    data.push([day(s.starts_at, tz), bat.get(s.batch_id) ?? 'Batch', name, m.status]); tally[m.status] = (tally[m.status] ?? 0) + 1;
  }
  data.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[2]).localeCompare(String(b[2])));
  return { rows: [['Date', 'Batch', 'Child', 'Mark'], ...data], tally };
}
export function enrolmentReport(enrolments: { student_id: string; batch_id: string; starts_on: string; ends_on: string | null }[], students: { id: string; name: string; archived_at: string | null }[], batches: { id: string; name: string }[], today: string): Report {
  const stu = new Map(students.filter(s => !s.archived_at).map(s => [s.id, s.name])), bat = new Map(batches.map(b => [b.id, b.name]));
  const seen = new Set<string>(); const data: (string | number)[][] = [];
  for (const e of enrolments) {
    const name = stu.get(e.student_id), k = `${e.student_id}|${e.batch_id}`;
    if (!name || e.starts_on > today || (e.ends_on && e.ends_on < today) || seen.has(k)) continue; seen.add(k);
    data.push([name, bat.get(e.batch_id) ?? 'Batch', e.starts_on]);
  }
  data.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1])));
  return { rows: [['Child', 'Batch', 'Since'], ...data], tally: { Enrolments: data.length } };
}
const rupees = (paise: number) => (paise / 100).toFixed(2);
export function collectionReport(invoices: { id: string; enrolment_id: string; billing_month: string; amount_paise: number }[], payments: { invoice_id: string; amount_paise: number }[], names: Record<string, string>): Report {
  const paid = new Map<string, number>(); for (const p of payments) paid.set(p.invoice_id, (paid.get(p.invoice_id) ?? 0) + p.amount_paise);
  let inv = 0, pd = 0; const data: (string | number)[][] = [];
  for (const i of [...invoices].sort((a, b) => b.billing_month.localeCompare(a.billing_month) || a.id.localeCompare(b.id))) {
    const p = paid.get(i.id) ?? 0; inv += i.amount_paise; pd += p;
    data.push([names[i.enrolment_id] ?? 'Child', i.billing_month.slice(0, 7), rupees(i.amount_paise), rupees(p), rupees(Math.max(0, i.amount_paise - p))]);
  }
  return { rows: [['Child', 'Month', 'Invoiced ₹', 'Paid ₹', 'Balance ₹'], ...data], tally: data.length ? { 'Invoiced ₹': inv / 100, 'Paid ₹': pd / 100 } : {} };
}
// A spreadsheet runs text that starts with = + - @ tab or CR as a formula; prefix it so it stays text. Numbers are safe.
export const neutralise = (v: string | number) => typeof v === 'number' ? String(v) : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
const cell = (v: string | number) => { const s = neutralise(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(rows: (string | number)[][]): string {
  const [head, ...rest] = rows; const kept = rest.slice(0, EXPORT_CAP);
  const all = [...(head ? [head] : []), ...kept, ...(rest.length > EXPORT_CAP ? [[`Export limited to the first ${EXPORT_CAP} rows`]] : [])];
  return all.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
// Excel reads a CSV without a byte-order mark as ANSI, which garbles ₹ and non-English names. Files get the mark; previews do not.
export const csvForFile = (csv: string) => `\uFEFF${csv}`;
