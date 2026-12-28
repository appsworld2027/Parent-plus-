// Other children's names on a child's page: "a classmate" when it is shown, with the children the academy has today (V6-R-84, V6-GAP-22). The review itself keeps the words as said.
// Two readers, one after the other: the one that finds spellings and other scripts (P343's, used by the server too), then THE rule of the app (src/shared/childNames.ts). What still names a child is not shown.
import type { Words } from '../../library';
import { childNamesOf, namesIn } from '../../shared/childNames';
import { disguise } from '../../../supabase/functions/_shared/review/names';

export type KnownChild = { id: string; name: string; /** Left the academy: their name still does not belong on another child's page. */ left?: boolean };
export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';
const others = (children: readonly KnownChild[], own: string) => childNamesOf(children.filter(c => c.id !== own)), nameOf = (children: readonly KnownChild[], own: string) => children.find(c => c.id === own)?.name ?? null;
export const namesAnother = (text: string, children: readonly KnownChild[], own: string): boolean => namesIn(text, others(children, own), nameOf(children, own)).certain;
/** The words with every other child as "a classmate"; null when a name is left that cannot be taken out. */
export function classmates(text: string, children: readonly KnownChild[], own: string, t: Words): string | null {
  const mate = t('memory.a-classmate'), list = children.map(c => ({ id: c.id, names: [c.name] })), book = disguise(list), hidden = book.hide(text);
  let out = '', at = 0;
  for (const m of hidden.text.matchAll(/\bChild [A-Z]{1,2}(?![A-Za-z])/g)) {
    const who = book.who(m[0]), [from, to] = hidden.back(m.index, m.index + m[0].length); if (!who) continue;
    // Not on the list at all: a helper, a toy, a word with a capital. THE rule below decides.
    const keep = who.ids.includes(own) || (!who.ids.length && who.unknown !== null);
    out += text.slice(at, from) + (keep ? text.slice(from, to) : mate); at = to;
  }
  out += text.slice(at);
  const theirs = others(children, own), mine = nameOf(children, own);
  for (let i = 0; i < 20; i++) {
    const found = namesIn(out, theirs, mine); if (!found.certain) return capitalLike(text, out);
    if (!found.word) return null; const next = out.replace(found.word, mate); if (next === out) return null; out = next;
  }
  return null;
}
const capitalLike = (from: string, to: string) => (/^\p{Lu}/u.test(from) ? to.charAt(0).toLocaleUpperCase() + to.slice(1) : to);
