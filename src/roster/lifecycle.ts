// Pure rules and wording for restoring students/batches and ending one enrolment (P5-3, P5-4). The database enforces the same rules.
export function restoreStudentNotice(name: string, linkedParents: number): string {
  const parents = linkedParents > 0 ? ` ${linkedParents} parent ${linkedParents === 1 ? 'connection is' : 'connections are'} active.` : '';
  return `${name} is back in your active list. Attendance, feedback and fee history were kept.${parents} Invites revoked when ${name} was archived stay revoked: create a new invite if a parent needs one.`;
}
const code = (value: unknown) => value && typeof value === 'object' && 'code' in value ? String((value as { code: unknown }).code) : String(value ?? '');
export const archiveBatchFailure = (failure: unknown) => code(failure) === '22023' ? 'This batch still has upcoming classes. Cancel them or let them finish, then archive the batch.' : null;
export const restoreBatchFailure = (failure: unknown) => code(failure) === '23505' ? 'An active batch already has the same name. Rename one of them, then restore.' : null;

const validDate = (value: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const d = new Date(`${value}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value; };
export function endDateProblem(end: string, enrolment: { starts_on: string; ends_on: string | null }, today: string): string | null {
  if (!validDate(end)) return 'Enter the last class date as YYYY-MM-DD.';
  if (end < enrolment.starts_on) return `The last date cannot be before the student joined this batch (${enrolment.starts_on}).`;
  if (end > `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`) return 'Choose a date within the next year.';
  return null;
}
export function leaveMessage(batch: string, student: string, end: string, today: string): string {
  return end < today ? `${student} left ${batch} on ${end}. Earlier attendance is kept.` : `${student} will leave ${batch} after ${end}. Other batches are not affected.`;
}
