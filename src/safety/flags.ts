// Pure rules for the safety indicator on lists (audit P-01). The indicator says THAT a note exists, never what it says.
import { shipped } from '../library';
export type FlagState = 'flagged' | 'clear' | 'unknown';
export const FLAGS_FAILED_MESSAGE = shipped('assistant.safety-flags-failed');
// null means the answer was malformed (unknown); an empty list is a real "nobody flagged".
export function parseFlags(data: unknown): Set<string> | null {
  if (!Array.isArray(data) || data.some(x => typeof x !== 'string')) return null;
  return new Set(data as string[]);
}
export function flagFor(flags: ReadonlySet<string> | null | undefined, studentId: string): FlagState {
  if (!flags) return 'unknown';
  return flags.has(studentId) ? 'flagged' : 'clear';
}
