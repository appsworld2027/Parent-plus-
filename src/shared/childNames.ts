// THE rule for "does this text name a child?" (V6-R-26, AGENTS.md A8). Every way words can reach a group or another child's parent uses it: feedback, voice review, class messages,
// cancel, move and put-back notices, the month card. The database holds the same rule (supabase/candidates/202612231930_v6_child_names.sql); tests/child-names-db.test.ts runs one corpus through both.
// Any part of a name of 2 letters or more counts, as a whole word: "S. Anand" is "Anand", "Om" is a name. Accents, look-alike letters and capitals make no difference, in any script.
// The normal ways to write one name are one name: with or without its space, hyphen or apostrophe, and in Indian scripts whichever length of vowel, dot or nasal sign (202612231997).
// Not found: nicknames and misspellings. No refusal says the name.
import { SEPARATOR_RANGES, foldText, joinSingleLetters, nameKey } from '../coachpage/fold';

const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SPLIT = new RegExp(`[${SEP}]+`, 'u');
/** Small words every sentence needs. As a name ("An", "Will", "May") they count only with a capital: otherwise a class with a Will could never be written "we will draw". Same list in the database. */
export const SMALL_WORDS: readonly string[] = 'am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your'.split(' ');
const SMALL = new Set(SMALL_WORDS);
/** Endings written onto a name in Hindi and Marathi. For a name of two letters only these count, so "मी" is not found in "मीठा". Same list in the database. */
export const ENDINGS: readonly string[] = 'ने को का की के से में पर ला चा ची चे च्या नी जी'.split(' ');
const LETTER_SIGN = /^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962\u0963\u0A01-\u0A03\u0A3C-\u0A51\u0A70\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0ACD\u0AE2\u0AE3]/;
// One form for the spellings that vary: a long i or u for a short one (अदिति, अदितीचा), no dot under a letter (ज़ोया, जोया), one nasal sign (आँचल, नन्दिनी), and a Malayalam last letter as it stands before an ending (അരുൺ, അരുണിന്റെ). Same steps in the database (name_canon).
const SHORT = 'िुিুਿੁિુିୁ', LONG = 'ीूীূੀੂીૂୀୂ', DOTS = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]/g, CHILLU: Record<string, string> = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
const LENGTHS = new RegExp(`[${SHORT}]`, 'g');
const canon = (w: string) => w.replace(/[ऩऱऴ]/g, c => ({ 'ऩ': 'न', 'ऱ': 'र', 'ऴ': 'ळ' })[c]!).replace(DOTS, '').replace(LENGTHS, c => [...LONG][[...SHORT].indexOf(c)]).replace(/ँ/g, 'ं').replace(/[ङञणनम]्(?=[क-ह])/g, 'ं').replace(/[ൺൻർൽൾൿ]/g, c => CHILLU[c]);
/** A name as Indian scripts write it in a sentence: with its ending on it (मीराने, மீராவின்). In Devanagari, Gurmukhi and Gujarati a vowel sign after the name makes another name (आरव, आरवी), not an ending. */
function written(word: string, name: string): boolean {
  if (word === name) return true;
  return [name, name.replace(/[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$/, ''), name.replace(/ം$/, 'മ').replace(/ం$/, 'మ').replace(/ಂ$/, 'ಮ')].some(stem => {
    if (!word.startsWith(stem) || word === stem) return false;
    const rest = word.slice(stem.length); if (ENDINGS.includes(rest) || (rest[0] === 'ा' && ENDINGS.includes(rest.slice(1)))) return true;
    return letters(stem) >= 3 && !LETTER_SIGN.test(rest);
  });
}
/** The date as the app itself writes it into a notice ("Wed 5 May"): a child called May is not named by it. */
const APP_DATE = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? (\d{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/g;
const letters = (s: string) => [...s].length;
const split = (s: string) => s.split(SPLIT).filter(Boolean);
// In Indian and neighbouring scripts a vowel sign makes the name (आरव and आरवी are two children), and the shared key drops signs: these words are compared as they are written.
const AS_WRITTEN = new RegExp(`[^${SEP}]*[\\u0900-\\u109F\\u1780-\\u17FF][^${SEP}]*`, 'gu');
const INDIAN = /[\u0900-\u109F\u1780-\u17FF]/;
const UNSEEN = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
/** The words of a text, in order, each in the one form names are compared in; and the words that dotted or spaced letters make (A a r a v). */
function wordsOf(text: string): { order: string[]; joined: string[] } {
  const raw = text.replace(UNSEEN, '').normalize('NFC').toLowerCase(), order: string[] = [], joined: string[] = []; let from = 0;
  const plain = (s: string) => { if (split(s).length || /\S/.test(s)) { const key = nameKey(s); order.push(...split(key)); joined.push(...split(joinSingleLetters(key))); } };
  for (const m of raw.matchAll(AS_WRITTEN)) { plain(raw.slice(from, m.index)); order.push(canon(m[0])); from = m.index + m[0].length; }
  plain(raw.slice(from)); return { order, joined };
}
// Words side by side that make one ("Sai Ram", Sairam). `min`: letters each must have. Never across what stands between two children, never with a number, a small word or an ending: "a run" is not Arun.
const joinable = (w: string, min: number) => letters(w) >= min && !w.includes('\u0001') && !/^[0-9]+$/.test(w) && !SMALL.has(w) && !ENDINGS.includes(w);
function runsOf(words: string[], min: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) for (let j = i, run = ''; j < i + 3 && j < words.length && joinable(words[j], min); j++) { run += words[j]; if (j > i) out.push(run); }
  return out;
}
/** "Anne-Marie" and "D’Souza" closed up: Annemarie, DSouza. */
const closedUp = (text: string) => text.split(/\s+/).filter(w => /[^-'’][-'’][^-'’]/.test(w)).flatMap(w => wordsOf(w.replace(/[-'’]/g, '')).order);
type Parts = { keys: Set<string>; first: string | undefined; order: string[]; whole: string };
/** On a list these say which class, not who ("Riya Class 4"), unless the name starts with them. Same list in the database. */
export const LIST_WORDS: readonly string[] = ['class', 'batch', 'group', 'new'];
const NOT_NAMES = new Set(LIST_WORDS);
const known = new Map<string, Parts>();
function partsOf(name: string): Parts {
  const hit = known.get(name); if (hit) return hit;
  const { order } = wordsOf(name), closed = [...closedUp(name), ...runsOf(order.filter(w => !NOT_NAMES.has(w)), 2)], isPart = (p: string) => letters(p) >= 2 && !/^[0-9]+$/.test(p), first = order.find(isPart);
  const parts = { keys: new Set([...order, ...closed].filter(p => isPart(p) && (p === first || !NOT_NAMES.has(p)))), first, order, whole: order.join(' ') };
  if (known.size >= 2000) known.clear();
  known.set(name, parts); return parts;
}

// The app's own opening of a notice, and what stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
const OPENING = /^\s*(?:Class update|Holiday|Reminder):/, APART = '\u0001\u0001', BETWEEN = /[,;:!?()&/+|\n\r•–—।॥，。、]|\s-\s|(?<=[^\s.]{2})\.(?=\s|$)/g;
/** The words left when this child's own name, written in full (first name and then more of it), is taken out. */
function withoutOwn(order: string[], own: string[]): string[] {
  const ours = (w: string) => own.some(q => w === q || (INDIAN.test(w) && letters(q) >= 2 && written(w, q))), rest: string[] = [];
  for (let i = 0; i < order.length;) {
    let j = i; if (order[i] === own[0]) { j = i + 1; while (j < order.length && ours(order[j])) j++; }
    if (j - i >= 2) i = j; else rest.push(order[i++]);
  }
  return rest;
}

/** A child of the list. One who has left is named only by a word with a capital, where the script has capitals: else "a joy to teach" could never be written again (P125, provisional). */
export type ChildName = string | { name: string; left?: boolean };
/** From rows that say when a child was archived. */
export const childNamesOf = (rows: readonly { name: string; archived_at?: string | null; left?: boolean }[]): ChildName[] => rows.map(r => (r.left || r.archived_at ? { name: r.name, left: true } : r.name));

/** true: `text` names one of `children`. `own`: the name of the child it is for, when it goes to one family; that name, and a last name another child shares with it, are theirs to read. */
export function namesAChild(text: string, children: readonly ChildName[], own?: string | null): boolean {
  if (!text.trim() || !children.length) return false;
  const said = text.replace(OPENING, '').replace(APP_DATE, '$1').replace(/['’]s(?![A-Za-z0-9])/gi, '').replace(BETWEEN, ` ${APART} `), mine = own ? partsOf(own) : null, { order, joined } = wordsOf(said);
  const capitals = new Set(split(foldText(said)).filter(w => [...w][0] !== [...w][0].toLowerCase()).map(nameKey));
  const big = (list: string[]) => list.map(w => (capitals.has(w) || INDIAN.test(w) ? w : APART)), together = (list: string[]) => [...runsOf(list, 3), ...runsOf(big(list), 2)];
  const shut = closedUp(said);
  const hears = (list: string[], theirs: string[]) => {
    const words = new Set(list), indian = list.filter(w => INDIAN.test(w));
    return (p: string) => SMALL.has(p) ? words.has(p) && capitals.has(p)
      // A word that is this child's own name, or a longer form of it, is not the other child's.
      : INDIAN.test(p) ? indian.some(w => written(w, p) && !theirs.some(q => letters(q) >= letters(p) && written(w, q)))
      // "Oms brush": an s without its apostrophe. Not when that makes a word of its own ("his" from "Hi").
      : words.has(p) || (words.has(`${p}s`) && !SMALL.has(`${p}s`));
  };
  const theirs = [...(mine?.keys ?? [])], rest = mine && withoutOwn(order, mine.order), here = { order, heard: hears([...order, ...joined, ...shut, ...together(order)], theirs), alone: rest && hears(rest, []) };
  // The same with the capitalised words only, for children who have left.
  const gone = children.some(c => typeof c !== 'string' && c.left) ? { order: big(order), heard: hears([...big(order), ...joined.filter(w => !order.includes(w)), ...said.split(/\s+/).filter(w => /^\p{Lu}/u.test(w)).flatMap(closedUp), ...runsOf(big(order), 2)], theirs), alone: rest && hears(big(rest), []) } : here;
  return children.some(child => {
    const its = partsOf(typeof child === 'string' ? child : child.name), { order: words, heard, alone } = typeof child !== 'string' && child.left ? gone : here, running = ` ${words.join(' ')} `;
    // The whole name of a child who shares a first name: "Mira K" in a note for Mira S.
    if (its.whole.includes(' ') && running.includes(` ${its.whole} `) && !(mine && ` ${mine.whole} `.includes(` ${its.whole} `))) return true;
    // Another child's first name that is this child's last name: "Dev helped Aarav" in a note for Aarav Dev.
    if (mine && alone && its.first && its.first !== mine.first && mine.keys.has(its.first) && alone(its.first)) return true;
    return [...its.keys].some(p => !mine?.keys.has(p) && heard(p));
  });
}
/** What families read in place of a class name that names a child ("Mira and Kabir"). */
export const YOUR_CLASS = 'your class';
export const classNameForFamilies = (name: string, children: readonly ChildName[]): string => (namesAChild(name, children) ? YOUR_CLASS : name);
