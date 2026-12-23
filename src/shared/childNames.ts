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
/** Endings written onto a name in Hindi and Marathi (मीराने, कबीरको). Same list in the database. */
export const ENDINGS: readonly string[] = 'ने को का की के से में पर ला चा ची चे नी जी'.split(' ');
const letters = (s: string) => [...s].length;
const split = (s: string) => s.split(SPLIT).filter(Boolean);
// In Indian and neighbouring scripts a vowel sign makes the name (आरव and आरवी are two children), and the shared key drops signs: these words are compared as they are written.
const AS_WRITTEN = new RegExp(`[^${SEP}]*[\\u0900-\\u109F\\u1780-\\u17FF][^${SEP}]*`, 'gu');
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
  const { order } = wordsOf(name), parts = { keys: new Set(order.filter(p => letters(p) >= 2)), whole: order.join(' ') };
  if (known.size >= 2000) known.clear();
  known.set(name, parts); return parts;
}

/** true: `text` names one of `children`. `own`: the name of the child it is for, when it goes to one family; that name, and a part another child shares with it, are theirs to read. */
export function namesAChild(text: string, children: readonly string[], own?: string | null): boolean {
  if (!text.trim() || !children.length) return false;
  const said = text.replace(/['’]s(?![A-Za-z0-9])/gi, ''), mine = own ? partsOf(own) : null, { order, joined } = wordsOf(said), words = new Set([...order, ...joined]), running = ` ${order.join(' ')} `;
  // "Oms brush": an s without its apostrophe. Not when that makes a word of its own ("his" from "Hi").
  const heard = (p: string) => words.has(p) || (words.has(`${p}s`) && !SMALL.has(`${p}s`)) || (/[\u0900-\u097F]/.test(p) && ENDINGS.some(e => words.has(p + e)));
  const capitals = new Set(split(foldText(said)).filter(w => [...w][0] !== [...w][0].toLowerCase()).map(nameKey));
  return children.some(child => {
    const its = partsOf(child);
    // The whole name of a child who shares a first name: "Mira K" in a note for Mira S.
    if (its.whole.includes(' ') && running.includes(` ${its.whole} `) && !(mine && ` ${mine.whole} `.includes(` ${its.whole} `))) return true;
    return [...its.keys].some(p => !mine?.keys.has(p) && (SMALL.has(p) ? capitals.has(p) : heard(p)));
  });
}
/** What families read in place of a class name that names a child ("Mira and Kabir"). */
export const YOUR_CLASS = 'your class';
export const classNameForFamilies = (name: string, children: readonly string[]): string => (namesAChild(name, children) ? YOUR_CLASS : name);
