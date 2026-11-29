import { markLabel, localParts, type Mark, type Marks } from './model';

// Attendance corrections and history (P5-2). Pure rules; the database function enforces the same limits.
export const REASON_MIN = 3, REASON_MAX = 300;
export type HistoryRow = { student_id: string; version: number; previous_status: string | null; new_status: string; reason: string | null; changed_at: string };
export type HistoryEntry = { key: string; title: string; detail: string; when: string; original: boolean };

// Only children who already have a saved mark can be corrected; a child with no saved mark is a new mark, not a correction.
export function changedMarks(saved: Marks, marks: Marks): { student_id: string; status: Mark }[] {
  return Object.entries(marks).filter(([id, status]) => saved[id] !== undefined && saved[id] !== status).map(([student_id, status]) => ({ student_id, status }));
}
export function correctionProblem(reason: string): string | null {
  const text = reason.trim();
  if (text.length < REASON_MIN) return `Give a reason of at least ${REASON_MIN} characters so the history makes sense later.`;
  if (text.length > REASON_MAX) return `Keep the reason to ${REASON_MAX} characters or fewer.`;
  return null;
}
export const correctionSummary = (count: number) => count === 0 ? 'No saved marks changed yet.' : `${count} saved ${count === 1 ? 'mark' : 'marks'} will be corrected.`;

const label = (status: string | null) => (status && status in { present: 1, late: 1, absent: 1, excused: 1 }) ? markLabel(status as Mark) : status ?? '';
export function historyEntries(rows: HistoryRow[], names: Record<string, string>, timezone: string): HistoryEntry[] {
  return [...rows].sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at) || b.version - a.version || a.student_id.localeCompare(b.student_id)).map(row => {
    const name = names[row.student_id] ?? 'Student', original = row.previous_status === null;
    const at = localParts(row.changed_at, timezone);
    return { key: `${row.student_id}-${row.version}`, original, when: `${at.date} ${at.time}`,
      title: original ? `${name}: marked ${label(row.new_status)}` : `${name}: ${label(row.previous_status)} → ${label(row.new_status)}`,
      detail: original ? 'First mark' : row.reason?.trim() || 'No reason recorded' };
  });
}
