// V7 promise-language guard (S-06, G7). Wording a parent reads must describe what the class does or what the coach saw,
// never guarantee an outcome, a date or a rank. Pure; shared by stage approval, the child card and home ideas.
const EN = /\b(will (master|be (able|fluent|ready|perfect|reading|writing|speaking|best)|become|learn|pass|win|read|write|speak|finish)|guarantee[ds]?|guaranteed|promise[ds]?|surely|definitely|certain(ly)? (to|will)|for sure|best in (the )?(class|batch|city)|top of (the )?class|(master|fluent|ready|perfect|proficient)\w* (in|by) (just )?(\d+ (weeks?|months?|years?)|age \d+|june|july|[a-z]+ \d{4})|by (the )?age (of )?\d+|by (the )?(end of )?(january|february|march|april|may|june|july|august|september|october|november|december)|(better|worse|faster|slower|smarter|ahead|behind) (than|of) (the )?(other|rest|everyone|all)|than (the )?other (children|kids|students)|compared (to|with) (the )?other)\b/i;
// Hindi in Devanagari and Roman letters: certainty words and the future-tense ending on "learn/become".
// "100%" sits outside the word-boundary group: a \b after % never matches before a space (found by the database parity test).
const PCT = /\b100 ?%/;
const HI = /(पक्का|पक्की|ज़रूर|जरूर|गारंटी|वादा|जाएगा|जाएगी|पाएगा|पाएगी|\b(pakka|pakki|zaroor|jaroor|guarantee|vaada|wada)\b|\b(seekh|sikh|ban|bol|padh|likh)\s+(jayega|jayegi|jaega|jaegi|payega|payegi)\b|\b\w+ (jayega|jayegi)\b)/i;
export const PROMISE_REFUSAL = 'reads as a promise';
/** Exact prototype wording shown when a stage is refused (S-06). */
export const PROMISE_MESSAGE = 'This reads as a promise about a child. Say what the class works on instead.';
/** Returns the first line that reads as a promise, or null when all lines are neutral. */
export function promiseIn(lines: string[]): string | null {
  for (const l of lines) { const t = l.normalize('NFC'); if (EN.test(t) || PCT.test(t) || HI.test(t)) return l; }
  return null;
}
