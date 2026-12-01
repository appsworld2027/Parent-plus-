// Pure summaries for the Students list rows (V3 owner-students). No network here.
export type StudentSummary = { attendancePct: number | null; lastUpdate: string | null; overdue: boolean };
export type SummaryInput = {
  attendance: { student_id: string; status: 'present' | 'late' | 'absent' }[];
  updates: { student_id: string; at: string }[];
  overdueEnrolments: string[];
  enrolmentStudent: Record<string, string>;
};
export function summariseStudents(input: SummaryInput): Record<string, StudentSummary> {
  const out: Record<string, StudentSummary> = {};
  const counts: Record<string, { attended: number; total: number }> = {};
  const get = (id: string) => (out[id] ??= { attendancePct: null, lastUpdate: null, overdue: false });
  for (const row of input.attendance) {
    const c = (counts[row.student_id] ??= { attended: 0, total: 0 });
    c.total += 1;
    if (row.status !== 'absent') c.attended += 1; // late still attended
    get(row.student_id);
  }
  for (const [id, c] of Object.entries(counts)) out[id].attendancePct = Math.round((c.attended / c.total) * 100);
  for (const u of input.updates) {
    const s = get(u.student_id);
    if (!s.lastUpdate || u.at > s.lastUpdate) s.lastUpdate = u.at;
  }
  for (const enrolment of input.overdueEnrolments) {
    const student = input.enrolmentStudent[enrolment];
    if (student) get(student).overdue = true;
  }
  return out;
}
export function formatUpdate(iso: string | null, timezone = 'Asia/Kolkata'): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return 'no update yet';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(d);
  const p = (t: string) => parts.find(x => x.type === t)?.value ?? '';
  return `update ${p('weekday')} ${p('day')} ${p('month')}`;
}
export function attendanceLine(summary: StudentSummary | undefined, timezone?: string): string {
  if (!summary) return 'No attendance yet';
  if (summary.attendancePct === null) return `No attendance yet · ${formatUpdate(summary.lastUpdate, timezone)}`;
  return `${summary.attendancePct}% attendance · ${formatUpdate(summary.lastUpdate, timezone)}`;
}
