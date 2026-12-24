// What parents read as the coach's name: the coach's own answer to "What kids and parents call you" ("Rohan Sir"), else "Coach" and the first name, as V6 shows (QA-DEF-14401).
import type { Words } from '../../library';
import { firstNameFor } from '../../onboarding/academyNaming';

type Named = { name: string; /** Only when it is the coach's own answer. */ called?: string };
const plain = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim(), same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** '' when the box was left empty: setup stores the first name for it. */
export function calledFrom(answer: string | null | undefined, name: string): string {
  const said = plain(answer), full = plain(name);
  return !said || !full || same(said, full) || same(said, firstNameFor(full)) ? '' : said;
}
const MARK = '\u0001';
/** Any line for parents that has the coach's name in it. The coach's own answer stands instead of "Coach Rohan", never behind "Coach". */
export const toParents = (coach: Named, say: (vars: { name: string }) => string): string => (coach.called ? say({ name: MARK }).replace(/(?:\bCoach )?\u0001/g, () => coach.called!) : say({ name: coach.name }));
export const parentName = (coach: Named, t: Words): string => toParents(coach, v => t('profprev.coach-name', v));
