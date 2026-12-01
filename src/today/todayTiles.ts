import type { Invoice } from '../fees/model';
import type { Batch } from '../roster/model';
import type { Student, Enrolment } from '../roster/model';
import type { Observation, Recipient } from '../observations/model';
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
import { hasActiveEnrolment, hasRecentRecordedFeedback } from './needsYou';

// Coach Plus V3 Today stat tiles (prototype metric()). Values come from data the app already loads.
export type MetricKey = 'fees' | 'att' | 'upd';
export type MetricTarget = 'Fees' | 'Schedule' | 'Post';
export type Metric = { key: MetricKey; title: string; value: string; available: boolean; def: string; src: string; period: string; to: MetricTarget; reason?: string };
export type TileRole = 'Owner' | 'Admin' | 'Coach';

const TITLES: Record<MetricKey, string> = { fees: 'Fees collected', att: 'Attendance', upd: 'Children updated' };
// V3: Coach does not see Fees collected.
export function tileKeysFor(role: TileRole): MetricKey[] {
  const all: MetricKey[] = ['fees', 'att', 'upd'];
  return role === 'Coach' ? all.filter(k => k !== 'fees') : all;
}
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const unavailable = (key: MetricKey, def: string, period: string, to: MetricTarget, reason: string): Metric =>
  ({ key, title: TITLES[key], value: 'Not available', available: false, def, src: 'No figure shown', period, to, reason });

export function feesMetric(invoices: Invoice[] | null, period: string): Metric {
  const def = 'Recorded receipts divided by invoiced amount. Excludes voided invoices.';
  if (!invoices) return unavailable('fees', def, period, 'Fees', 'Fees could not load, so no figure is shown. This is not zero.');
  const live = invoices.filter(i => !i.voided_at);
  const total = live.reduce((a, i) => a + i.amount_paise, 0);
  const paid = live.reduce((a, i) => a + Math.min(i.paid_paise, i.amount_paise), 0);
  return { key: 'fees', title: TITLES.fees, value: total ? `${Math.round(paid / total * 100)}%` : 'No data', available: true, def, src: `${rupees(paid)} of ${rupees(total)} · ${live.length} invoice${live.length === 1 ? '' : 's'}`, period, to: 'Fees' };
}
export function attendanceMetric(): Metric {
  return unavailable('att', 'Present and late divided by all marks except excused.', 'Saved classes', 'Schedule',
    'Attendance percentage is not available yet. It needs a summary of saved attendance that the app does not load today. Open the Schedule to see each class.');
}
export function childrenUpdatedMetric(students: Student[], enrolments: Enrolment[], observations: Observation[], recipients: Recipient[], timezone: string, now: Date = new Date(), failed = false): Metric {
  const def = 'Enrolled children with at least one recorded update in 7 days. It does not measure parent reading.';
  if (failed) return unavailable('upd', def, 'Last 7 days', 'Post', 'Feedback could not load, so no figure is shown. This is not zero.');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const kids = students.filter(s => hasActiveEnrolment(s, enrolments, today));
  const done = kids.filter(s => hasRecentRecordedFeedback(s.id, observations, recipients, now)).length;
  return { key: 'upd', title: TITLES.upd, value: kids.length ? `${Math.round(done / kids.length * 100)}%` : 'No data', available: true, def, src: `${done} of ${kids.length} children`, period: 'Last 7 days', to: 'Post' };
}

export type NextClass = { id: string; batchName: string; label: string };
export function nextClass(sessions: ClassSession[], batches: Pick<Batch, 'id' | 'name'>[], now: Date, timezone: string): NextClass | null {
  const upcoming = sessions.filter(s => s.status === 'scheduled' && new Date(s.starts_at).getTime() >= now.getTime()).sort((a, z) => a.starts_at.localeCompare(z.starts_at))[0];
  if (!upcoming) return null;
  const when = new Date(upcoming.starts_at);
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: timezone }).format(when).replace(',', '');
  return { id: upcoming.id, batchName: batches.find(b => b.id === upcoming.batch_id)?.name ?? 'Class', label: `${day} ${localParts(upcoming.starts_at, timezone).time}` };
}
export const bellCount = (feedbackChildren: number, overdueStudents: number) => feedbackChildren + overdueStudents;

// Bell state: a number only when the Needs-you lists were loaded for THIS academy without failure.
export function bellState(i: { academyId: string | undefined; loadedFor: string | null; error: boolean; feedbackError: boolean; feesError: boolean; feedbackChildren: number; overdueStudents: number }): number | 'loading' | 'error' {
  if (!i.academyId) return 0;
  if (i.error || i.feedbackError || i.feesError) return 'error';
  if (i.loadedFor !== i.academyId) return 'loading';
  return bellCount(i.feedbackChildren, i.overdueStudents);
}
