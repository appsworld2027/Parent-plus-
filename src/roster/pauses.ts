// Pause / Resume enrolment rules (V3 3.2-F5). Pure. The database enforces the same rules (candidate 202612020010).
// A pause is a span of days, last day inclusive; null end = until resumed. A paused child stays enrolled.
import { shipped, type Words } from '../library';
export type Pause = { id?: string; enrolment_id: string; paused_from: string; paused_until: string | null; cancelled_at?: string | null };

const validDay = (value: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const d = new Date(`${value}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value; };
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const live = (p: Pause) => !p.cancelled_at;

/** True when this enrolment is paused on that day. No id or no pauses means not paused (existing behaviour). */
export function isPausedOn(pauses: Pause[] | undefined, enrolment: string | undefined, day: string): boolean {
  if (!pauses?.length || !enrolment) return false;
  return pauses.some(p => live(p) && p.enrolment_id === enrolment && p.paused_from <= day && (!p.paused_until || p.paused_until >= day));
}
/** True only when EVERY day of the month ("YYYY-MM") is paused: such a month gets no new invoice. */
export function isPausedAllMonth(pauses: Pause[] | undefined, enrolment: string | undefined, month: string): boolean {
  if (!pauses?.length || !enrolment || !/^\d{4}-\d{2}$/.test(month)) return false;
  const first = `${month}-01`; if (!validDay(first)) return false;
  const [y, m] = month.split('-').map(Number); const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let d = 0; d < days; d++) if (!isPausedOn(pauses, enrolment, addDays(first, d))) return false;
  return true;
}
/** The pause to show on the card: the one covering today, else the next one that starts later. */
export function currentPause(pauses: Pause[] | undefined, enrolment: string | undefined, today: string): Pause | null {
  if (!pauses?.length || !enrolment) return null;
  const mine = pauses.filter(p => live(p) && p.enrolment_id === enrolment && (!p.paused_until || p.paused_until >= today));
  return mine.find(p => p.paused_from <= today) ?? mine.sort((a, b) => a.paused_from.localeCompare(b.paused_from))[0] ?? null;
}
export const pauseLabel = (p: Pause, today: string, t: Words = shipped) => p.paused_from > today ? t('enrolment.pause-starts', { from: p.paused_from }) : t('enrolment.paused');
export const pauseDetail = (p: Pause, t: Words = shipped) => t(!p.paused_until ? 'enrolment.paused-until-resumed' : p.paused_from === p.paused_until ? 'enrolment.paused-on' : 'enrolment.paused-from-to', { from: p.paused_from, until: p.paused_until ?? '' });

/** Message for a form entry the database would refuse, or null. Blank start = today; blank end = until resumed. */
export function pauseProblem(from: string, until: string, enrolment: { starts_on: string; ends_on: string | null; id?: string }, today: string, pauses: Pause[] | undefined, t: Words = shipped): string | null {
  const start = from.trim() || today, end = until.trim();
  if (!validDay(start) || (end && !validDay(end))) return t('enrolment.dates-format');
  if (start < today) return t('enrolment.pause-in-past');
  if (start > addDays(today, 366)) return t('enrolment.pause-within-a-year');
  if (end && end < start) return t('enrolment.pause-ends-before-start');
  if (end && end > addDays(start, 366)) return t('enrolment.pause-too-long');
  if (enrolment.ends_on && enrolment.ends_on < start) return t('enrolment.ends-before-pause', { date: enrolment.ends_on });
  const clash = (pauses ?? []).some(p => live(p) && p.enrolment_id === enrolment.id && p.paused_from <= (end || '9999-12-31') && (!p.paused_until || p.paused_until >= start));
  return clash ? t('enrolment.already-paused') : null;
}
export const pauseMessage = (child: string, batch: string, from: string, until: string, today: string, t: Words = shipped) =>
  t(from <= today ? (until ? 'enrolment.now-paused-to' : 'enrolment.now-paused') : until ? 'enrolment.will-be-paused-to' : 'enrolment.will-be-paused', { student: child, batch, from, until });
export const resumeMessage = (child: string, batch: string, t: Words = shipped) => t('enrolment.now-resumed', { student: child, batch });
const code = (value: unknown) => value && typeof value === 'object' && 'code' in value ? String((value as { code: unknown }).code) : '';
export const pauseFailure = (failure: unknown, t: Words = shipped): string | null => code(failure) === '22023' && /already ended/i.test(String((failure as { message?: unknown })?.message ?? ''))
  ? t('enrolment.pause-class-ended-today') : code(failure) === '22023'
  ? t('enrolment.pause-not-allowed') : null;
export const resumeFailure = (failure: unknown, t: Words = shipped): string | null => code(failure) === '22023' ? t('enrolment.not-paused-any-more') : null;
