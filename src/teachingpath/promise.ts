// V7 promise-language guard (S-06, G7). Wording a parent reads must describe what the class does or what the coach saw,
// never guarantee an outcome, a date or a rank. Pure; shared by stage approval, the child card and home ideas.
const EN = /\b(will (master|be (able|fluent|ready|perfect|reading|writing|speaking|best)|become|learn|pass|win|read|write|speak|finish)|guarantee[ds]?|guaranteed|promise[ds]?|surely|definitely|certain(ly)? (to|will)|100 ?%|for sure|best in (the )?(class|batch|city)|top of (the )?class|(master|fluent|ready|perfect|proficient)\w* (in|by) (just )?(\d+ (weeks?|months?|years?)|age \d+|june|july|[a-z]+ \d{4})|by (the )?age (of )?\d+|by (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*)\b/i;
// Hindi in Devanagari and Roman letters: certainty words and the future-tense ending on "learn/become".
const HI = /(पक्का|पक्की|ज़रूर|जरूर|गारंटी|वादा|सीख जाएगा|सीख जाएगी|बन जाएगा|बन जाएगी|\b(pakka|pakki|zaroor|jaroor|guarantee|vaada|wada)\b|\b(seekh|sikh|ban|bol|padh|likh)\s+(jayega|jayegi|jaega|jaegi|payega|payegi)\b|\b\w+ (jayega|jayegi)\b)/i;
export const PROMISE_REFUSAL = 'reads as a promise';
/** Returns the first line that reads as a promise, or null when all lines are neutral. */
export function promiseIn(lines: string[]): string | null {
  for (const l of lines) { const t = l.normalize('NFC'); if (EN.test(t) || HI.test(t)) return l; }
  return null;
}
