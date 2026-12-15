// Requirement 5.08: attendance, enrolment and fee insights appear only when that kind of data spans at least 4 weeks.
// Aggregate counts only (no child names or ids reach this engine). Pure: `now` is passed in.
export type DataInsightKind = 'attendance' | 'enrolment' | 'fees';
export type DataInsightInput = {
  now: Date;
  attendance: { date: string; present: number; marked: number }[];      // one row per marked class
  enrolments: { starts_on: string; ends_on: string | null }[];
  fees: { due_on: string; paid: boolean }[];
};
export type DataInsight = { kind: DataInsightKind; title: string; body: string };
export type DataInsights = { insights: DataInsight[]; waiting: { kind: DataInsightKind; note: string }[]; issues: string[] };

const DAY = 86_400_000, NEED_DAYS = 28;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function dataInsights(input: DataInsightInput): DataInsights {
  const now = input.now.getTime(), from = now - NEED_DAYS * DAY;
  const t = (d: string) => Date.parse(`${d}T12:00:00Z`);
  const spans = (dates: string[]) => dates.reduce((m, d) => Math.min(m, t(d)), Infinity) <= from; // no spread: 200k rows safe
  const inWindow = (d: string | null) => d !== null && t(d) > from && t(d) <= now;
  const out: DataInsights = { insights: [], waiting: [], issues: [] };

  if (spans(input.attendance.map(a => a.date))) {
    const recent = input.attendance.filter(a => inWindow(a.date));
    const marked = recent.reduce((n, a) => n + Math.max(0, a.marked), 0);
    const present = recent.reduce((n, a) => n + Math.min(Math.max(0, a.present), Math.max(0, a.marked)), 0); // never above marked
    if (recent.some(a => a.present > a.marked)) out.issues.push('Some classes record more present than marked; counted as marked.');
    if (marked > 0) out.insights.push({ kind: 'attendance', title: 'Attendance', body: `${Math.round((present / marked) * 100)}% of marked places were present over the last 4 weeks.` });
  } else out.waiting.push({ kind: 'attendance', note: 'Attendance insights appear after 4 weeks of marked classes.' });

  if (spans(input.enrolments.map(e => e.starts_on))) {
    const joined = input.enrolments.filter(e => inWindow(e.starts_on)).length, left = input.enrolments.filter(e => inWindow(e.ends_on)).length;
    out.insights.push({ kind: 'enrolment', title: 'Enrolments', body: `${plural(joined, 'learner')} joined and ${left} left over the last 4 weeks.` });
  } else out.waiting.push({ kind: 'enrolment', note: 'Enrolment insights appear after 4 weeks of records.' });

  if (spans(input.fees.map(f => f.due_on))) {
    const due = input.fees.filter(f => inWindow(f.due_on)), paid = due.filter(f => f.paid).length;
    if (due.length) out.insights.push({ kind: 'fees', title: 'Fees', body: `Marked paid: ${paid} of ${plural(due.length, 'fee')} due over the last 4 weeks.` });
  } else out.waiting.push({ kind: 'fees', note: 'Fee insights appear after 4 weeks of records.' });
  return out;
}
