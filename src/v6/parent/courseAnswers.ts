// Which question of a course a parent is asking (V6-SCR-53). Plain rules on the phone: nearly the same words, or the same words that matter; anything less is not an answer (V6-R-31). Pure.
import type { CourseLine, ExpertisePack } from '../../curriculum';

/** Words that say nothing about what is asked. */
const EMPTY = new Set(('a an and any are at be begin better by can come did do does each every for from get give go good has have hello help helps hi how i if in is it its just like long many may me mine more much my need needed needs next now of on one or our ' +
  'please right say shall she he her him should so start still taught teach tell than that the their them they this to us use used want wants was we what when where which who why will with would you your child children kid kids son daughter class classes course').split(' '));
/** Alone these could mean something else, such as lessons at the family's home. */
const UNSURE = new Set(['home', 'time', 'day', 'year', 'coach', 'safe']);
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).map(w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
const FEW = new Set(plain([...EMPTY].join(' ')));
const telling = (words: string[]) => new Set(words.filter(w => !FEW.has(w) && !EMPTY.has(w)));
const both = (a: Set<string>, b: Set<string>) => [...a].filter(w => b.has(w)).length;

export type Match = CourseLine & { /** Nearly word for word, so nothing else can be meant. */ exact: boolean };
export function matchQuestion(question: string, list: readonly CourseLine[]): Match | null {
  const words = plain(question.slice(0, 300)), all = new Set(words), mine = telling(words); let best: { line: CourseLine; exact: boolean; score: number } | null = null;
  if (!mine.size) return null;
  for (const line of list) {
    const theirWords = plain(line.title), theirs = new Set(theirWords), about = telling(theirWords), same = both(all, theirs) / new Set([...all, ...theirs]).size, shared = both(mine, about), exact = same >= 0.8;
    const alike = shared > 0 && shared === mine.size && (shared >= 2 ? shared * 2 >= about.size : about.size <= 2 && ![...mine].some(w => UNSURE.has(w)));
    const score = same + shared; if ((exact || alike) && (!best || score > best.score)) best = { line, exact, score };
  }
  return best && { ...best.line, exact: best.exact };
}
/** The questions of this course, or none. */
export const questionsOf = (course: ExpertisePack | null | undefined): readonly CourseLine[] => course?.parentQuestions ?? [];
