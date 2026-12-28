// Other children's names on a child's page: "a classmate" when it is shown, with the children the academy has today (V6-R-84, V6-GAP-22). The review itself keeps the words as said.
// Two readers, one after the other: the one that finds spellings and other scripts (P343's, used by the server too), then THE rule of the app (src/shared/childNames.ts). What still names a child is not shown.
import type { Words } from '../../library';
import { PLAIN_ENGLISH, childNamesOf, namesIn } from '../../shared/childNames';
import { disguise, soundsLike } from '../../../supabase/functions/_shared/review/names';

export type KnownChild = { id: string; name: string; /** Left the academy: their name still does not belong on another child's page. */ left?: boolean };
export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';
const others = (children: readonly KnownChild[], own: string) => childNamesOf(children.filter(c => c.id !== own)), nameOf = (children: readonly KnownChild[], own: string) => children.find(c => c.id === own)?.name ?? null;
export const namesAnother = (text: string, children: readonly KnownChild[], own: string): boolean => namesIn(text, others(children, own), nameOf(children, own)).certain;
/** Behind these a person stands, also one whose name is a word ("with joy", "pushed iris"). Hiding a word too much costs little on a child's page. */
const TO_A_PERSON = '(?:with|to|by|near|beside|behind|against|from|and|helped|helping|asked|told|pushed|pulled|hit|kicked|hugged|followed|chased|taught|joined|partnered|copied|watched|teased|bit)';
const PLAIN: ReadonlySet<string> = new Set([...PLAIN_ENGLISH, 'joy', 'hope', 'faith', 'grace', 'dawn', 'summer', 'winter', 'honey', 'pearl', 'ruby', 'lily', 'daisy', 'iris']);
const BEHIND_A_NAME = new RegExp(`(?<![\\p{L}])${TO_A_PERSON}\\s+$`, 'iu'), DOES = /^\s+(?:was|is|did|didn|does|has|had|needs|needed|got|seemed|found|loved|enjoyed|helped|tried|struggled|made|kept|felt|looked|became|played|jumped|ran|walked|worked|asked|came|sat|stood|could|wants)(?!\p{L})/iu;
/** "Had joy today, drew a rose": a word in small letters that is also a name, where no person stands. */
export const onlyAWord = (text: string, from: number, to: number): boolean => PLAIN.has(text.slice(from, to)) && !BEHIND_A_NAME.test(text.slice(0, from)) && !DOES.test(text.slice(to));
type Mention = { from: number; to: number; /** Whom it may be. Empty: a name nobody on the list has. */ ids: string[] };
/** Where somebody stands in the words, in any spelling or script the reader of names knows. */
export function mentionsIn(text: string, children: readonly KnownChild[]): Mention[] {
  const book = disguise(children.map(c => ({ id: c.id, names: [c.name] }))), hidden = book.hide(text), out: Mention[] = [];
  for (const m of hidden.text.matchAll(/\bChild [A-Z]{1,2}(?![A-Za-z])/g)) {
    const who = book.who(m[0]), [from, end] = hidden.back(m.index, m.index + m[0].length); if (!who || from < (out[out.length - 1]?.to ?? 0)) continue; let to = end, ids = who.ids;
    if (!ids.length && /(?<!\p{L})(?:the|our|an?)\s+(?:\p{Lu}\p{L}*\s+)*$/iu.test(text.slice(0, from))) continue; // "The Sock Race"
    if (onlyAWord(text, from, end)) continue;
    // "Mira S" beside "Mira K": the initial says who, and goes with the name.
    const initial = ids.length > 1 ? /^\s+(\p{L})(?![\p{L}\p{M}])(?:\.(?=\s+\p{Ll}))?/u.exec(text.slice(end)) : null, meant = initial && children.filter(c => ids.includes(c.id) && c.name.trim().split(/\s+/).slice(1).some(p => p.replace('.', '').toLowerCase() === initial[1].toLowerCase()));
    if (meant?.length) { ids = meant.map(c => c.id); to = end + initial![0].length; }
    out.push({ from, to, ids });
  }
  return out;
}
const INDIAN = /[\u0900-\u0D7F]/, WORD = /[\p{L}\p{M}]+/gu, POINTS = /^\s*(?:ने|को|का|की|के|से|और|भी|साथ|નો|ને|ની|ला|नी|चा|ची)(?![\p{L}\p{M}])/u;
const bones = (w: string) => soundsLike(w).replace(/[aeiouy]/g, '');
/** नील for Neil: a name the speech service wrote in Indian letters, which nobody has confirmed. Among Latin words every such word is one, unless it is this child; in a Hindi sentence one that has the consonants of a classmate's name and stands like a name. */
function inIndianLetters(text: string, children: readonly KnownChild[], own: string, mate: string): string {
  const mixed = /[A-Za-z]{3}/.test(text), mine = new Set(partsOf(children.find(c => c.id === own)?.name).map(bones)), theirs = new Set(children.filter(c => c.id !== own).flatMap(c => partsOf(c.name)).map(bones).filter(b => b.length > 1));
  return text.replace(WORD, (w, at: number) => { if (!INDIAN.test(w)) return w; const b = bones(w); return mine.has(b) || !(mixed || (theirs.has(b) && POINTS.test(text.slice(at + w.length)))) ? w : mate; });
}
const partsOf = (name = '') => name.split(/[^\p{L}\p{M}]+/u).filter(p => [...p].length > 1);
/** The words with every other child as "a classmate"; null when a name is left that cannot be taken out. */
export function classmates(text: string, children: readonly KnownChild[], own: string, t: Words): string | null {
  const mate = t('memory.a-classmate'), found = mentionsIn(text, children), named = found.some(m => m.ids.includes(own)), strangers = found.filter(m => !m.ids.length);
  // A nickname that begins a line of this page: the coach said it is this child. Beside the child's own name, or after "she", it is somebody else.
  const nickname = strangers[0]?.from === 0 && (!named || /(?:ed|ing)$/.test(text.slice(0, strangers[0].to)) /* "Shared with Mira": no name at all */) ? strangers[0] : null;
  let out = '', at = 0;
  for (const m of found) { out += text.slice(at, m.from) + (m.ids.includes(own) || m === nickname ? text.slice(m.from, m.to) : mate); at = m.to; }
  out += text.slice(at);
  const theirs = others(children, own), mine = nameOf(children, own), ours = new Set((mine ?? '').toLocaleLowerCase().split(/\s+/));
  const words = children.filter(c => c.id !== own).map(c => firstName(c.name)).filter(n => [...n].length > 1 && !ours.has(n.toLocaleLowerCase())).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (words.length) out = out.replace(new RegExp(`(?<=(?<![\\p{L}])${TO_A_PERSON}\\s+)(?:${words.join('|')})(?![\\p{L}\\p{M}])`, 'giu'), mate);
  out = inIndianLetters(out, children, own, mate);
  const passed = new Set<string>(); // "drew a rose", in small letters and not where a person stands: a word, also beside a Rose
  for (let i = 0; i < 20; i++) {
    const left = namesIn(passed.size ? out.replace(/[\p{L}\p{M}]+/gu, w => (passed.has(w) ? '' : w)) : out, theirs, mine); if (!left.certain) return capitalLike(text, out);
    if (left.word && PLAIN.has(left.word)) { passed.add(left.word); continue; }
    if (!left.word) return null; const next = out.replace(left.word, mate); if (next === out) return null; out = next;
  }
  return null;
}
const capitalLike = (from: string, to: string) => (/^\p{Lu}/u.test(from) ? to.charAt(0).toLocaleUpperCase() + to.slice(1) : to);
