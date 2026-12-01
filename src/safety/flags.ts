// Pure rules for the safety indicator on lists (audit P-01). The indicator says THAT a note exists, never what it says.
export type FlagState = 'flagged' | 'clear' | 'unknown';
export const FLAGS_FAILED_MESSAGE = 'Safety flags could not load. Do not assume nobody has a safety note: open the child to check.';
// null means the answer was malformed (unknown); an empty list is a real "nobody flagged".
export function parseFlags(data: unknown): Set<string> | null {
  if (data === null || data === undefined) return new Set();
  if (!Array.isArray(data) || data.some(x => typeof x !== 'string')) return null;
  return new Set(data as string[]);
}
export function flagFor(flags: ReadonlySet<string> | null | undefined, studentId: string): FlagState {
  if (!flags) return 'unknown';
  return flags.has(studentId) ? 'flagged' : 'clear';
}
