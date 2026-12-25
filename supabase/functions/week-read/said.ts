// Did the coach plainly say this class's days and hour? Only then may they stand without "We guessed" (V6-R-58). Whatever is not sure is not plain.
// An hour is plain when "am", "pm" or a part of the day stands right beside it, or it is written in the 24-hour form, and it belongs to this class; a day when it is named for this class, or once for all of them.
import { apart, type Listener } from './names.ts';

const set = (words: string) => new Set(words.split(' ').map(w => w.normalize('NFKC')));
const PARTS: [Set<string>, (h: number) => 'am' | 'pm' | null][] = [
  [set('morning mornings subah savere सुबह सवेरे'), h => (h > 3 && h < 12 ? 'am' : null)], [set('noon midday'), h => (h === 12 ? 'pm' : null)], [set('afternoon afternoons dopahar dopaher दोपहर'), h => (h === 12 || h < 6 ? 'pm' : null)],
  [set('evening evenings shaam sham शाम'), h => (h > 2 && h < 11 ? 'pm' : null)], [set('night nights raat रात'), h => (h === 12 || h < 4 ? 'am' : h > 6 ? 'pm' : null)]];
/** May stand between a part of the day and its hour. */
const SMALL = set('ko ke ka ki at in the baje o clock oclock around about from mein me को के का की में बजे करीब लगभग \' ’ - –'), AFTER = set('baje o clock oclock बजे \' ’'), RANGE = set('to till until se से - – —'), AND = set('and aur & और'), BETWEEN = set('baje बजे am pm o clock oclock');
const HALF = set('saadhe sadhe saade sade saarhe साढे साढ़े'), QUARTER = set('sava sawa savaa sawaa सवा'), LESS = set('paune pone पौने'), ONE_30 = set('dedh derh डेढ डेढ़'), TWO_30 = set('dhai adhai dhaai ढाई'), MINUTES: Record<string, number> = { thirty: 30, 30: 30, fifteen: 15, 15: 15, 45: 45 };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULL = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY = [/^(?:mon(?:days?)?|som(?:[vw]a+r)?|सोम(?:वार)?|मंडे)$/, /^(?:tue(?:s(?:days?)?)?|mangal(?:[vw]a+r)?|मंगल(?:वार)?|ट्यू[सज]़?डे)$/, /^(?:wed(?:s|nesdays?)?|budh(?:[vw]a+r)?|बुध(?:वार)?|वेडन?े?सडे)$/, /^(?:thu(?:rs?(?:days?)?)?|(?:guru|brihaspati|veer|vir)[vw]a+r|(?:गुर[ुू]|बृहस्पति|वीर)वार|थर्सडे)$/, /^(?:fri(?:days?)?|shukra?(?:[vw]a+r)?|शुक्र(?:वार)?|फ्रा[इय]डे)$/, /^(?:sat(?:urdays?)?|shani(?:[vw]a+r)?|शनि(?:वार)?|स[ैे]टरडे)$/, /^(?:sun(?:days?)?|(?:ravi|it)[vw]a+r|(?:रवि|इत)वार|संडे)$/].map(re => new RegExp(re.source.normalize('NFKC')));
const WIDE = set('daily everyday roz rozana rozaana roj रोज रोज़ रोजाना weekday weekdays weekend weekends alternate mwf tts mtwtf mtwtfs'), LETTER = set('m t tu w th f s sa su'), SAME = set('same wahi vahi usi unhi unhin वही उसी उन्हीं उन्ही'), ALL = set('both all dono donon sab sabhi दोनों सब सभी'), TIME = set('time timing timings samay समय');
const LINK = set('and aur & और , / + plus class classes batch batches both dono दोनों क्लास बैच');

type Bit = { word: string; from: number };
type Hour = { from: number; first: number; last: number; clock: number; half: 'am' | 'pm' | null; value: number | null };
type Class = { name: string | null; days: string[]; start: string | null };
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

function hoursIn(bits: Bit[]): Hour[] {
  const out: Hour[] = [], num = (i: number) => (/^\d{1,2}$/.test(bits[i]?.word ?? '') ? Number(bits[i].word) : 0), twelve = (n: number) => n > 0 && n < 13;
  for (let i = 0; i < bits.length; i++) {
    const w = bits[i].word, put = (last: number, h: number, m: number, value: number | null = null) => { out.push({ from: bits[i].from, first: i, last, clock: (((h % 12) * 60 + m) + 720) % 720, half: null, value }); i = last; };
    const past = (n: number) => bits[i + n]?.word === 'past', to = (n: number) => bits[i + n]?.word === 'to', written = /^(\d{1,2})[:.](\d\d)$/.exec(w);
    if (written) { const h = Number(written[1]), m = Number(written[2]); if (h < 24 && m < 60) put(i, h, m, h > 12 || written[1][0] === '0' ? h * 60 + m : null); }
    else if (w === 'half' && past(1) && twelve(num(i + 2))) put(i + 2, num(i + 2), 30); else if (w === 'quarter' && (past(1) || to(1)) && twelve(num(i + 2))) put(i + 2, num(i + 2), past(1) ? 15 : -15);
    else if ((HALF.has(w) || QUARTER.has(w) || LESS.has(w)) && twelve(num(i + 1))) put(i + 1, num(i + 1), HALF.has(w) ? 30 : QUARTER.has(w) ? 15 : -15);
    else if (ONE_30.has(w)) put(i, 1, 30); else if (TWO_30.has(w)) put(i, 2, 30);
    else if (twelve(num(i))) { const m = MINUTES[bits[i + 1]?.word]; put(m ? i + 1 : i, num(i), m ?? 0); }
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
  for (const h of out) if (h.half) h.value = h.clock + (h.half === 'pm' ? 720 : 0);
  return out;
}
function daysIn(bits: Bit[]): { from: number; day: string | null }[] {
  const out: { from: number; day: string | null; at: number }[] = [];
  bits.forEach(({ word, from }, at) => {
    const d = DAY.findIndex(re => re.test(word)), slip = d < 0 && word.length > 4 ? FULL.findIndex(f => f[0] === word[0] && apart(f, word) <= 2) : d; if (slip >= 0) { out.push({ from, day: DAYS[slip], at }); return; }
    const next = bits[at + 1]?.word ?? '', letters = LETTER.has(word) && (LETTER.has(next) || (/^[/,&-]$/.test(next) && LETTER.has(bits[at + 2]?.word)));
    if (WIDE.has(word) || letters || (/^(?:every|all|har|हर)$/.test(word) && /^(?:days?|din|दिन|roz|रोज़?)$/.test(next))) out.push({ from, day: null, at });
  });
  // "Monday to Friday": the days between are said too.
  for (let k = out.length - 1; k > 0; k--) if (out[k].at - out[k - 1].at === 2 && RANGE.has(bits[out[k].at - 1].word)) out.push({ from: out[k - 1].from, day: null, at: out[k - 1].at });
  return out;
}

export function evidence(heard: Listener) {
  const text = heard.text.replace(/(?<=\d\s?|\p{L}\s)([ap])\s?\.\s?m(?!\p{L})/gu, '$1 m'), at = new Map(heard.tokens.map(t => [t.from, t.word]));
  // Words as names.ts knows them, "4.30" and the signs in one row; "p.m." is "pm".
  const bits: Bit[] = []; for (const m of text.matchAll(/\d{1,2}[:.]\d\d(?!\d)|\p{L}[\p{L}\p{M}]*|\d+|[^\s\p{L}\p{N}]/gu)) { const word = at.get(m.index) ?? m[0], had = bits.at(-1); if (word === 'm' && had && /^[ap]$/.test(had.word) && /^\d|baje|clock/.test(bits.at(-2)?.word ?? '')) had.word += 'm'; else bits.push({ word: /[:.]/.test(m[0]) ? m[0] : word, from: m.index }); }
  const hours = hoursIn(bits), days = daysIn(bits);
  return {
    /** The hour was said, but nothing about the half of the day. */
    bare(start: string): boolean { const t = minutes(start); return hours.some(h => h.value === null && h.clock === t % 720) && !hours.some(h => h.value === t); },
    /** What was plainly said of each of these classes. */
    of: (classes: readonly Class[]) => plainly(heard, text, bits, hours, days, classes),
  };
}
function plainly(heard: Listener, text: string, bits: Bit[], hours: Hour[], days: { from: number; day: string | null }[], classes: readonly Class[]) {
  const names = [...new Set(classes.map(c => c.name).filter(n => n !== null))];
  type Place = { name: string; from: number; to: number };
  const places: Place[] = names.flatMap(name => heard.find(name).map(p => ({ name, ...p }))).sort((a, b) => a.from - b.from), groups: { names: Set<string>; from: number; to: number }[] = [];
  for (const p of places) { const g = groups.at(-1); if (g && (p.from < g.to || bits.filter(b => b.from >= g.to && b.from < p.from).every(b => LINK.has(b.word)))) { g.names.add(p.name); g.to = Math.max(g.to, p.to); } else groups.push({ names: new Set([p.name]), from: p.from, to: p.to }); }
  const words = (from: number, to: number) => bits.filter(b => b.from >= from && b.from < to).map(b => b.word), tail = groups.at(-1)?.to ?? 0, forAll = bits.find(b => b.from >= tail && ALL.has(b.word))?.from ?? Infinity;
  /** What is said of a class: from its name to the next one's or, where the hour (the day) is said before the first name, from the name before it to its own; and what is said of all of them at the end. */
  const near = (c: Class, first: number | undefined) => { const before = first !== undefined && groups.length > 0 && first < groups[0].from; return [...groups.flatMap((g, i) => (g.names.has(c.name!) ? [before ? { from: groups[i - 1]?.to ?? 0, to: g.to } : { from: g.from, to: groups[i + 1]?.from ?? Infinity }] : [])), { from: forAll, to: Infinity }]; };
  const inside = (spans: { from: number; to: number }[], from: number) => spans.some(s => from >= s.from && from < s.to), found = (c: Class) => groups.some(g => c.name !== null && g.names.has(c.name)), alone = names.length < 2 && classes.every(c => c.name === names[0] || classes.length === 1);
  return {
    hour(c: Class): boolean {
      const start = minutes(c.start!), mine = hours.filter(h => h.value === start); if (!mine.length) return false; if (alone) return true;
      // Which class is meant is not known: plain only when no other could be.
      if (!found(c)) return classes.filter(o => o.start === c.start).length === 1 && !hours.some(h => h.value === null && h.clock === start % 720);
      const spans = near(c, hours[0].from); return mine.some(h => inside(spans, h.from)) || spans.some(s => { const w = words(s.from, s.to); return w.some((x, i) => SAME.has(x) && TIME.has(w[i + 1])); });
    },
    days(c: Class): boolean {
      if (!days.length) return false; const spans = near(c, days[0].from), again = spans.some(s => words(s.from, s.to).some(x => SAME.has(x))), wide = days.some(d => d.day === null);
      if (!wide && !again && !c.days.every(d => days.some(s => s.day === d))) return false; if (alone || !found(c) || again) return true;
      if (days.some(d => inside(spans, d.from))) return true;
      const first = groups[0].from; if (days[0].from < first && !days.some(d => d.from > first)) return true; // "On Monday: ..., ..."
      return places.some(p => { if (p.name !== c.name || !text.includes('\n')) return false; const from = text.lastIndexOf('\n', p.from) + 1, end = text.indexOf('\n', p.from); return days.some(d => d.from >= from && (end < 0 || d.from < end)); }); // a row of a table
    },
  };
}
