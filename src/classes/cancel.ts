import { NOTE_LIMIT } from './scheduleNotice';

// Cancel with a reason (P5-6). The database enforces the same length rule.
export const CANCEL_REASON_MIN = 3, CANCEL_REASON_MAX = 300;
export function cancelProblem(reason: string): string | null {
  const text = reason.trim();
  if (text.length < CANCEL_REASON_MIN) return `Give a reason of at least ${CANCEL_REASON_MIN} characters. Families will see it.`;
  if (text.length > CANCEL_REASON_MAX) return `Keep the reason to ${CANCEL_REASON_MAX} characters or fewer.`;
  return null;
}
export const savedAttendanceWarning = 'Attendance is already saved for this class. Those marks stay in your records and reports.';
export function affectedFamiliesText(students: number): string {
  if (students === 0) return 'No students are enrolled for this class date, so no family will be told.';
  return `${students} enrolled ${students === 1 ? 'student' : 'students'}: after cancelling, you send the notice: families who are connected in the app see it with your reason. Other families will not see it until you message them.`;
}
// The notice text is limited, so only the notice (not the saved reason) is shortened.
export function cancelNote(reason: string): string {
  const text = `Reason: ${reason.trim()}`;
  return text.length <= NOTE_LIMIT ? text : `${text.slice(0, NOTE_LIMIT - 1)}…`;
}
