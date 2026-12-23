// THE rule for "does this text name a child?" (V6-R-26, AGENTS.md A8). Every way words can reach a group or another child's parent uses it: feedback, voice review, class messages,
// cancel, move and put-back notices, the month card. The database holds the same rule (supabase/candidates/202612231930_v6_child_names.sql); tests/child-names-db.test.ts runs one corpus through both.
// Any part of a name of 2 letters or more counts, as a whole word: "S. Anand" is "Anand", "Om" is a name. Accents, look-alike letters and capitals make no difference, in any script.
// Not found: nicknames and misspellings. No refusal says the name.
import { SEPARATOR_RANGES, foldText, joinSingleLetters, nameKey } from '../coachpage/validate';

const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SPLIT = new RegExp(`[${SEP}]+`, 'u');
/** Small words every sentence needs. As a name ("An", "Will", "May") they count only with a capital: otherwise a class with a Will could never be written "we will draw". Same list in the database. */
export const SMALL_WORDS: readonly string[] = 'am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your'.split(' ');
const SMALL = new Set(SMALL_WORDS);
/** Endings written onto a name in Hindi and Marathi. For a name of two letters only these count, so "मी" is not found in "मीठा". Same list in the database. */
export const ENDINGS: readonly string[] = 'ने को का की के से में पर ला चा ची चे च्या नी जी'.split(' ');
const LETTER_SIGN = /^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962\u0963\u0A01-\u0A03\u0A3C-\u0A51\u0A70\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0ACD\u0AE2\u0AE3]/;
/** A name as Indian scripts write it in a sentence: with its ending on it (मीराने, மீராவின்). In Devanagari, Gurmukhi and Gujarati a vowel sign after the name makes another name (आरव, आरवी), not an ending. */
function written(word: string, name: string): boolean {
  if (word === name) return true;
  return [name, name.replace(/[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$/, '')].some(stem => {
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
  for (const m of raw.matchAll(AS_WRITTEN)) { plain(raw.slice(from, m.index)); order.push(m[0]); from = m.index + m[0].length; }
  plain(raw.slice(from)); return { order, joined };
}
type Parts = { keys: Set<string>; whole: string };
const known = new Map<string, Parts>();
function partsOf(name: string): Parts {
  const hit = known.get(name); if (hit) return hit;
  // "Anne-Marie" is also written Annemarie.
  const { order } = wordsOf(name), closed = name.split(/\s+/).filter(w => /[^-]-[^-]/.test(w)).flatMap(w => wordsOf(w.replace(/-/g, '')).order), parts = { keys: new Set([...order, ...closed].filter(p => letters(p) >= 2)), whole: order.join(' ') };
  if (known.size >= 2000) known.clear();
  known.set(name, parts); return parts;
}

/** true: `text` names one of `children`. `own`: the name of the child it is for, when it goes to one family; that name, and a part another child shares with it, are theirs to read. */
export function namesAChild(text: string, children: readonly string[], own?: string | null): boolean {
  if (!text.trim() || !children.length) return false;
  const said = text.replace(APP_DATE, '$1').replace(/['’]s(?![A-Za-z0-9])/gi, ''), mine = own ? partsOf(own) : null, { order, joined } = wordsOf(said), words = new Set([...order, ...joined]), running = ` ${order.join(' ')} `;
  // "Oms brush": an s without its apostrophe. Not when that makes a word of its own ("his" from "Hi").
  const heard = (p: string) => words.has(p) || (words.has(`${p}s`) && !SMALL.has(`${p}s`));
  const indian = order.filter(w => INDIAN.test(w));
  // A word that is this child's own name, or a longer form of it, is not the other child's.
  const inIndian = (p: string) => indian.some(w => written(w, p) && ![...(mine?.keys ?? [])].some(q => letters(q) >= letters(p) && written(w, q)));
  const capitals = new Set(split(foldText(said)).filter(w => [...w][0] !== [...w][0].toLowerCase()).map(nameKey));
  return children.some(child => {
    const its = partsOf(child);
    // The whole name of a child who shares a first name: "Mira K" in a note for Mira S.
    if (its.whole.includes(' ') && running.includes(` ${its.whole} `) && !(mine && ` ${mine.whole} `.includes(` ${its.whole} `))) return true;
    return [...its.keys].some(p => !mine?.keys.has(p) && (SMALL.has(p) ? capitals.has(p) : INDIAN.test(p) ? inIndian(p) : heard(p)));
  });
}
/** What families read in place of a class name that names a child ("Mira and Kabir"). */
export const YOUR_CLASS = 'your class';
export const classNameForFamilies = (name: string, children: readonly string[]): string => (namesAChild(name, children) ? YOUR_CLASS : name);
