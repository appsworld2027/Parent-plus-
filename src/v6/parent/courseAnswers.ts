// The course's answer to a parent's question, as a draft for the coach's reply (V6-SCR-45). Never shown to a parent: they read only what the coach said (V6-R-31).
// Plain rules on the phone: nearly the same words, or the same words that matter; anything less brings no draft. Pure.
import type { CourseLine, ExpertisePack } from '../../curriculum';
import { matchIntent, type Intent } from '../../faq';

/** Words that say nothing about what is asked. */
const EMPTY = new Set(('a an and any are at be begin better by can come did do does each every for from get give go good has have hello help helps hi how i if in is it its just like long many may me mine more much my need needed needs next now of on one or our ' +
  'please right say shall she he her him should so start still taught teach tell than that the their them they this to us use used want wants was we what when where which who why will with would you your child children kid kids son daughter class classes course').split(' '));
/** Alone these could mean something else, such as lessons at the family's home. */
const UNSURE = new Set(['home', 'time', 'day', 'year', 'coach', 'safe']);
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).map(w => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
const FEW = new Set(plain([...EMPTY].join(' ')));
const telling = (words: string[]) => new Set(words.filter(w => !FEW.has(w) && !EMPTY.has(w)));
const both = (a: Set<string>, b: Set<string>) => [...a].filter(w => b.has(w)).length;

/** What sort of question it is: "will he get hurt?" is not "what if something hurts?". */
const kindOf = (q: string): string => { const s = (q.split(/(?<=[.!])\s+/).pop() ?? q).trim().toLowerCase(); return /^what (if|now|happens if)\b/.test(s) ? 'if' : /^(what|which)\b/.test(s) ? 'what' : /^(how|when|where|why|who)\b/.exec(s)?.[1] ?? (/^(will|would|could|might|may)\b/.test(s) ? 'will' : /^(is|are|am|do|does|did|can|should|has|have)\b/.test(s) ? 'yes' : ''); };
type Match = CourseLine & { /** Nearly word for word, so nothing else can be meant. */ exact: boolean };
function matchQuestion(question: string, list: readonly CourseLine[]): Match | null {
  const words = plain(question.slice(0, 300)), all = new Set(words), mine = telling(words); let best: { line: CourseLine; exact: boolean; score: number } | null = null;
  if (!mine.size) return null;
  for (const line of list) {
    const theirWords = plain(line.title), theirs = new Set(theirWords), about = telling(theirWords), same = both(all, theirs) / new Set([...all, ...theirs]).size, shared = both(mine, about), exact = same >= 0.8, sort = kindOf(question);
    const alike = !!sort && sort === kindOf(line.title) && shared > 0 && shared === mine.size && (shared >= 2 ? shared * 2 >= about.size : about.size <= 2 && ![...mine].some(w => UNSURE.has(w)));
    const score = same + shared; if ((exact || alike) && (!best || score > best.score)) best = { line, exact, score };
  }
  return best && { ...best.line, exact: best.exact };
}
/** Only this coach can know it, so it takes a question the course asks in nearly the same words. */
const ABOUT_COACH: readonly (Intent | null)[] = ['time', 'where', 'fees', 'seats', 'size', 'mode', 'experience', 'qualification', 'join', 'contact', 'change'], TRIAL = /\b(trials?|demos?|try|free)\b/i;
/** The coach sends it, so an answer that speaks of "the coach" is no draft for them. */
const SOMEBODY_ELSE = /\bcoach/i;
export function draftAnswer(question: string, course: ExpertisePack | null | undefined): string | null {
  const same = TRIAL.test(question) ? null : matchQuestion(question, course?.parentQuestions ?? []); return same && !SOMEBODY_ELSE.test(same.text) && (same.exact || !ABOUT_COACH.includes(matchIntent(question))) ? same.text : null;
}
