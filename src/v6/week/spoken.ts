// How coaches say days and hours, written the one way the week reader knows. Only what is clear is rewritten: "shaam 4 baje" is 4 pm; "4 baje" alone stays unread.
import { hindiLetters } from './hindiLetters';
const DAY = '(?:mon|tues?|wed(?:s|nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?s?\\b';
const HINDI_DAYS: [RegExp, string][] = [
  [/\bsom(?:v|w)a+r\b/gi, 'Monday'], [/\bmangal(?:(?:v|w)a+r)?\b/gi, 'Tuesday'], [/\bbudh(?:(?:v|w)a+r)?\b/gi, 'Wednesday'], [/\b(?:guru|brihaspati)(?:v|w)a+r\b/gi, 'Thursday'],
  [/\bshukra?(?:v|w)a+r\b/gi, 'Friday'], [/\bshani(?:v|w)a+r\b/gi, 'Saturday'], [/\b(?:ravi|it)(?:v|w)a+r\b/gi, 'Sunday'],
];
/** The words for a part of the day, and the hours they can mean. */
const PARTS: { words: string; half: 'am' | 'pm'; hours: number[] }[] = [
  { words: 'subah|savere|morning', half: 'am', hours: [4, 5, 6, 7, 8, 9, 10, 11] },
  { words: 'dopahar|dopaher|afternoon', half: 'pm', hours: [12, 1, 2, 3, 4, 5] },
  { words: 'shaam|sham|evening', half: 'pm', hours: [3, 4, 5, 6, 7, 8, 9] },
  { words: 'raat|night', half: 'pm', hours: [7, 8, 9, 10, 11] },
];
const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12 };
/** "Sunday morning 9 am": the hour says it already. */
const BESIDE_TIME = new RegExp(`\\b(?:${PARTS.map(p => p.words).join('|')})\\s+(?:ko\\s+|at\\s+)?(?=\\d{1,2}(?:[:.][0-5]\\d)?\\s*(?:am|pm)\\b)`, 'gi');
const HOUR = '(\\d{1,2})((?:[:.][0-5]\\d)?)', UNTIL = `(?:\\s*(?:baje\\s+)?(?:-|to)\\s*(\\d{1,2}(?:[:.][0-5]\\d)?))?`, CLOCK = "(?:baje|o\\s?['’]?\\s?clock)";
function partOfDay(text: string): string {
  for (const { words, half, hours } of PARTS) {
    const say = (all: string, h: string, m: string, to?: string) => hours.includes(Number(h)) && (!to || hours.includes(Number(to.split(/[:.]/)[0])) || (half === 'am' && /^12\b/.test(to)))
      ? to ? `${h}${m} ${half}-${to} ${half === 'am' && /^12\b/.test(to) ? 'pm' : half}` : `${h}${m} ${half}` : all;
    text = text.replace(new RegExp(`\\b(?:${words})\\s+(?:ko\\s+|ke\\s+|mein\\s+|at\\s+)?${HOUR}${UNTIL}\\s*${CLOCK}(?![\\p{L}])`, 'giu'), say)
      .replace(new RegExp(`(?<![\\d:.])${HOUR}${UNTIL}\\s*(?:${CLOCK}\\s*(?:in\\s+the\\s+|ko\\s+)?|in\\s+the\\s+)(?:${words})\\b`, 'giu'), say);
  }
  return text;
}
/** Days left out, however it is said, as "except": "every day but Sunday", "but not on Wednesday", "Sunday ko chhodkar". */
function leftOut(text: string): string {
  const list = `${DAY}(?:\\s*(?:,|and|aur|&)\\s*${DAY})*`;
  return text.replace(/\bexcept\s+(?:on\s+)?(?:(?:public|national)\s+)?holidays\b/gi, ' ').replace(/\b(?:once|twice|thrice|(?:two|three|four|five|six|\d)\s+times)\s+(?:a|per)\s+week\b/gi, ' ')
    .replace(new RegExp(`(${DAY})\\s+(?:through|thru|till|until|up\\s?to)\\s+(?=${DAY})`, 'gi'), '$1 to ').replace(/\bweekends\b/gi, 'Saturday and Sunday').replace(/\bweekdays\b/gi, 'Monday to Friday')
    .replace(new RegExp(`\\b(${list})\\s+(?:ko\\s+)?(?:chh?od\\s?kar|chh?odke|ke\\s+(?:alawa|siva|sivay))\\b`, 'gi'), 'except $1')
    .replace(new RegExp(`(?:\\b(?:but|and|aur)\\s+)?\\bnot\\s+(?:on\\s+)?(?=${DAY})`, 'gi'), 'except ')
    .replace(new RegExp(`\\b(every\\s?day|daily|roz|har\\s+din|(?:to|-)\\s*${DAY})\\s*,?\\s+but\\s+(?:on\\s+)?(?=${DAY})`, 'gi'), '$1 except ')
    // "every day at 6 pm but Sunday at 10 am": that day has its own hour, and not the other one.
    .replace(new RegExp(`\\bbut\\s+(?:on\\s+)?(${list})(?=\\s*(?:at\\s+)?\\d)`, 'gi'), 'except $1 phir $1');
}
export function plainWords(text: string): string {
  let out = hindiLetters(text).replace(/[\u2012-\u2015]/g, '-')
    // "4 p.m. Advanced" ends a sentence as well as an abbreviation: keep that full stop. "4 p.m. and" and "4 p.m. on" do not end one.
    .replace(/\b([apAP])\s?\.\s?[mM]\.(?=\s+(\p{L}+))/gu, (_all, a: string, next: string) => `${a}m${/^\p{Lu}/u.test(next) && !/^(?:am|pm|on)$/i.test(next) ? '. ' : ''}`)
    .replace(/\b([ap])\s?\.\s?m\b\.?(?!\.)/gi, '$1m');
  out = out.replace(new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})\\b(?=\\s*(?:am|pm|baje|o\\s?['’]?\\s?clock)\\b)`, 'gi'), n => String(NUMBERS[n.toLowerCase()]));
  for (const [word, day] of HINDI_DAYS) out = out.replace(word, day);
  // "I have two classes, beginners at …" counts them; it names none.
  out = out.replace(/(?<![\d:.])\b(?:two|three|four|five|six|\d)\s+(?:classes|batches)\b/gi, ' ');
  // "Monday se Friday", "4 se 5 pm", "between 4 and 5 pm" are one range; "4 and 6 pm" is two hours.
  out = out.replace(/(day|\d|am|pm|baje)\s+se\s+(?=\d|(?:mon|tues?|wed|thu|fri|sat|sun)\w*)/gi, '$1 to ')
    .replace(/\bbetween\s+(\d{1,2}(?:[:.][0-5]\d)?\s*(?:am|pm)?)\s*(?:and|aur|&)\s*(?=\d)/gi, '$1-');
  out = leftOut(out);
  return partOfDay(out).replace(BESIDE_TIME, '').replace(/(?<![\d:.])(\d{1,2}(?:[:.][0-5]\d)?)\s*(and|aur|&)\s*(?=\d{1,2}(?:[:.][0-5]\d)?\s*(am|pm)\b)/gi, '$1 $3 $2 ');
}
