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
const NUM = `(\\d{1,2}|${Object.keys(NUMBERS).join('|')})`, num = (n: string) => NUMBERS[n.toLowerCase()] ?? Number(n);
/** "half past 5", "quarter to 6", "saadhe paanch", "five thirty" as 5:30, 5:45, 5:30, 5:30. "Quarter to 12 pm" is before noon. */
function partsOfAnHour(text: string): string {
  const at = (hour: string, minutes: number, half = '') => { const h = num(hour); if (h < 1 || h > 12) return null; const before = minutes < 0, to = before ? (h === 1 ? 12 : h - 1) : h, turned = before && h === 12 && half ? (/am/i.test(half) ? ' pm' : ' am') : half; return `${to}:${String(before ? 60 + minutes : minutes).padStart(2, '0')}${turned}`; };
  const words = (w: string) => ({ half: 30, quarter: 15, five: 5, ten: 10, twenty: 20 } as Record<string, number>)[w.toLowerCase()] ?? Number(w), minute = (w: string) => ({ thirty: 30, fifteen: 15 } as Record<string, number>)[w.toLowerCase()] ?? (/^forty/i.test(w) ? 45 : Number(w));
  return text.replace(/\b(?:12\s+noon|(?<=\bat\s+)noon)\b/gi, () => `${num('twelve')} pm`).replace(/\b(half|quarter)\s+past\s+to\b/gi, '$1 past')
    .replace(new RegExp(`\\b(?:a\\s+)?(half|quarter|(?:five|ten|twenty|[1-5]?\\d)(?:\\s*(?:minutes|mins?))?)\\s+(past|to)\\s+${NUM}\\b(\\s*(?:am|pm)\\b)?`, 'gi'), (all, m: string, way: string, h: string, half?: string) => {
      const plain = m.replace(/\s*(?:minutes|mins?)$/i, ''), n = words(plain); // "5 to 6 pm" is a range, "5 minutes to 6 pm" is not
      return (/to/i.test(way) && plain === m && !/^quarter$/i.test(m)) || !n || n > 59 ? all : at(h, /to/i.test(way) ? -n : n, half) ?? all; })
    .replace(new RegExp(`(?<![\\d:.])\\b${NUM}\\s+(thirty|fifteen|forty[ -]?five|[1-5]5|[2-5]0)(?=\\s*(?:am|pm|baje|o\\s?['’]?\\s?clock|in\\s+the)\\b)`, 'gi'), (all, h: string, m: string) => at(h, minute(m)) ?? all)
    .replace(new RegExp(`\\b(sa+(?:dh|rh|d)e|sa+(?:v|w)a+|paune|pone)\\s+${NUM}\\b`, 'gi'), (all, w: string, h: string) => at(h, /^p/i.test(w) ? -15 : /e$/i.test(w) ? 30 : 15) ?? all)
    .replace(/\b(?:dedh|derh)(?=\s+baje\b)/gi, '1:30').replace(/\b(?:a?dha+i)(?=\s+baje\b)/gi, '2:30')
    .replace(new RegExp(`\\bhalf\\s+${NUM}\\b`, 'gi'), (_all, h: string) => `half ${num(h)}`) // half past or half an hour before: not guessed
    .replace(/\b(?:till|until|up\s?to)\s+(?=\d)/gi, 'to ')
    .replace(new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})\\s+(?=(?:to|se)\\s+(?:${NUM})\\s*(?:am|pm|baje)\\b)`, 'gi'), (_all, n: string) => `${num(n)} `)
    // "5 pm for 90 minutes": how long it is gives its end.
    .replace(/(?<![\d:.])(\d{1,2})((?:[:.][0-5]\d)?)\s*(am|pm)\s+for\s+(?:(\d{2,3})\s*(?:minutes|mins?)|(\d(?:\.5)?)\s*(?:hours?|hrs?)|(an|one|two|three)\s+(and\s+a\s+half\s+)?hours?|(half\s+an\s+hour))(\s+and\s+a\s+half)?\b/gi, (all, h: string, m: string, half: string, min?: string, hours?: string, word?: string, more?: string, short?: string, after?: string) => {
      const long = (min ? Number(min) : hours ? Number(hours) * 60 : word ? (word.toLowerCase() === 'an' ? 60 : num(word) * 60) + (more ? 30 : 0) : 30) + (after && !min && !short ? 30 : 0), from = (Number(h) % 12) * 60 + Number(m.slice(1)) + (/pm/i.test(half) ? 720 : 0), to = from + long;
      return Number(h) < 1 || Number(h) > 12 || !long || to >= 1440 ? all : `${h}${m} ${half}-${Math.floor(to / 60) % 12 || 12}:${String(to % 60).padStart(2, '0')} ${to < 720 ? 'am' : 'pm'}`; })
    // "4 pm to 5:30": the end is the next such hour.
    .replace(/(?<![\d:.])(\d{1,2})((?:[:.][0-5]\d)?)\s*(am|pm)\s*(?:-|to)\s*(\d{1,2})((?:[:.][0-5]\d)?)(?![\d:.]|\s*(?:am|pm|baje|o\s?['’]?\s?clock|years?|yrs?|yr|kids|children)\b)/gi, (all, h: string, m: string, half: string, h2: string, m2: string) => {
      const a = (Number(h) % 12) * 60 + Number(m.slice(1)), b = (Number(h2) % 12) * 60 + Number(m2.slice(1)); if (Number(h2) < 1 || Number(h2) > 12 || (b <= a && /pm/i.test(half))) return all;
      return `${h}${m} ${half}-${h2}${m2} ${b > a ? half : 'pm'}`; });
}
const HOUR = '(\\d{1,2})((?:[:.][0-5]\\d)?)', UNTIL = `(?:\\s*(?:baje\\s+)?(?:-|to)\\s*(\\d{1,2}(?:[:.][0-5]\\d)?))?`, CLOCK = "(?:baje|o\\s?['’]?\\s?clock)";
function partOfDay(text: string): string {
  for (const { words, half, hours } of PARTS) {
    const say = (all: string, h: string, m: string, to?: string) => hours.includes(Number(h)) && (!to || hours.includes(Number(to.split(/[:.]/)[0])) || (half === 'am' && /^12\b/.test(to)))
      ? to ? `${h}${m} ${half}-${to} ${half === 'am' && /^12\b/.test(to) ? 'pm' : half}` : `${h}${m} ${half}` : all;
    text = text.replace(new RegExp(`\\b(?:${words})\\s+(?:ko\\s+|ke\\s+|mein\\s+|at\\s+)?${HOUR}${UNTIL}\\s*${CLOCK}(?![\\p{L}])`, 'giu'), say)
      .replace(new RegExp(`\\b(?:${words})\\s+(?:ko\\s+|at\\s+)?(\\d{1,2})([:.][0-5]\\d)(?!\\s*(?:am|pm|baje|-|to\\b|\\d))`, 'giu'), (all, h: string, m: string) => say(all, h, m)) // "shaam 5:30"
      .replace(new RegExp(`(?<![\\d:.])${HOUR}${UNTIL}\\s*(?:${CLOCK}\\s*(?:in\\s+the\\s+|ko\\s+)?|in\\s+the\\s+)(?:${words})\\b`, 'giu'), say);
  }
  return text;
}
/** Days left out, however it is said, as "except": "every day but Sunday", "but not on Wednesday", "Sunday ko chhodkar". */
function leftOut(text: string): string {
  const list = `${DAY}(?:\\s*(?:,|and|aur|&)\\s*${DAY})*`;
  return text.replace(/\bevery\s+week(?:\s+on)?\b/gi, ' ').replace(/\bexcept\s+(?:on\s+)?(?:(?:public|national)\s+)?holidays\b/gi, ' ').replace(/\b(?:once|twice|thrice|(?:two|three|four|five|six|\d)\s+times)\s+(?:a|per)\s+week\b/gi, ' ')
    .replace(new RegExp(`(${DAY})\\s+(?:through|thru|till|until|up\\s?to)\\s+(?=${DAY})`, 'gi'), '$1 to ').replace(/\b(?:weekends|every\s+weekend)\b/gi, 'saturday and sunday').replace(/\b(?:weekdays|every\s+weekday)\b/gi, 'monday to friday')
    .replace(new RegExp(`\\b(${list})\\s+(?:ko\\s+)?(?:chh?od\\s?kar|chh?odke|ke\\s+(?:alawa|siva|sivay))\\b`, 'gi'), 'except $1')
    .replace(new RegExp(`\\b(?:without|leaving(?:\\s+out)?|leave(?:\\s+out)?|skip(?:ping)?|omit(?:ting)?|save|minus|barring|besides|not\\s+including)\\s+(?:on\\s+)?(?=${DAY})`, 'gi'), 'except ')
    .replace(new RegExp(`(?:\\b(?:but|and|aur)\\s+)?\\bnot\\s+(?:on\\s+)?(?=${DAY})`, 'gi'), 'except ')
    .replace(new RegExp(`\\b(every\\s?day|daily|roz|har\\s+din|(?:to|-)\\s*${DAY})\\s*,?\\s+but\\s+(?:on\\s+)?(?=${DAY})`, 'gi'), '$1 except ')
    // "every day at 6 pm but Sunday at 10 am": that day has its own hour, and not the other one.
    .replace(new RegExp(`\\bbut\\s+(?:on\\s+)?(${list})(?=\\s*(?:at\\s+)?\\d)`, 'gi'), 'except $1 phir $1');
}
/** "Craft on Monday, no sorry, Tuesday": the day before the correction was not meant. After a list of days it is not clear which of them; then nothing is changed. */
const NOT_THAT = new RegExp(`(?<!\\b(?:except|not)\\s+(?:on\\s+)?|${DAY}\\s*(?:,|and|aur|&)?\\s*)\\b${DAY}[\\s,]*(?:(?:oh|no|nahin?|actually)\\b[\\s,]*)*(?:sorry|i\\s+mean)\\b[\\s,]*(?:on\\s+)?(?=${DAY})`, 'gi');
/** "Teens football same days 6 pm": the days of the class before, put in its place. Not plainly there ("daily", "except Sunday", the first class): the words are only taken out, and the coach is asked. */
const SAME_DAYS = /\b(?:the\s+)?(?:same|unhi|unhin|usi)\s+(?:days?|dino?n?)\b(?=\s*(?:$|[,.;|\n\d]|(?:at|ko|from|and|aur|but|in)\b))/gi, DAYS_SAID = new RegExp(`${DAY}(?:\\s*(?:,|and\\b|aur\\b|&|-|to\\b)?\\s*(?:on\\s+)?${DAY})*`, 'gi');
function sameDays(text: string): string {
  const said = [...text.matchAll(DAYS_SAID)];
  return text.replace(SAME_DAYS, (_all, at: number) => {
    const last = said.filter(d => d.index < at).pop(), end = last ? last.index + last[0].length : 0;
    return last && !/\b(?:except|every\s?day|daily|roz\w*|har\s+\w+|all|weekday|weekend)\b/i.test(`${text.slice(Math.max(0, last.index - 20), last.index)}|${text.slice(end, at)}`) ? last[0] : '';
  });
}
/** "4 pm sorry 5 pm", "Monday 4 pm, I mean Tuesday 5 pm": the hour before the correction was not meant, nor its day when another is said. After a list of days it is not clear which of them; then those words stay. */
const AN_HOUR = '\\d{1,2}(?:[:.][0-5]\\d)?\\s*(?:am|pm)', HOURS_SAID = `(?:\\d{1,2}(?:[:.][0-5]\\d)?\\s*(?:am|pm)?\\s*(?:-|to)\\s*)?${AN_HOUR}`, I_MEAN = '[\\s,]*(?:(?:oh|no|nahin?|actually)\\b[\\s,]*)*(?:sorry|i\\s+mean)\\b[\\s,]*';
const NOT_THAT_HOUR = new RegExp(`(?<![\\d:.])${HOURS_SAID}${I_MEAN}(?:at\\s+|from\\s+)?(?=${HOURS_SAID}\\b)`, 'gi');
const NOT_THAT_DAY_HOUR = new RegExp(`(?<!\\b(?:except|not)\\s+(?:on\\s+)?|${DAY}\\s*(?:,|and|aur|&|-|to)?\\s*)\\b${DAY}\\s*(?:at\\s+|from\\s+)?${HOURS_SAID}${I_MEAN}(?:on\\s+)?(?=${DAY}\\s*(?:at\\s+|from\\s+)?${HOURS_SAID}\\b)`, 'gi');
/** "4 pm in the community hall" is a place, as "at the community hall"; "4 pm in the evening" says the hour once more. "Art in the Park" is a name. */
const PART_AGAIN = new RegExp(`\\b(am|pm)\\s+in\\s+the\\s+(?:${PARTS.map(p => p.words).join('|')})\\b`, 'gi'), IN_THE = new RegExp(`(\\b(?:am|pm)|\\b${DAY})\\s+in\\s+the\\s+(?!(?:${PARTS.map(p => p.words).join('|')})\\b)(?=\\p{L})`, 'giu');
export function plainWords(text: string): string {
  let out = hindiLetters(text).replace(/[\u2012-\u2015]/g, '-')
    // "4 p.m. Advanced" ends a sentence as well as an abbreviation: keep that full stop. "4 p.m. and" and "4 p.m. on" do not end one.
    .replace(/\b([apAP])\s?\.\s?[mM]\.(?=\s+(\p{L}+))/gu, (_all, a: string, next: string) => `${a}m${/^\p{Lu}/u.test(next) && !/^(?:am|pm|on)$/i.test(next) ? '. ' : ''}`)
    .replace(/\b([ap])\s?\.\s?m\b\.?(?!\.)/gi, '$1m');
  out = partsOfAnHour(out);
  out = out.replace(new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})\\b(?=\\s*(?:am|pm|baje|o\\s?['’]?\\s?clock)\\b)`, 'gi'), n => String(NUMBERS[n.toLowerCase()]));
  for (const [word, day] of HINDI_DAYS) out = out.replace(word, day);
  // "I have two classes, beginners at …" counts them; it names none.
  out = out.replace(/(?<![\d:.])\b(?:two|three|four|five|six|\d)\s+(?:classes|batches)\b/gi, ' ');
  // "Monday se Friday", "4 se 5 pm", "between 4 and 5 pm" are one range; "4 and 6 pm" is two hours.
  out = out.replace(/(day|\d|am|pm|baje)\s+se\s+(?=\d|(?:mon|tues?|wed|thu|fri|sat|sun)\w*)/gi, '$1 to ')
    .replace(/\bbetween\s+(\d{1,2}(?:[:.][0-5]\d)?\s*(?:am|pm)?)\s*(?:and|aur|&)\s*(?=\d)/gi, '$1-');
  out = leftOut(out);
  return sameDays(partOfDay(out.replace(NOT_THAT, ''))).replace(NOT_THAT_DAY_HOUR, '').replace(NOT_THAT_HOUR, '').replace(PART_AGAIN, '$1').replace(IN_THE, '$1 at the ').replace(BESIDE_TIME, '').replace(/(?<![\d:.])(\d{1,2}(?:[:.][0-5]\d)?)\s*(and|aur|&)\s*(?=\d{1,2}(?:[:.][0-5]\d)?\s*(am|pm)\b)/gi, '$1 $3 $2 ');
}
