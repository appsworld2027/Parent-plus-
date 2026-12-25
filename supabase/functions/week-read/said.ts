// Did the coach plainly say this class's days and hour? Only then may they stand without "We guessed" (V6-R-58). Whatever is not sure is not plain.
// An hour is plain when "am", "pm" or a part of the day stands right beside it, or it is written in the 24-hour form; a day when it is in what the words for the days mean ("weekdays", "Monday to Friday", "every day except Sunday").
// Both have to stand in the words of this class: from its name to the next one's, or before its name behind a comma, "and" or a new line. Known limit: a class the AI left out is no name here, so its days can count for the class before it.
import { apart, type Listener } from './names.ts';

const set = (words: string) => new Set(words.split(' ').map(w => w.normalize('NFKC')));
const PARTS: [Set<string>, (h: number) => 'am' | 'pm' | null][] = [
  [set('morning mornings subah savere सुबह सवेरे'), h => (h > 3 && h < 12 ? 'am' : null)], [set('noon midday'), h => (h === 12 ? 'pm' : null)], [set('afternoon afternoons dopahar dopaher दोपहर'), h => (h === 12 || h < 6 ? 'pm' : null)],
  [set('evening evenings shaam sham शाम'), h => (h > 2 && h < 11 ? 'pm' : null)], [set('night nights raat रात'), h => (h === 12 || h < 4 ? 'am' : h > 6 ? 'pm' : null)]];
/** May stand between a part of the day and its hour. */
const SMALL = set('ko ke ka ki at in the baje o clock oclock around about from mein me को के का की में बजे करीब लगभग \' ’ - –'), AFTER = set('baje o clock oclock बजे \' ’'), RANGE = set('to till until se से - – —'), AND = set('and aur & और'), BETWEEN = set('baje बजे am pm o clock oclock');
/** Not an hour: what a number behind, or in front of, one of these counts. */
const COUNTS_AFTER = set('age ages aged under above over below grade std standard level room hall flat no number rs ₹ fee fees umar umra after before by उम्र'), GROUPS = set('class classes batch batches group क्लास कक्षा बैच'), COUNTED = set('year years yr yrs saal sal kid kids student students child children bachche bachhe bachon boys girls people log minute minutes min mins hour hours hr hrs ghanta ghante week weeks month months day days rupees rs साल बच्चे बच्चों छात्र मिनट घंटा घंटे महीने');
const HALF = set('saadhe sadhe saade sade saarhe साढे साढ़े'), QUARTER = set('sava sawa savaa sawaa सवा'), LESS = set('paune pone पौने'), ONE_30 = set('dedh derh डेढ डेढ़'), TWO_30 = set('dhai adhai dhaai ढाई'), MINUTES: Record<string, number> = { thirty: 30, 30: 30, fifteen: 15, 15: 15, 45: 45 };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULL = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
/** Each day as it is written: English and Hindi, in both scripts. What is not here is no day, and then the class's days are marked. */
const DAY = [
  /^(?:mon(?:days?)?|som(?:[vwb]a+r)?|सोम(?:वार)?|मंडे|मन्डे)$/, /^(?:tues?(?:days?)?|mangal(?:[vwb]a+r)?|मंगल(?:वार)?|(?:ट्यू|ट्यु|टयू)[सजज़]़?डे)$/, /^(?:wed(?:s|nesdays?)?|budh?(?:[vwb]a+r)?|बु(?:द्)?ध(?:वार)?|वे(?:ड|न|ड्?न)[ेन्]*[सज]्?डे)$/,
  /^(?:thu(?:rs?(?:days?)?)?|(?:guru?|bri?ha?spati|veer|vir)[vwb]a+r|(?:गुर[ुू]|बृहस्पति|वीर)वार|थर्सडे)$/, /^(?:fri(?:days?)?|shuk(?:ra?|ar)?(?:[vwb]a+r)?|juma|jumma|शुक्र(?:वार)?|जुमा|फ्रा[इय]डे)$/,
  /^(?:sat(?:urdays?)?|s(?:h)?ani(?:[vwb]a+r|cha?r)?|शनि(?:वार|चर)?|स[ैे]टर्?डे)$/, /^(?:sun(?:days?)?|(?:ravi|a?it|et)[vwb]a+r|(?:रवि|इत|एत)वार|संडे|सन्डे)$/].map(re => new RegExp(re.source.normalize('NFKC')));
/** Also names of people and other words: days only in a list beside another day ("som, guru, ravi"). */
const DAY_IN_LIST: Record<string, number> = { guru: 3, 'गुरु': 3, 'गुरू': 3, 'बृहस्पति': 3, ravi: 6, 'रवि': 6, 'इत': 6 };
// A set of days is a number: one bit for each day, Monday the lowest.
const ALL_WEEK = 127, WEEKDAYS = 31, WEEKEND = 96, WIDE: [Set<string>, number][] = [[set('daily everyday roz rozana rozaana roj रोज रोज़ रोजाना'), ALL_WEEK], [set('weekday weekdays'), WEEKDAYS], [set('weekend weekends'), WEEKEND], [set('mwf'), 21], [set('tts'), 42], [set('mtwtf'), WEEKDAYS], [set('mtwtfs'), 63]];
const LETTERS: Record<string, number> = { m: 1, t: 2, tu: 2, w: 4, th: 8, f: 16, s: 32, sa: 32, su: 64 }, EVERY = set('every all har हर'), DAY_WORD = set('day days din dino dinon roz दिन दिनों रोज');
/** Said of a day or an hour that is not meant. */
const NOT_BEFORE = set('except excluding not no but without minus barring'), NOT_AFTER = set('off closed holiday band chhutti chutti chhodkar chhodke chhod alawa nahi nahin छुट्टी बंद छोड़कर अलावा नहीं'), PASS = set('on class classes the ko ke is hai has को के है');
/** What the coach says after these counts, not what was said before. */
const AGAIN = set('sorry mean wait oops arre अरे'), TWICE = set('no nahi nahin नहीं'), NAHI = set('nahi nahin नहीं'), BUT = set('but only lekin par sirf लेकिन सिर्फ');
/** Not every week: never plain. */
const IRREGULAR = set('alternate alternating fortnightly'), NTH = set('first second third fourth last other 1st 2nd 3rd 4th next dusre doosre दूसरे');
const SAME = set('same wahi vahi usi unhi unhin वही उसी उन्हीं उन्ही'), ALL = set('both all dono donon sab sabhi दोनों सब सभी'), TIME = set('time timing timings samay समय'), DITTO = set('〃 ditto');
const LINK = set('and aur & और , / + plus class classes batch batches both dono दोनों क्लास बैच'), STOP = set('. ! ? । ;'), COMMA = set(', and aur & और | : / +');

type Bit = { word: string; from: number; /** A number said as a word. */ spelled: boolean; /** Joined to the letter before it: "U12". */ joined: boolean };
type Hour = { first: number; last: number; clock: number; half: 'am' | 'pm' | null; value: number | null; not?: boolean };
type DaySet = { first: number; last: number; days: number; not?: boolean };
type Span = [from: number, to: number];
type Class = { name: string | null; days: string[]; start: string | null; end: string | null };
export type Plain = { /** Something of this class was said: its name, a day or its hour, and not only that it is not taught. */ said: boolean; near: boolean; days: boolean; hour: boolean; end: boolean };
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), bit = (day: string) => 1 << DAYS.indexOf(day);

function hoursIn(bits: Bit[]): Hour[] {
  const out: Hour[] = [], num = (i: number) => (/^\d{1,2}$/.test(bits[i]?.word ?? '') ? Number(bits[i].word) : 0), twelve = (n: number) => n > 0 && n < 13;
  /** The number is an hour, not a class, an age or a count of students. A number word ("teen", "do", "one") only where an hour is plainly told. */
  const isHour = (i: number) => {
    let j = i + 1; if (MINUTES[bits[j]?.word]) j++; if ((RANGE.has(bits[j]?.word) || AND.has(bits[j]?.word)) && num(j + 1)) { j += 2; if (MINUTES[bits[j]?.word]) j++; }
    const before = bits[i - 1]?.word ?? '', told = BETWEEN.has(bits[i + 1]?.word) || BETWEEN.has(bits[j]?.word), pair = RANGE.has(before) || AND.has(before) ? bits[i - 3]?.word ?? '' : '';
    return !bits[i].joined && !COUNTED.has(bits[j]?.word) && !COUNTED.has(bits[i + 1]?.word) && !COUNTS_AFTER.has(before) && !(num(i - 2) && COUNTS_AFTER.has(pair)) && (told || (!GROUPS.has(before) && !(num(i - 2) && GROUPS.has(pair)) && (!bits[i].spelled || before === 'at')));
  };
  for (let i = 0; i < bits.length; i++) {
    const w = bits[i].word, put = (last: number, h: number, m: number, value: number | null = null) => { out.push({ first: i, last, clock: (((h % 12) * 60 + m) + 720) % 720, half: null, value }); i = last; };
    const past = (n: number) => bits[i + n]?.word === 'past', to = (n: number) => bits[i + n]?.word === 'to', written = /^(\d{1,2})[:.](\d\d)$/.exec(w);
    if (written) { const h = Number(written[1]), m = Number(written[2]); if (h < 24 && m < 60 && !COUNTS_AFTER.has(bits[i - 1]?.word)) put(i, h, m, h > 12 || h === 0 || (written[1][0] === '0' && h > 5) ? h * 60 + m : null); }
    else if (w === 'half' && past(1) && twelve(num(i + 2))) put(i + 2, num(i + 2), 30); else if (w === 'quarter' && (past(1) || to(1)) && twelve(num(i + 2))) put(i + 2, num(i + 2), past(1) ? 15 : -15);
    else if ((HALF.has(w) || QUARTER.has(w) || LESS.has(w)) && twelve(num(i + 1))) put(i + 1, num(i + 1), HALF.has(w) ? 30 : QUARTER.has(w) ? 15 : -15);
    else if (ONE_30.has(w)) put(i, 1, 30); else if (TWO_30.has(w)) put(i, 2, 30);
    else if (twelve(num(i)) && isHour(i)) { const m = MINUTES[bits[i + 1]?.word]; put(m ? i + 1 : i, num(i), m ?? 0); }
    else if (w === 'noon' || w === 'midday') { const had = out.at(-1); if (had?.last !== i - 1) put(i, 12, 0, 720); }
  }
  const part = (i: number) => PARTS.find(([words]) => words.has(bits[i]?.word))?.[1];
  for (const h of out) {
    const n = Math.floor(h.clock / 60) || 12; let i = h.last + 1; while (AFTER.has(bits[i]?.word)) i++;
    if (bits[i]?.word === 'am' || bits[i]?.word === 'pm') { h.half = bits[i].word as 'am' | 'pm'; h.last = i; continue; }
    if (h.value !== null) continue;
    let after = h.last + 1, before = h.first - 1; while (SMALL.has(bits[after]?.word)) after++; while (SMALL.has(bits[before]?.word)) before--;
    // A quarter to four in the afternoon is an hour of the afternoon as much as four is.
    const say = part(before) ?? part(after); h.half = say?.(n) ?? null;
  }
  // "4 to 5 pm", "4 and 6 pm", "shaam 4 aur 5 baje": what stands beside one hour of such a pair is said of both.
  const link = (a: Hour, b: Hour): 'range' | 'and' | null => { const mid = bits.slice(a.last + 1, b.first).map(x => x.word).filter(x => !BETWEEN.has(x)); return mid.length !== 1 ? null : RANGE.has(mid[0]) ? 'range' : AND.has(mid[0]) ? 'and' : null; };
  for (let k = out.length - 2; k >= 0; k--) { const a = out[k], b = out[k + 1], l = a.half || a.value !== null || !b.half ? null : link(a, b); if (l && (a.clock < b.clock || l === 'range')) a.half = a.clock < b.clock ? b.half : b.half === 'pm' ? 'am' : 'pm'; }
  for (let k = 1; k < out.length; k++) { const a = out[k - 1], b = out[k]; if (!b.half && b.value === null && a.half && a.clock < b.clock && link(a, b)) b.half = a.half; }
  for (const h of out) h.not = bits[h.first - 1]?.word === 'not';
  for (const h of out) if (h.half) h.value = h.clock + (h.half === 'pm' ? 720 : 0);
  return out;
}
/** What the words for days mean, each run a set. */
function daysIn(bits: Bit[]): DaySet[] {
  const out: DaySet[] = [], dayAt = (i: number) => DAY.findIndex(re => re.test(bits[i]?.word ?? ''));
  const listed = (i: number) => [-1, 1].some(by => { let j = i + by; while (/^(?:[,/&+-]|and|aur|और)$/.test(bits[j]?.word ?? '') || Object.hasOwn(DAY_IN_LIST, bits[j]?.word ?? '')) j += by; return dayAt(j) >= 0; });
  for (let i = 0; i < bits.length; i++) {
    const { word } = bits[i], next = bits[i + 1]?.word ?? '', put = (days: number, last = i) => { out.push({ first: i, last, days }); i = last; };
    if ((word === 'sat' && /^(?:with|down|in|there|together)$/.test(next)) || (word === 'sun' && bits[i - 1]?.word === 'the')) continue;
    let d = dayAt(i); if (d < 0 && word.length > 5 && word.endsWith('day')) d = FULL.findIndex(f => f[0] === word[0] && apart(f, word) <= 2); if (d < 0 && Object.hasOwn(DAY_IN_LIST, word) && listed(i)) d = DAY_IN_LIST[word];
    const wide = WIDE.find(([w]) => w.has(word)); if (d >= 0) { put(1 << d); continue; } if (wide) { put(wide[1]); continue; } if (EVERY.has(word) && DAY_WORD.has(next)) { put(ALL_WEEK, i + 1); continue; }
    // "M W F", "T/Th/S": letters count only in a row; a second T is Thursday.
    let days = 0, n = 0, last = i; for (let j = i; Object.hasOwn(LETTERS, bits[j]?.word ?? ''); j++) { const w = bits[j].word; days |= w === 't' && days & 6 ? 8 : LETTERS[w]; n++; last = j; if (/^[/,&-]$/.test(bits[j + 1]?.word ?? '')) j++; }
    if (n > 1) put(days, last);
  }
  // "Monday to Friday": the days between too.
  for (let k = out.length - 1; k > 0; k--) { const a = out[k - 1], b = out[k], from = Math.log2(a.days), to = Math.log2(b.days); if (b.first - a.last !== 2 || !RANGE.has(bits[a.last + 1].word) || !Number.isInteger(from) || !Number.isInteger(to)) continue; let days = 0; for (let d = from; ; d = (d + 1) % 7) { days |= 1 << d; if (d === to) break; } out.splice(k - 1, 2, { first: a.first, last: b.last, days }); }
  for (const d of out) { let a = d.first - 1, b = d.last + 1; while (PASS.has(bits[a]?.word)) a--; while (PASS.has(bits[b]?.word)) b++; d.not = (NOT_BEFORE.has(bits[a]?.word) && (bits[a].word !== 'but' || out.some(o => o.last === a - 1 && (o.days & (o.days - 1)) > 0))) || NOT_AFTER.has(bits[b]?.word); }
  return out;
}
const LENGTH: Record<string, number> = { 'half an': 0.5, aadha: 0.5, aadhe: 0.5, 'आधा': 0.5, 'आधे': 0.5, an: 1, one: 1, ek: 1, 'एक': 1, dedh: 1.5, 'डेढ': 1.5, 'डेढ़': 1.5, do: 2, two: 2, 'दो': 2, dhai: 2.5, 'ढाई': 2.5 };
/** "for an hour", "90 minutes", "dedh ghanta": how long, in minutes. */
const lengthsIn = (text: string): number[] => [...text.matchAll(/(?<!\p{L})(half an|\p{L}[\p{L}\p{M}]*|\d+(?:\.\d+)?)[\s-]*(minutes?|mins?|मिनट|hours?|hrs?|ghant[ae]|घंट[ाे])(?![\p{L}\p{M}])(\s+and\s+a\s+half)?/gu)].map(([, n, unit, half]) => (LENGTH[n] ?? Number(n)) * (/^m|^मि/.test(unit) ? 1 : 60) + (half ? 30 : 0));

export function evidence(heard: Listener) {
  const text = heard.text.replace(/(?<=\d\s?|\p{L}\s)([ap])\s?\.\s?m(?!\p{L})/gu, '$1 m').replace(/-\s?do\.?\s?-|(?<=[\s|])["”〃]+(?=[\s|]|$)/g, m => '〃'.padEnd(m.length)), at = new Map(heard.tokens.map(t => [t.from, t.word]));
  // Words as names.ts knows them, "4.30", signs and new lines in one row; "p.m." is "pm".
  const bits: Bit[] = []; for (const m of text.matchAll(/\d{1,2}[:.]\d\d(?!\d)|\p{L}[\p{L}\p{M}]*|\d+|\n|[^\s\p{L}\p{N}]/gu)) { const word = at.get(m.index) ?? m[0], had = bits.at(-1); if (word === 'm' && had && /^[ap]$/.test(had.word) && /^\d|baje|clock/.test(bits.at(-2)?.word ?? '')) had.word += 'm'; else bits.push({ word: /[:.]/.test(m[0]) ? m[0] : word, from: m.index, spelled: /^\p{L}/u.test(m[0]), joined: /\p{L}/u.test(text[m.index - 1] ?? '') }); }
  const hours = hoursIn(bits), days = daysIn(bits), lengths = lengthsIn(text), size = bits.length;
  const kind = new Array<'' | 'd' | 'h'>(size).fill(''); for (const d of days) kind.fill('d', d.first, d.last + 1); for (const h of hours) kind.fill('h', h.first, h.last + 1);
  const inside = <T extends { first: number }>(all: readonly T[], spans: readonly Span[]) => all.filter(x => spans.some(([a, b]) => x.first >= a && x.first < b)), any = (a: number, b: number) => kind.slice(a, b).some(Boolean);
  // "Mon. 5 pm", "Chess Jr. Monday": the point belongs to the short word.
  const stop = (i: number) => STOP.has(bits[i].word) && !(bits[i].word === '.' && ((kind[i - 1] === 'd' && bits[i - 1].word.length < 6 && !!kind[i + 1]) || (!kind[i - 1] && /^\p{L}{1,3}$/u.test(bits[i - 1]?.word ?? ''))));
  /** A comma or "and" parts what is said, except between two days or two hours. */
  const parts = (i: number) => { if (!COMMA.has(bits[i].word)) return false; let a = i - 1, b = i + 1; while (COMMA.has(bits[a]?.word)) a--; while (COMMA.has(bits[b]?.word) || PASS.has(bits[b]?.word)) b++; return !kind[a] || kind[a] !== kind[b]; };
  const cuts = bits.map((b, i) => (stop(i) ? 'stop' : b.word === '\n' ? 'line' : parts(i) ? 'comma' : '')), last = (a: number, b: number, ...what: string[]) => { for (let i = b - 1; i >= a; i--) if (what.includes(cuts[i])) return i; return -1; };
  /** The parts between commas; where days and hours come in turn ("Monday 5 pm Wednesday 6 pm") a new part begins with each. */
  const clauses = ([a, b]: Span): Span[] => { const out: Span[] = []; let from = a, lead = '', other = false; for (let i = a; i <= b; i++) { const turn = i < b && other && kind[i] === lead; if (i === b || cuts[i] || turn) { if (i > from) out.push([from, i]); from = turn ? i : i + 1; lead = ''; other = false; } if (i < b && kind[i]) { lead ||= kind[i]; other ||= kind[i] !== lead; } } return out; };
  // "I do not teach chess on Friday", "Friday ko chess nahi": every day of that part is denied, up to a "but". Not where the word stands beside a day of its own, or puts right what was said ("no wait", "5 not 4").
  // Known limits: a denial without a day ("I stopped chess") is not seen, nor "I do not teach" in one part and its day behind a comma.
  for (const [a, b] of clauses([0, size])) for (let i = a; i < b; i++) {
    const { word } = bits[i], near = [bits[i - 1]?.word, bits[i + 1]?.word], hindi = NAHI.has(word); if (!hindi && word !== 'not' && word !== 'dont' && !(word === 'no' && GROUPS.has(near[1]))) continue;
    if (near.includes(word) || near.some(w => AGAIN.has(w)) || kind[i + 1] === 'h') continue;
    let from = hindi ? a : i, to = b; for (let j = a; j < b; j++) if (BUT.has(bits[j].word)) { if (j < i) from = Math.max(from, j); else { to = j; break; } }
    const those = inside(days, [[from, to]]); if (!those.some(d => d.not)) for (const d of those) d.not = true;
  }
  const mask = (all: readonly DaySet[]) => all.reduce((n, d) => (d.not ? n : n | d.days), 0) & ~all.reduce((n, d) => (d.not ? n | d.days : n), 0);
  /** Up to the end of the first sentence that says a day or an hour: what comes later ("Call me after 6") is about something else, as far as can be seen. */
  const sentence = (from: number, to: number): number => { let seen = false; for (let i = from; i < to; i++) { if (cuts[i] === 'stop' && seen) return i; seen ||= !!kind[i]; } return to; };
  return {
    /** The hour was said, but nothing about the half of the day. */
    bare(start: string): boolean { const t = minutes(start); return hours.some(h => h.value === null && h.clock === t % 720) && !hours.some(h => h.value === t); },
    /** What was plainly said of each of these classes. */
    of(classes: readonly Class[]): Plain[] {
      // Where the names stand, in the order of the words; names side by side ("Beginners and Advanced") share what follows. A short name inside a longer one ("chess" in "chess advanced") is not that class.
      const names = [...new Set(classes.flatMap(c => c.name ?? []))], index = new Map(bits.map((b, i) => [b.from, i]));
      const all = names.flatMap(name => heard.find(name).map(p => { const from = index.get(p.from) ?? 0; let to = from + 1; while (to < size && bits[to].from < p.to) to++; return { name, from, to }; })), covered = new Array<number>(size).fill(0); for (const p of all) for (let i = p.from; i < p.to; i++) covered[i] = Math.max(covered[i], p.to - p.from);
      const free = all.filter(p => p.to - p.from >= Math.min(...covered.slice(p.from, p.to))), lost = new Set(names.filter(n => !free.some(p => p.name === n))), groups: { names: Set<string>; from: number; to: number; spans: Span[] }[] = [];
      for (const p of [...free, ...all.filter(p => lost.has(p.name))].sort((a, b) => a.from - b.from)) { const g = groups.at(-1); if (g && (p.from < g.to || bits.slice(g.to, p.from).every(b => LINK.has(b.word)))) { g.names.add(p.name); g.to = Math.max(g.to, p.to); } else groups.push({ names: new Set([p.name]), from: p.from, to: p.to, spans: [] }); }
      // Which words belong to which name.
      const first = groups[0]?.from ?? 0, lead = last(0, first, 'stop') + 1, leads = any(lead, first), ends = any(groups.at(-1)?.to ?? 0, size);
      let own = lead; // where the words of the group begin
      groups.forEach((g, i) => {
        const next = groups[i + 1]; let to = size, after = size;
        if (next) {
          const line = last(g.to, next.from, 'stop', 'line'), comma = last(g.to, next.from, 'comma'), both = (from: number) => (['d', 'h'] as const).filter(k => kind.slice(from, next.from).includes(k)), follows = (k: 'd' | 'h') => { for (let j = next.to; j < size && !cuts[j]; j++) if (kind[j] === k || (k === 'd' && (SAME.has(bits[j].word) || DITTO.has(bits[j].word)))) return true; return false; };
          to = after = next.from;
          if (line >= 0 && any(line, next.from)) to = after = line + 1;
          else if (comma > line && any(comma, next.from)) { to = comma; after = both(comma).some(follows) ? next.from : comma + 1; } // when the next one has its own, whose this is cannot be seen
          else if (comma < 0 && line < 0 && any(g.to, next.from)) { if (leads && !ends) to = after = g.to; else if (!both(g.to).every(follows)) to = g.to; }
        }
        g.spans = [[own, sentence(own, to)]]; own = after;
      });
      // Days said once for all: before the first name of a line, or of everything, and none later; or at the end behind "both", "all".
      const shared = (from: number, to: number) => { const mine = groups.filter(g => g.from >= from && g.from < to), said = inside(days, [[from, to]]); if (mine.length > 1 && said.length && said.every(d => d.first < mine[0].from)) for (const g of mine.slice(1)) g.spans.push([said[0].first, said.at(-1)!.last + 1]); };
      shared(lead, size); if (cuts.includes('line')) for (let from = 0, i = 0; i <= size; i++) if (i === size || cuts[i] === 'line') { shared(from, i); from = i + 1; }
      for (let i = groups.at(-1)?.to ?? size; i < size; i++) if (ALL.has(bits[i].word)) { let j = i + 1; while (PASS.has(bits[j]?.word) || GROUPS.has(bits[j]?.word) || bits[j]?.word === 'at') j++; let k = j; while (kind[k] || (k > j && k < size && !cuts[k] && any(k, k + 2))) k++; if (k > j) { for (const g of groups) g.spans.push([j, k]); break; } }

      /** After "sorry", "no no" only what comes then counts, when there is something of the kind. */
      const lately = <T extends { first: number }>(found: T[], spans: readonly Span[]): T[] => { let k = -1; for (const [a, b] of spans) for (let i = a; i < b; i++) if (AGAIN.has(bits[i].word) || (TWICE.has(bits[i].word) && bits[i].word === bits[i + 1]?.word)) k = Math.max(k, i); const later = found.filter(x => x.first > k); return k >= 0 && later.length ? later : found; };
      const has = (spans: readonly Span[], test: (i: number) => boolean) => spans.some(([a, b]) => { for (let i = a; i < b; i++) if (test(i)) return true; return false; });
      const week: number[] = []; groups.forEach((g, i) => { week.push(mask(lately(inside(days, g.spans), g.spans)) | (i > 0 && has(g.spans, j => (SAME.has(bits[j].word) && DAY_WORD.has(bits[j + 1]?.word)) || (DITTO.has(bits[j].word) && !inside(days, g.spans).length)) ? week[i - 1] : 0)); });
      const memo = new Map<string, Plain>();
      const judge = (c: Class): Plain => {
        const start = c.start === null ? null : minutes(c.start), end = c.end === null ? null : minutes(c.end), want = c.days.reduce((n, d) => n | bit(d), 0), at = (t: number) => (h: Hour) => h.value === t || (h.value === null && h.clock === t % 720);
        const mine = groups.flatMap((g, i) => (c.name !== null && g.names.has(c.name) ? [i] : [])), told = inside(days, mine.flatMap(i => groups[i].spans)), refused = want > 0 && !told.some(d => !d.not && d.days & want) && (want & ~told.reduce((n, d) => n | d.days, 0)) === 0, said = !refused && (mine.length > 0 || days.some(d => d.days & want) || (start !== null && hours.some(at(start))));
        // A class without a name that was said: all the words when it is the only one, else the one part that holds its day and its hour.
        const spans: Span[] = mine.length ? mine.flatMap(i => groups[i].spans) : classes.length === 1 ? [[0, sentence(0, size)]] : clauses([0, size]).filter(s => !groups.some(g => g.from < s[1] && g.to > s[0]) && (want & ~mask(inside(days, [s]))) === 0 && (start === null || inside(hours, [s]).some(at(start)))).slice(0, 1);
        const their = mine.length ? mine.reduce((n, i) => n | week[i], 0) : mask(lately(inside(days, spans), spans)), odd = has(spans, i => IRREGULAR.has(bits[i].word) || (NTH.has(bits[i].word) && kind[i + 1] === 'd')), here = inside(hours, spans), put = lately(here, spans);
        // The hours of a class on one of its days: those beside the day, else those that stand without a day.
        const rows = spans.flatMap(clauses).map(s => ({ days: mask(inside(days, [s])), hours: inside(hours, [s]) })), on = (day: number): Hour[] => { if (put.length < here.length) return put.filter(h => !h.not); const beside = rows.filter(r => r.days & day && r.hours.length); return (beside.length ? beside : rows.filter(r => !day || !r.days)).flatMap(r => r.hours).filter(h => !h.not); };
        const each = c.days.length ? c.days.map(d => on(bit(d))) : [on(0)], sameHour = has(spans, i => SAME.has(bits[i].word) && TIME.has(bits[i + 1]?.word)) && mine.some(i => i > 0 && inside(hours, groups[i - 1].spans).some(h => h.value === start));
        return { said, near: (!want && start === null) || (want & their) > 0 || (start !== null && here.some(at(start))), days: !odd && (want & ~their) === 0,
          hour: start !== null && (sameHour || (each.every(l => l.some(h => h.value === start)) && !here.some(h => h.value === null && h.clock === start % 720))),
          end: start !== null && end !== null && (each.every(l => l.some(at(end))) || lengths.includes(end - start)) };
      };
      return classes.map(c => { const key = JSON.stringify([c.name, c.days, c.start, c.end]), had = memo.get(key) ?? judge(c); memo.set(key, had); return had; });
    },
  };
}
