// V6 W2: the coach's week as plain data. Pure: what was said, typed, photographed or picked becomes sittings; sittings become classes.
// V6-R-12: coaches see classes, not sessions. Nothing is guessed: without a day and a clear time there is no class.
import type { WeekFrom } from '../coachType';
import { DAYS, type Day } from './days';
import { createLibrary } from '../../library';
import { CLASS_WORDS } from '../../shared/classWords';
import { asWritten } from './hindiLetters';
import { plainWords } from './spoken';

export { DAYS, type Day };
/** One sitting a week. start and end are 24-hour HH:MM. */
export type Sitting = { day: Day; start: string; end: string; name: string; /** Where, when the coach said so ('at Kothrud'). */ place?: string; /** How the coach gave it (V6-R-57). */ way?: WeekFrom; /** New to the coach and begun by a save that has not told of it: it is told of once, when its last week is there. */ owed?: true };
export type ClassRow = { key: string; name: string; start: string; end: string; days: Day[]; place?: string };

export const CLASS_MINUTES = 60, NAME_MAX = 100, PLACE_MAX = 60;
/** What V6 calls a class that was given no name. */
export const DEFAULT_NAME = createLibrary({ subject: 'drawing', subjectName: '' }).text('b_schedule.my-class');
const DAY_WORD = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat|sun)s?';
const DAY_RANGE = new RegExp(`\\b(${DAY_WORD})\\b\\s*(?:-|to)\\s*\\b(${DAY_WORD})\\b`, 'gi');
const ONE_DAY = new RegExp(`\\b${DAY_WORD}\\b`, 'gi');
const JOIN = '(?:and|aur|plus|&)';
/** "Monday and Wednesday": the word between two days belongs to neither the days nor the name. */
const DAY_LIST = new RegExp(`\\b(${DAY_WORD})\\s*,?\\s*${JOIN}\\s*(?:(?:on|every)\\s+)?(?=${DAY_WORD}\\b)`, 'gi');
/** "at 4 pm on Monday, Wednesday and Friday": the days of one list, up to where the list ends. */
const DAY_COMMA = new RegExp(`\\b(${DAY_WORD})\\s*,\\s*(?=${DAY_WORD}\\s*(?:,|$|${JOIN}\\s))`, 'gi');
const dayOf = (word: string): Day => DAYS.find(d => word.toLowerCase().startsWith(d.toLowerCase()))!;
const T = '(\\d{1,2})(?:[:.]([0-5]\\d))?';
const RANGE = new RegExp(`(?<![\\d:.])${T}\\s*(am|pm)?\\s*(?:-|to)\\s*${T}\\s*(am|pm)\\b`, 'i');
const SINGLE = new RegExp(`(?<![\\d:.])${T}\\s*(am|pm)\\b`, 'i');
// Without am or pm only an unmistakably 24-hour time counts: 13:00 to 23:59, or written with a leading zero.
const CLOCK = /(?<![\d:.])(1[3-9]|2[0-3]|0\d):([0-5]\d)(?![\d:]|\s*(?:am|pm))/i;
const CLOCK_RANGE = /(?<![\d:.])(1[3-9]|2[0-3]|0\d):([0-5]\d)\s*(?:-|to)\s*([01]\d|2[0-3]):([0-5]\d)(?!\d)/i;
const FILLER = new Set(['at', 'on', 'every', 'from', 'and', 'i', 'we', 'teach', 'also', 'then', 'class', 'classes', 'the', 'is', 'are', 'have', 'my', 'our', 'a', 'for', 'both', 'aur', 'phir', 'plus', '&', 'ko', 'ka', 'ki', 'ke', 'hai', 'hain', 'se', 'tak', 'baje', 'an', 'or', 'but', 'while', 'come', 'comes', 'meet', 'meets', 'mera', 'meri', 'only', 'का', 'की', 'के', 'है', 'हैं', 'में', 'मैं', 'मेरा', 'मेरी', 'हूँ', 'हूं', 'सिखाती', 'सिखाता', 'hoon', 'hun', 'sikhati', 'sikhata', 'क्लास', 'कक्षा', 'shaam', 'subah', 'dopahar']);

/** "Batch A" and "Batch I" end in a letter, not in a filler (QA-DEF-14404). */
const fillsEnd = (word: string) => FILLER.has(word.toLowerCase()) && !/^[ai]$/i.test(word);

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const minutes = (h: string, m: string | undefined, half: string): number | null => {
  const hour = Number(h); if (hour < 1 || hour > 12) return null;
  return ((hour % 12) + (half.toLowerCase() === 'pm' ? 12 : 0)) * 60 + Number(m ?? 0);
};

type Time = { from: number; to: number; match: string; at: number };
/** The first time in the text; what looks like one and cannot be (13 pm) is null and counts as unread. */
function readTime(text: string): Time | null {
  const first = ([[RANGE, rangeOf], [CLOCK_RANGE, clocksOf], [SINGLE, singleOf], [CLOCK, clockOf]] as const).map(([re, read]) => ({ m: re.exec(text), read })).filter(x => x.m)
    .reduce<{ m: RegExpExecArray; read: (m: RegExpExecArray) => Pick<Time, 'from' | 'to'> | null } | null>((best, x) => (!best || x.m!.index < best.m.index ? { m: x.m!, read: x.read } : best), null);
  const time = first?.read(first.m); return time ? { ...time, match: first!.m[0], at: first!.m.index } : null;
}
function rangeOf([, h1, m1, half1, h2, m2, half2]: RegExpExecArray) {
  const to = minutes(h2, m2, half2); let from = minutes(h1, m1, half1 || half2);
  if (from !== null && to !== null && from >= to && !half1) from = minutes(h1, m1, half2.toLowerCase() === 'pm' ? 'am' : 'pm');
  return from === null || to === null ? null : { from, to };
}
const clocksOf = (m: RegExpExecArray) => ({ from: Number(m[1]) * 60 + Number(m[2]), to: Number(m[3]) * 60 + Number(m[4]) });
const singleOf = (m: RegExpExecArray) => { const from = minutes(m[1], m[2], m[3]); return from === null ? null : { from, to: from + CLASS_MINUTES }; };
const clockOf = (m: RegExpExecArray) => { const from = Number(m[1]) * 60 + Number(m[2]); return { from, to: from + CLASS_MINUTES }; };
const usable = (t: Time | null): t is Time => !!t && t.to > t.from && t.to < 24 * 60;

/** Stands where a day or an hour was taken out, so that its own small words go with it: "Beginners on _ at _". */
const GAP = ' \u0001 ';
/** "Monday to Saturday except Wednesday": the days left out. */
const EXCEPT = new RegExp(`\\b(?:except|excluding|apart from|other than)\\s+(?:for\\s+|on\\s+)?${DAY_WORD}\\b(?:\\s*(?:,|-|to\\b|${JOIN})?\\s*${DAY_WORD}\\b(?!\\s*(?:at\\s+)?\\d))*`, 'gi'); // "and Saturday 10 am" starts another class
/** All seven days, unless a day is named beside it ("Daily drawing Mon 4 pm"). One "weekday" or "weekend" describes a batch and stays in its name. */
const EVERY = /\b(?:every\s?day|daily|all\s+(?:7\s+|seven\s+)?days|(?:7|seven)\s+days\s+a\s+week|roz(?:a+na)?|har\s+(?:din|roz))\b/gi;
/** "Sunday School on Sunday": the first day is part of the name, so it gets a sign that no day has, and className takes it away again. Only where the same day is said once more; "Sunday School" is one always, on a Sunday when no day is said beside it. */
const HOURS = '(?:\\s*(?:at\\s+|from\\s+)?\\d[\\d:.]*\\s*(?:am|pm)?(?:\\s*(?:-|to)\\s*\\d[\\d:.]*\\s*(?:am|pm)?)?)?', IN_NAME = '\u2060';
const NAMED_DAY = new RegExp(`\\b(${DAY_WORD})((?:\\s+(?!(?:${DAY_WORD}|on|every|at|from|to|and|aur|plus|but|except|not|no|off|morning|afternoon|evening|night)\\b)\\p{L}+){1,3}${HOURS}\\s+(?:on|every)\\s+\\1s?\\b)`, 'giu');
const SCHOOL = new RegExp(`\\b(sunday\\s+(?:school|स्कूल))(?![\\p{L}])(${HOURS}\\s*(?:(?:on|every)\\s+)?${DAY_WORD}\\b)?`, 'giu');
const inName = (day: string) => day[0] + IN_NAME + day.slice(1);
const dayInName = (text: string) => text.replace(SCHOOL, (_all, name: string, day?: string) => `${inName(name)}${day ?? ' on Sunday '}`).replace(NAMED_DAY, (_all, day: string, rest: string) => inName(day) + rest);
/** What is left is a name, a place or nothing. "with Meera" beside the day or hour is a remark, not part of a name. */
const tidy = (rest: string) => rest.replace(/(?:\b(?:at|on|every|from)\s+)+(?=\u0001)/gi, '').replace(REMARK, ' \u0001 $1 ').replace(/\u0001/g, ' ');
const REMARK = /(?:^(?=[^\u0001]*\u0001)|\u0001(\s*at\s+\S+)?)\s*with\b[^\u0001]*/gi;
function rangeOfDays(found: Set<Day>, a: string, b: string) { for (let i = DAYS.indexOf(dayOf(a)); ; i = (i + 1) % 7) { found.add(DAYS[i]); if (DAYS[i] === dayOf(b)) break; } }
/** `wide`: days said as "every day" or "Monday to Friday", not by their own name. `out`: days left out. */
type Said = { days: Day[]; rest: string; wide: Day[]; out: Day[]; remark: boolean; /** All that is no day. */ raw: string; /** A day named beside "every day" or inside "Monday to Friday": the word between them was not known. */ odd?: string };
function readDays(text: string): Said {
  const named = new Set<Day>(), wide = new Set<Day>(), out = new Set<Day>();
  let rest = text.replace(EXCEPT, m => { m.replace(DAY_RANGE, (_m, a: string, b: string) => { rangeOfDays(out, a, b); return ' '; }).replace(ONE_DAY, d => { out.add(dayOf(d)); return ' '; }); return ' '; })
    .replace(DAY_LIST, '$1 ').replace(DAY_RANGE, (_m, a: string, b: string) => { rangeOfDays(wide, a, b); return GAP; }).replace(ONE_DAY, m => { named.add(dayOf(m)); return GAP; });
  const inside = text.replace(EXCEPT, ' ').replace(DAY_RANGE, ' ').match(ONE_DAY)?.find(d => wide.has(dayOf(d)) || rest.search(EVERY) >= 0);
  if (!named.size && !wide.size) {
    rest = rest.replace(EVERY, () => { DAYS.forEach(d => wide.add(d)); return GAP; });
    const only = wide.size ? null : /\b(weekday|weekend)\b/i.exec(rest); if (only) { if (/day/i.test(only[1])) rangeOfDays(wide, 'mon', 'fri'); else rangeOfDays(wide, 'sat', 'sun'); }
  }
  return { days: DAYS.filter(d => (named.has(d) || wide.has(d)) && !out.has(d)), wide: DAYS.filter(d => wide.has(d) && !named.has(d)), out: [...out], remark: rest.search(REMARK) >= 0, rest: tidy(rest), raw: rest, ...(inside ? { odd: inside } : {}) };
}
const wordsOf = (text: string) => text.split(/\s+/).map(w => w === '&' ? w : w.replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{N}\p{M})+]+$/gu, '')).filter(Boolean);
const big = (s: string) => s[0].toUpperCase() + s.slice(1);
// After "at" these speak of a time or a level, not of a place; the second list ends a place.
const NO_PLACE = /^(?:\d+|about|around|approx(?:imately)?|noon|night|midnight|lunch(?:time)?|morning|evening|afternoon|dawn|dusk|sunrise|sunset|once|first|last|least|most|all|half|quarter|times?|beginners?|intermediate|advanced|play|work|o['’]?clock)$/i;
const AFTER_PLACE = new Set(['on', 'every', 'from', 'and', 'for', 'with', 'then', 'also']);
/** "Riya’s home in Kothrud", "my student Riya home", "the home of Riya", "the house of Riya" (but not "House of Dance"): wherever it stands, before "home" may be a child's name, so only "Home" is kept (QA-DEF-15017). Ordinary words before "home" are no name, and an "old age home" is nobody's; "house", "flat" and "place" without an apostrophe are names of buildings. The same line stands in supabase/functions/week-read/check.ts. */
export const SOMEONES_HOME = /['’]s?\s+(?:home|house|flat|place|apartment|residence|bungalow|villa)(?!\p{L})|(?<!\p{L})(?:homes?|flats?)\s+of\s|(?<!\p{L})(?:houses?|places?|apartments?|residence|bungalow|villa)\s+of\s+(?!(?:the\s+|fine\s+|performing\s+)?(?:dance|dancing|music|arts?|craft|crafts|yoga|chess|learning|knowledge|books|sports?|fitness|martial|colou?rs|worship|prayer|god)(?!\p{L}))|(?<!\S)(?!(?:my|our|your|his|her|their|the|a|an|own|old|new|second|small|big|tutor|teacher|coach|student|students|parent|child|kid|friend|family)\s)\S+\s+(?:\S+\s+)*?(?<!(?<!\S)(?:age|aged|care|nursing|rest|retirement|children|kids|boys|girls|senior|seniors|citizens|community|society|club|foster)\s+)home(?!\p{L})/iu;
const HOME_WORD = /^(?:home|house|flat|place|apartment|residence|bungalow|villa)$/i, A_HALL = new Set(['school', 'academy', 'studio', 'club', 'gym', 'theatre', 'theater', 'home']);
/** Words that say a class and nothing else: "Drawing beginners", not "Kothrud", "Mira" or the "School" of "Happy Home School". */
const saysClass = (words: string[]) => words.length > 0 && words.every(w => CLASS_WORDS.includes(w.toLowerCase()) && !A_HALL.has(w.toLowerCase()));
// "at Riya and Om’s home", "the home of Riya and Om": one home of two children. "And" also parts two classes, so the second name would become a class and the first a place; one of them is enough to say whose home it is, and that is left out later.
const NAME_WORD = `(?!(?:at|on|every|from|for|with|then|also|and|or|aur|in|near|by|my|our|am|pm|baje|${DAY_WORD})(?!\\p{L}))\\p{L}[\\p{L}\\p{M}'’.-]*`, NAME_SAID = `(?:(?:my|our|his|her|their|the)\\s+)?${NAME_WORD}(?:\\s+${NAME_WORD}){0,2}`, JOINS = '(?:\\s+(?:and|or|with|aur)\\s+|\\s*&\\s*)', HOMES = '(?:homes?|houses?|flats?|places?|apartments?|residence|bungalow|villa)';
const BEFORE_HOME = new RegExp(`(?<!\\p{L})(at\\s+(?:the\\s+)?)((?:${NAME_SAID}(?:\\s*,\\s*|${JOINS})){0,5}?${NAME_SAID}\\s*,?${JOINS})(${NAME_SAID}\\s+${HOMES})(?!\\p{L})`, 'giu');
const AFTER_HOME = new RegExp(`(?<!\\p{L})(${HOMES}\\s+of\\s+${NAME_SAID}?)((?:(?:\\s*,\\s*|${JOINS})${NAME_WORD}(?:\\s+${NAME_WORD})?){0,5}?${JOINS}${NAME_WORD}(?:\\s+${NAME_WORD})?)(?=\\s*(?:$|[.;\\n]|&)|\\s+(?:and|in|near)\\s|(\\s*,|\\s+(?:on|every|from|${DAY_WORD}(?!\\p{L}))))`, 'giu');
/** "Rose and Lily Hall", "Little Stars and Big Dreams Hall in Baner": one place (QA-DEF-15023). A day or an hour after it may belong to a class called "Happy Hands Studio", unless no hour was said yet. */
const HALLS = '(?:hall|school|academy|studio|cent(?:re|er)|club|gym|theat(?:re|er)|institute|college)', PLACE_AND = new RegExp(`(?<!\\p{L})(at\\s+(${NAME_SAID})\\s+)and(\\s+(${NAME_WORD}(?:\\s+${NAME_WORD}){0,2}?)\\s+${HALLS})(?=\\s*(?:$|[.;,\\n])|\\s+(?:in|near)\\s|(\\s+(?:at|on|every|from|\\d|${DAY_WORD}(?!\\p{L}))))`, 'giu'), /** Beside a name they say no class: "Little Stars". */ SIZE = /(?<!\p{L})(?:little|big|stars)(?!\p{L})/giu, IS_HALL = new RegExp(`(?<!\\p{L})${HALLS}$`, 'iu');
const SMALL = new Set(['and', 'or', 'with', 'the', 'of', 'my', 'student']);
const aClass = (words: string) => wordsOf(words).some(w => !HOME_WORD.test(w) && CLASS_WORDS.includes(w.toLowerCase()) && !SMALL.has(w.toLowerCase()));
function oneHome(text: string): string {
  return text.replace(BEFORE_HOME, (all, at: string, others: string, last: string) => (SOMEONES_HOME.test(last) && !aClass(`${others} ${last}`) ? `${at}${last}` : all))
    // A day after the names may belong to a class of its own ("the home of Riya and Sketchers on Tuesday"), unless no hour was said yet.
    .replace(AFTER_HOME, (all, home: string, others: string, day: string | undefined, from: number) => (SOMEONES_HOME.test(home) && !aClass(others) && !(day && readTime(text.slice(0, from))) ? home : all));
}
/** Its "and" is marked, so that it neither parts two classes nor ends the place. */
const onePlace = (text: string) => text.replace(PLACE_AND, (all, before: string, first: string, after: string, second: string, more: string | undefined, from: number) => (aClass(first.replace(SIZE, '')) || aClass(second.replace(SIZE, '')) || IS_HALL.test(first) || (more && readTime(text.slice(0, from))) ? all : `${before}a${IN_NAME}nd${after}`));
/** "Beginners at Kothrud": the class, and where it is. V6 has no field for a place, so it is taken from the coach's words and never guessed. A name before "home" is left out: it may be a child's. */
function placed(rest: string, /** The class is named elsewhere: all after "at" is the place. */ only = false): { name: string; place?: string } {
  const words = wordsOf(rest.replace(/@/g, ' at '));
  while (words.length && fillsEnd(words[words.length - 1])) words.pop();
  const at = words.map(w => w.toLowerCase()).lastIndexOf('at'), before = words.slice(0, Math.max(at, 0)), after = words.slice(at + 1), stop = after.findIndex(w => AFTER_PLACE.has(w.toLowerCase()));
  const where = stop < 0 ? after : after.slice(0, stop), named = before.some(w => !FILLER.has(w.toLowerCase()));
  if (/^the$/i.test(where[0] ?? '')) where.shift();
  // "at Kothrud Beginners": where the place ends is not clear, so all of it stays the name.
  if (at < 0 || !where.length || NO_PLACE.test(where[0])) return { name: className(rest) };
  // The apostrophe at the end of "grandparents’" was taken off with the signs around a word; here it says whose home it is.
  const whose = wordsOf(rest.replace(/@/g, ' at ').replace(/(s)['’](?=\s)/gi, '$1’s')).slice(words.length - after.length, words.length).join(' ');
  if (SOMEONES_HOME.test(where.join(' ')) || (stop < 0 && SOMEONES_HOME.test(whose))) {
    // "at Riya’s home Beginners": no class is named before, so what follows the last word for a home names it, when it says a class. Anything else may be a name and is left out.
    const tail = only || named ? [] : where.slice(where.reduce((last, w, n) => (HOME_WORD.test(w) ? n : last), -1) + 1);
    return { name: className([...before, ...(saysClass(tail) ? tail : []), ...(stop < 0 ? [] : after.slice(stop))].join(' ')), place: 'Home' };
  }
  if (!only && !named && where.length > 1) return { name: className(rest) };
  const place = where.join(' ').replaceAll(IN_NAME, '').slice(0, PLACE_MAX).trim();
  return { name: className([...before, ...(stop < 0 ? [] : after.slice(stop))].join(' ')), place: big(place) };
}
function className(rest: string): string {
  const words = wordsOf(rest.replace(/^.*\b(?:i|we)\s+(?:teach|have|take|run)\b/i, ' ')); // "My name is Vikram and I teach beginners"
  // "Class 5" and "Class A" are names (QA-DEF-14465).
  while (words.length && FILLER.has(words[0].toLowerCase()) && !(/^every$/i.test(words[0]) && words[1] && !FILLER.has(words[1].toLowerCase())) && !(/^(?:class|क्लास|कक्षा)$/i.test(words[0]) && /^(?:[\d०-९]{1,2}(?:st|nd|rd|th)?|[a-h]|i{2,3}|iv|vi{0,3}|ix|xi{0,2})$/i.test(words[1] ?? ''))) words.shift();
  while (words.length && fillsEnd(words[words.length - 1]) && !/^\d{1,2}(?:st|nd|rd|th)$/i.test(words[words.length - 2] ?? '')) words.pop();
  const said = words.join(' ').replaceAll(IN_NAME, ''), name = (/[\u0900-\u097F]/.test(said) ? asWritten(said) : said).slice(0, NAME_MAX).trim();
  return name ? big(name) : DEFAULT_NAME;
}
// One line or sentence may hold several classes, split by commas. A piece without a time belongs to its neighbour:
// days waiting for their time ("Mon, Wed 4pm") or a name after it ("Tue 5pm, Sketching").
// A day the coach does not teach: only such words, or a "no" before them. It is no class, and joins none.
const OFF = new Set(['off', 'holiday', 'holidays', 'closed', 'rest', 'free', 'leave', 'break', 'day', 'days', 'weekly', 'it', "it's", 'im', "i'm", 'am', 'not', 'no', 'none', 'nothing', 'chhutti', 'chutti', 'band', 'nahin', 'nahi', 'skip', 'skipped', 'excluded', 'included']);
const NEVER = /\b(?:no|not|don['’]?t|doesn['’]?t|never|except|without)\b/i;
const dayOff = (rest: string) => { const words = wordsOf(rest).map(w => w.toLowerCase().replace(/’/g, "'")).filter(w => !FILLER.has(w)); return NEVER.test(rest) || (words.length > 0 && words.every(w => OFF.has(w))); };
/** An hour without am or pm after a day or "at" ("Monday 4"): not a name, and not a time that can be read. */
const BARE_HOUR = new RegExp(`(\\b${DAY_WORD}|\\bat|\\bko|^)\\s+\\d{1,2}(?:[:.][0-5]\\d)?\\s*(?:baje|o\\s?['’]?\\s?clock)?\\s*$`, 'i');
/** An hour said without am or pm, wherever it stands: "6 baje", "10:00". */
const UNREAD_HOUR = /(?<![\d:.])\d{1,2}(?:[:.][0-5]\d)?\s*(?:baje|o\s?['’]?\s?clock)|(?<![\d:.])\d{1,2}:[0-5]\d(?!\d|\s*(?:am|pm))/i;
/** Words that speak of a day or an hour and were not read. They are asked about, never dropped: the day or the hour may be another one. */
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)', DATE = '(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?';
/** "Mahine ke pehle Ravivar", "पहले रविवार": the first of the month, as "first Sunday". */
const HINDI_NTH = '(?:(?:har\\s+|हर\\s+)?(?:mahin[ae]|महीने|महिने)\\s+(?:k[aei]|mein|के|का|की|में)\\s+)?(?:(?:p[ae]hl|d[ou]+sr|t[ei]+sr|chauth)[aei]|a+khi*ri|पहल[ाेी]|दूसर[ाेी]|तीसर[ाेी]|चौथ[ाेी]|आख़?िरी|अंतिम)(?=\\s*\\u0001)';
/** "for two hours", "90 minutes": how long it is. "Happy Hours" and "Five Minutes Yoga" are names. */
const HOW_LONG = '\\bfor\\s+(?:(?:about|half|an?|one|two|three|four|five|six|ten|fifteen|twenty|thirty|forty|sixty|ninety|\\d+(?:\\.5)?)\\s+)+(?:minutes?|mins|hours?|hrs?)\\b|(?<![\\d:.])\\d+(?:\\.5)?\\s*(?:minutes?|mins|hours?|hrs?)\\b';
const UNKNOWN = new RegExp(`${HINDI_NTH}|\\b(?:from|since|starting|beginning)\\s+(?:(?:from|on|in|the)\\s+)*${DATE}${MONTH}(?![\\p{L}])|${DATE}${MONTH}\\s+se\\b|\\bmahin[ae]\\b|महीन[ाे]|\\bhalf\\s+(?:past\\b|\\d{1,2}\\b)|\\bquarter\\s+(?:past|to)\\b|\\b(?:sa+(?:dh|rh)e|saa+de|paune|dedh|dhai|midday|midnight|alternate|every\\s+(?:other|second|third|fourth)|fortnight(?:ly)?|bi-?weekly|monthly|months?|weeks?(?!\\s+\\d)|tomorrow|today|tonight|except|excluding|till|until|onwards?)\\b|${HOW_LONG}|\\b(?:first|second|third|fourth|last|1st|2nd|3rd|4th|around|about|approx(?:imately)?|roughly|nearly|almost|after|before)(?=\\s*\\u0001)|${UNREAD_HOUR.source}`, 'iu');
const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
function letters(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
/** "Wedensday", "somvaarr": meant as a day, and not one that is known. */
const likeADay = (w: string) => !w.includes(IN_NAME) && (/(?:[dn]ay|dey)$/i.test(w) && w.length > 4 && DAY_NAMES.some(d => letters(w.toLowerCase(), d) <= 2)) || /\p{L}(?:v|w)a+r$/iu.test(w) && /a{2}r$/i.test(w) || (/वार$/.test(w) && w !== 'परिवार');
const unknownIn = (raw: string): string | undefined => UNKNOWN.exec(raw)?.[0].replace(/\s+/g, ' ').trim() || wordsOf(raw).find(likeADay);
/** What a piece names, its time left out. */
function about(piece: string): { name: string; days: Day[]; wide: Day[]; out: Day[]; off: boolean; /** Only where it is follows the day and the hour: "Thursday 4 pm at City Club". */ where: boolean } {
  const time = readTime(piece), { days, rest, wide, out } = readDays((time ? piece.replace(time.match, GAP) : piece.replace(UNREAD_HOUR, ' ')).replace(BARE_HOUR, '$1 ')), { name } = placed(rest);
  return { name: name === DEFAULT_NAME ? '' : name, days, wide, out, off: dayOff(rest), where: AT_FIRST.test(rest) };
}
const AT_FIRST = /^\s*(?:at\s|@)/i;
/** Is the class named before its day and its hour? */
const namedFirst = (piece: string) => { const at = [piece.search(A_DAY), readTime(piece)?.at ?? -1].filter(i => i >= 0); return !!at.length && !!about(piece.slice(0, Math.min(...at))).name; };
/** Nothing but a day, an hour and where it is, beside words that name the class: that is no name (QA-DEF-14993). */
const onlyPlace = (rest: string) => AT_FIRST.test(rest) && !!placed(rest, true).place;
// QA-DEF-14402: "beginners on Monday at 4 pm and advanced on Saturday at 10 am" is two classes, "Monday and Wednesday" and "Art and Craft" are not.
const JOINER = /\s*(?:\b(?:(?:and|aur)(?:\s+(?:then|also|phir))?|then|phir|plus|also|but|while|or)\b|&|\s\+(?=\s))\s*/gi;
const ENDS_IN_DAY = new RegExp(`\\b${DAY_WORD}\\s*$`, 'i'), A_DAY = new RegExp(`\\b${DAY_WORD}\\b`, 'i');
const cutAt = (text: string, at: number) => [text.slice(0, at), text.slice(at)] as const;
/** Is there a name after the last day or time said? */
function endsInName(text: string): boolean { let rest = text; for (let t = readTime(rest); t; t = readTime(rest)) rest = rest.slice(t.at + t.match.length); return !!about(rest.split(new RegExp(`\\b${DAY_WORD}\\b`, 'gi')).pop()!).name; }
/** Words beside a day or an hour that name no class of their own: "Monday and Wednesday evening batch". */
const PLAIN = new Set(['morning', 'mornings', 'afternoon', 'afternoons', 'evening', 'evenings', 'night', 'batch', 'batches', 'group', 'session', 'sessions', 'slot', 'time', 'timing']);
const ownName = (text: string) => { const { name } = about(text); return wordsOf(name).every(w => PLAIN.has(w.toLowerCase()) || FILLER.has(w.toLowerCase())) ? '' : name; };
/** Do the words after "and" start another class? */
function another(before: string, after: string): boolean {
  const a = { ...about(before), name: ownName(before) }, b = { ...about(after), name: ownName(after) }, timed = !!readTime(before);
  if (!timed && b.off && b.days.length && a.wide.length) return true; // "Monday to Saturday and Sunday off"
  if (!timed) return a.days.length > 0 && b.days.length > 0 && ((!!a.name && !!b.name && !b.where && nameKey(a.name) !== nameKey(b.name)) || BARE_HOUR.test(before));
  if (readTime(after) || UNREAD_HOUR.test(after)) return true;
  if (b.off) return b.days.length > 0 || OFF.has(wordsOf(after)[0]?.toLowerCase() ?? '');
  if (b.days.length) return !(ENDS_IN_DAY.test(before) && (!b.name || !a.name)); // "at 4 pm on Monday and Wednesday"
  return !!b.name && !!a.name && !endsInName(before);
}
/** One piece between commas, cut where another class starts. */
function classesIn(text: string): string[] {
  const one = readTime(text), after = one ? one.at + one.match.length : 0, next = one && readTime(text.slice(after));
  if (one && next) {
    // "Mon 4 pm art and craft Tue 5 pm clay": where the name comes last, a class starts with its day or its hour, never at an "and".
    const start = after + next.at, mid = text.slice(after, start), tail = text.slice(start + next.match.length), then = readTime(tail);
    const own = tail.slice(0, Math.min(then?.at ?? tail.length, tail.search(JOINER) < 0 ? tail.length : tail.search(JOINER)));
    const found = text.replace(EXCEPT, m => '_'.repeat(m.length)).slice(after, start).search(A_DAY), dayFirst = readDays(text.slice(0, one.at)).days.length > 0 || (found > 0 && !!about(mid.slice(0, found)).name && !readDays(own).days.length), day = dayFirst ? found : -1;
    if (!about(text.slice(0, one.at)).name && about(mid).name && about(own).name) { const [head, rest] = cutAt(text, day < 0 ? start : after + day); return [head, ...classesIn(rest)]; }
  }
  if (one && next && text.slice(after, after + next.at).search(JOINER) < 0) { // no word between them: "beginners Monday 4 pm advanced Saturday 10 am"
    const start = after + next.at, mid = text.slice(after, start), named = !!about(text.slice(0, one.at)).name, dayFirst = readDays(text.slice(0, one.at)).days.length > 0;
    const days = new RegExp(`^(?:\\s*(?:on\\s+)?\\b${DAY_WORD}\\b)+`, 'i').exec(mid)?.[0].length ?? 0, day = mid.search(A_DAY);
    const [head, rest] = cutAt(text, named ? after + (dayFirst ? 0 : days) : dayFirst && day >= 0 ? after + day : start);
    return [...classesIn(head), ...classesIn(rest)];
  }
  for (const m of text.matchAll(JOINER)) {
    const before = text.slice(0, m.index), rest = text.slice(m.index + m[0].length), end = [...rest.matchAll(JOINER)][0]?.index ?? rest.length;
    if (before.trim() && rest.trim() && ((/phir/i.test(m[0]) && /\bexcept\b/i.test(before)) || another(before, rest.slice(0, end)))) return [before, ...classesIn(rest)];
  }
  return [text];
}
/** "No class on Wednesday at 4 pm" makes none. */
const NO_CLASS = /^\s*(?:(?:i|we|there)\s+)?(?:(?:have|is|are|do)\s+)?(?:no\s+(?:class|classes|batch|session)|(?:not|don['’]?t|never)\s+(?:teach|have|take|run))\b/i;
/** `joined`: said after an "and", not after a comma. */
type Part = { text: string; joined: boolean };
const NOTHING: Part = { text: '', joined: false };
/** `left`: what names a class or a day and never got its time. Two classes are never made one: a named class waits only for a time, not for another class. */
function pieces(segment: string): { out: Part[]; left: Part[] } {
  const out: Part[] = [], left: Part[] = []; let waiting: Part = NOTHING;
  const give = () => { if (waiting.text) left.push(waiting); waiting = NOTHING; };
  for (const part of segment.replace(DAY_COMMA, '$1 ').split(',').flatMap(piece => classesIn(piece).map((text, i): Part => ({ text, joined: i > 0 })))) {
    const alone = about(part.text); if (alone.off && alone.days.length && !readTime(part.text)) { left.push(part); continue; } // a day off joins nothing
    if (waiting.text) {
      const before = about(waiting.text), now = about(part.text);
      if (before.off) waiting = NOTHING;
      else if (now.days.length && before.days.length && !readTime(waiting.text) && BARE_HOUR.test(waiting.text)) { give(); if (before.name && !now.name) part.text = `${before.name} ${part.text}`; }
      else if (before.name && now.days.length && (now.name && !now.where || now.off)) { if (nameKey(before.name) === nameKey(now.name)) waiting = { ...waiting, text: before.days.join(' ') }; else if (before.days.length) give(); }
    }
    const now: Part = waiting.text ? { ...waiting, text: `${waiting.text} ${part.text}` } : part, last = out[out.length - 1];
    if (readTime(now.text)) { out.push(now); waiting = NOTHING; }
    else if (last && !waiting.text && !part.joined && !UNREAD_HOUR.test(part.text) && !readDays(part.text).days.length) last.text += ` ${part.text}`;
    else waiting = { ...now, joined: now.joined || (out.length > 0 && UNREAD_HOUR.test(part.text)) };
  }
  give();
  return { out, left };
}
function unique(all: Sitting[]): Sitting[] {
  return [...new Map(all.map(s => [`${s.day}|${s.start}|${s.name.toLowerCase()}`, s])).values()];
}
/** A class or a day the coach named and for which no time could be read. `name` is empty when only the day was said. With `time`, it is the day that was not said. `unclear`: words of a day or an hour that were not understood; `of`: the hour of the class that was made all the same. `had`: how many classes of the same words stood on each of the days (or at the hour) already: one of those is not the missing one. */
export type Missed = { name: string; days: Day[]; time?: string; had?: number[]; unclear?: string; of?: string };
export const parseWeek = (text: string): Sitting[] => readWeek(text).week;
export const notRead = (text: string): Missed[] => readWeek(text).missed;
/** Settled once a class of that name, or for a day alone any class on that day, is in the week. */
export const stillMissing = (missed: readonly Missed[], week: readonly Sitting[]): Missed[] =>
  missed.filter(m => (m.of ? week.some(s => nameKey(s.name) === nameKey(m.name) && s.start === m.of) : m.name ? !week.some(s => nameKey(s.name) === nameKey(m.name)) : m.time ? week.filter(s => s.start === m.time).length <= (m.had?.[0] ?? 0) : m.days.some((d, i) => week.filter(s => s.day === d).length <= (m.had?.[i] ?? 0))));
function readWeek(text: string): { week: Sitting[]; missed: Missed[] } {
  const out: (Sitting & { wide: boolean })[] = [], missed: Missed[] = [], /** Said to be off. "Every day" and "Monday to Friday" give way to it, a day said by its name does not. */ free: { day: Day; start?: string }[] = [];
  const hindi = /[\u0900-\u097F]/.test(text), ask = (words: string | undefined) => (words ? { unclear: hindi ? asWritten(words) : words } : {});
  const miss = ({ text: piece, joined }: Part, beside: boolean) => {
    const words = unknownIn(readDays(piece).raw), { name, days, off } = about(words ? piece.replace(words, ' ') : piece);
    if (!off && (days.length ? name || beside || words : name && (joined || words))) missed.push({ name, days, ...ask(words) });
  };
  for (const segment of onePlace(oneHome(dayInName(plainWords(text)))).split(/[;\n|]+|\.(?=\s|$)/)) {
    let broad: Day[] = [], said: Day[] = []; // "Sun 4 pm Clay, 5 pm Collage": a time with no day of its own belongs to the days just said
    const { out: read, left } = pieces(segment);
    const heard = read.filter(part => { if (!NO_CLASS.test(part.text)) return true; const at = readTime(part.text)!; for (const d of about(part.text).days) free.push({ day: d, start: hhmm(at.from) }); return false; })
      .map(part => { const time = readTime(part.text), { days, rest, raw, wide, remark, odd } = readDays(time ? part.text.replace(time.match, GAP) : part.text); return { part, time, days, wide, remark, words: odd ?? unknownIn(raw), odd: !!odd, rest, ...placed(rest) }; });
    heard.forEach((h, i) => { if (i && onlyPlace(h.rest) && heard.slice(0, i).some(b => b.name !== DEFAULT_NAME)) Object.assign(h, placed(h.rest, true)); });
    // "Beginners Monday 4 pm and Wednesday 6 pm", "4 pm and 6 pm Art": joined by "and", the one without a name is the same class.
    const lend = (to: typeof heard[number], from: typeof heard[number]) => { if (to.name === DEFAULT_NAME && from.name !== DEFAULT_NAME) { to.name = from.name; to.place ??= from.place; } };
    // "Beginners Monday 4 pm, Thursday 5 pm": where the name was said first, the next day behind a comma is the same class. Where names come last ("Mon 4 pm Beginners, Wed 5 pm, Fri 6 pm Advanced") nobody said whose it is.
    let first = false;
    heard.forEach((h, i) => {
      if (h.name !== DEFAULT_NAME) first = namedFirst(h.part.text); else if (i && (h.part.joined || h.remark || (first && h.days.length))) lend(h, heard[i - 1]);
    });
    // "4 pm, 5 pm and 6 pm beginners": an hour alone in such a list passes the name on.
    const bare = heard.map(h => h.name === DEFAULT_NAME && !h.days.length && !h.part.joined);
    for (let i = heard.length - 1; i > 0; i--) if (heard[i].part.joined || bare[i]) lend(heard[i - 1], heard[i]);
    // "Chess at 10 am and 5 pm on Saturday": the first hour is on the same day.
    heard.forEach((h, i) => { const to = heard[i + 1]; if (!i && !h.days.length && to?.part.joined && !about(to.part.text).name) h.days = to.days; });
    for (const { part, time, days, wide, name: full, place, words, odd } of heard) {
      // "Daily drawing Mon" is a name; "every day bar Sunday" is not a class on Sunday.
      const adjective = /^\s*(?:daily|everyday)\s+(?!at\b|on\b|from\b|except\b)\p{L}/iu.test(part.text), name = odd && !adjective ? className(full.replace(EVERY, ' ')) : full;
      if (odd && !adjective) { missed.push({ name: name === DEFAULT_NAME ? '' : name, days, ...ask(words) }); continue; }
      if (!usable(time)) { miss(part, true); continue; }
      if (days.length) { said = days; broad = wide; } else for (const day of about(part.text).out) free.push({ day }); // "... and 5 pm advanced except Sunday"
      if (!said.length) missed.push({ name: name === DEFAULT_NAME ? '' : name, days: [], time: hhmm(time.from), ...ask(words) });
      else if (words && !missed.some(m => m.of === hhmm(time.from) && m.name === name)) missed.push({ name, days: [], of: hhmm(time.from), ...ask(words) });
      for (const day of said) out.push({ wide: broad.includes(day), day, start: hhmm(time.from), end: hhmm(time.to), name, ...(place ? { place } : {}) });
    }
    for (const piece of left) { const { off, days, out: except } = about(piece.text); // "except Sunday" by itself, and "Sunday off"
      for (const day of [...except, ...(off ? days : [])]) free.push({ day }); miss(piece, read.length > 0); }
  }
  // A class that was read under the same name must not hide what is missing: then its day or its hour is what is said.
  const week = unique(out.filter(s => !(s.wide && free.some(f => f.day === s.day && (!f.start || f.start === s.start)))).map(({ wide: _wide, ...s }) => s)), known = new Set(week.map(s => nameKey(s.name)));
  const plain = (m: Missed): Missed => { if (m.of || m.name && !known.has(nameKey(m.name))) return m; const had = m.time ? [week.filter(s => s.start === m.time).length] : m.days.map(d => week.filter(s => s.day === d).length); return { ...m, name: '', ...(had.some(Boolean) ? { had } : {}) }; };
  return { week, missed: missed.map(plain).filter(m => m.days.length || m.name || m.time) };
}
/** The Manual tab: the days are picked, the time and name are typed. The name is kept as the coach typed it. */
export function manualSessions(days: readonly Day[], time: string, name: string): Sitting[] {
  const t = readTime(time.replace(/\b([ap])\s?\.\s?m\b\.?/gi, '$1m').trim()); if (!usable(t)) return [];
  const typed = name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || DEFAULT_NAME;
  return DAYS.filter(d => days.includes(d)).map(day => ({ day, start: hhmm(t.from), end: hhmm(t.to), name: typed }));
}
export const nameKey = (name: string) => name.normalize('NFKC').trim().toLowerCase();
/** The same class: name and time. */
export const sameClass = (s: { name: string; start: string }) => `${nameKey(s.name)}|${s.start}`;
export const rowKey = (s: { name: string; start: string; place?: string }) => `${sameClass(s)}|${nameKey(s.place ?? '')}`;
/** One row per class name, time and place, in the order first given. */
export function classRows(all: readonly Sitting[]): ClassRow[] {
  const rows = new Map<string, ClassRow>();
  for (const s of all) {
    const row = rows.get(rowKey(s)) ?? rows.set(rowKey(s), { key: rowKey(s), name: s.name, start: s.start, end: s.end, days: [], ...(s.place ? { place: s.place } : {}) }).get(rowKey(s))!;
    if (!row.days.includes(s.day)) row.days.push(s.day);
  }
  return [...rows.values()].map(r => ({ ...r, days: DAYS.filter(d => r.days.includes(d)) }));
}
/** Classes are the rows of Your week: one per name and time (V6.5 CHG-30, QA-DEF-14994). */
export const weekCounts = (all: readonly Sitting[]) => ({ classes: classRows(all).length, sessions: all.length });
export function timeLabel(hhmmText: string): string {
  const [h, m] = hhmmText.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
