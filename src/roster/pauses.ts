// Pause / Resume enrolment rules (V3 3.2-F5). Pure. The database enforces the same rules (candidate 202612020010).
// A pause is a span of days, last day inclusive; null end = until resumed. A paused child stays enrolled.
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
export const pauseLabel = (p: Pause, today: string) => p.paused_from > today ? `Pause starts ${p.paused_from}` : 'Paused';
export const pauseDetail = (p: Pause) => `Paused ${p.paused_from === p.paused_until ? `on ${p.paused_from}` : `from ${p.paused_from}`}${p.paused_until && p.paused_from !== p.paused_until ? ` to ${p.paused_until}` : p.paused_until ? '' : ' until resumed'}.`;

/** Message for a form entry the database would refuse, or null. Blank start = today; blank end = until resumed. */
export function pauseProblem(from: string, until: string, enrolment: { starts_on: string; ends_on: string | null; id?: string }, today: string, pauses: Pause[] | undefined): string | null {
  const start = from.trim() || today, end = until.trim();
  if (!validDay(start) || (end && !validDay(end))) return 'Enter dates as YYYY-MM-DD, for example 2026-12-20.';
  if (start < today) return 'A pause cannot start in the past. Choose today or a later day.';
  if (start > addDays(today, 366)) return 'Choose a start within the next year.';
  if (end && end < start) return 'The last paused day cannot be before the first.';
  if (end && end > addDays(start, 366)) return 'A pause can last at most a year. Leave the last day blank to pause until you resume.';
  if (enrolment.ends_on && enrolment.ends_on < start) return `This enrolment ends on ${enrolment.ends_on}, before the pause would start.`;
  const clash = (pauses ?? []).some(p => live(p) && p.enrolment_id === enrolment.id && p.paused_from <= (end || '9999-12-31') && (!p.paused_until || p.paused_until >= start));
  return clash ? 'This child is already paused in that period.' : null;
}
export const pauseMessage = (child: string, batch: string, from: string, until: string, today: string) =>
  `${child} ${from <= today ? 'is paused' : `will be paused from ${from}`} in ${batch}${until ? ` until ${until}` : ' until you resume'}. Enrolment, fees history and past attendance are kept.`;
export const resumeMessage = (child: string, batch: string) => `${child} is back in ${batch}. Attendance and fees count again from today.`;
const code = (value: unknown) => value && typeof value === 'object' && 'code' in value ? String((value as { code: unknown }).code) : '';
export const pauseFailure = (failure: unknown): string | null => code(failure) === '22023' && /already ended/i.test(String((failure as { message?: unknown })?.message ?? ''))
  ? 'A class that already ended today has no attendance for this child. Mark attendance for it first, or start the pause tomorrow.' : code(failure) === '22023'
  ? 'That pause is not allowed: attendance may already be recorded in that period, or it overlaps another pause. Check the dates and try again.' : null;
export const resumeFailure = (failure: unknown): string | null => code(failure) === '22023' ? 'This child is not paused any more. Reload the profile.' : null;
