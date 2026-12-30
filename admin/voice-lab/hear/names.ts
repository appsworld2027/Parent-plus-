// Names right (VL-B-07): of the listed names that were really said, how many were heard right. Not whether the app would be sure which child is meant.
import { disguise } from '../../../supabase/functions/_shared/review/names.ts';
import { otherLetters, sameWord } from './same.ts';

const WORD = /[\p{L}\p{M}\p{N}]+/gu, plain = (w: string) => w.toLowerCase(), words = (t: string): string[] => t.normalize('NFC').match(WORD) ?? [];
/** Written onto a name. */
const ENDINGS = 'ने को से के का की में जी ne ko se ke ji s'.split(' ');
const without = (w: string): string[] => ENDINGS.filter(e => w.endsWith(e) && w.length - e.length > 2).map(e => w.slice(0, -e.length));
/** Letter by letter, or the same sound in the letters of the other language. "Meera" for "Mira" is not heard right: the app would have to ask. */
const right = (a: string, b: string) => a === b || (otherLetters(a, b) && sameWord(a, b));

/** One time a name was said. `as`: its words as they were said, an ending taken off. */
type Said = { name: string; as: string[] };
function saidIn(truth: string, list: readonly { name: string; parts: string[] }[]): Said[] {
  const raw = words(truth), low = raw.map(plain), out: Said[] = [], who = disguise(list.map((n, i) => ({ id: String(i), names: [n.name] })));
  // Names that are words too ("May", "खुशी"): the app's own rules say whether the word stands there like a name. The same rules know the other usual ways to write a name.
  const found = who.hide(truth.normalize('NFC')).labels.flatMap(l => who.who(l) ?? []).filter(w => !w.word), everyday = list.map(n => { const w = disguise([{ id: 'x', names: [n.name] }]), h = w.hide(plain(n.name)); return h.labels.some(l => w.who(l)?.word); });
  for (let i = 0; i < raw.length;) {
    const all: { name: string; as: string[]; good: number }[] = [], take = (name: string, as: string[], good: number) => { all.push({ name, as, good }); };
    list.forEach(({ name, parts }, n) => {
      if (everyday[n] && !found.some(w => words(w.said).includes(raw[i]))) return;
      for (const count of new Set([parts.length, 1])) {
        const own = low.slice(i, i + count); if (own.length < count) continue; const last = count - 1, ends = without(own[last]).find(w => right(w, parts[last]));
        if (own.every((w, k) => w === parts[k])) take(name, own, 4); else if (own.every((w, k) => right(w, parts[k]))) take(name, own, 3); else if (ends && own.slice(0, last).every((w, k) => right(w, parts[k]))) take(name, [...own.slice(0, last), ends], 2); else if (own.every((w, k) => sameWord(w, parts[k]))) take(name, own, 1);
      }
      if (found.some(w => w.ids.length === 1 && w.ids[0] === String(n) && w.said === raw[i])) take(name, [low[i]], 0);
    });
    /* The longest, then the closest (a whole name before a shorter one and an ending), then the first on the list. */ const b = all.sort((x, y) => y.as.length - x.as.length || y.good - x.good)[0]; if (b) { out.push({ name: b.name, as: b.as }); i += b.as.length; } else i++;
  }
  return out;
}

export type Names = { /** How often a listed name was said. */ said: number; /** How often it was heard right. */ right: number; lost: string[]; /** Heard in another spelling. */ asked: string[] };
/** Null: no listed name was said. */
export function namesRight(truth: string, heard: string, names: readonly string[]): Names | null {
  const list = [...new Map(names.map(n => ({ name: n.trim(), parts: words(n).map(plain) })).filter(n => n.parts.length).map(n => [n.parts.join(' '), n] as const)).values()]; if (!list.length) return null;
  const said = saidIn(truth, list), b = words(heard).map(plain), listed = [...new Set(list.flatMap(n => n.parts))]; if (!said.length) return null;
  const at = (s: Said, j: number, is: (a: string, b: string) => boolean) => s.as.every((w, k) => { const h = b[j + k]; return h !== undefined && (is(w, h) || (k === s.as.length - 1 && /* a listed name in any letters is that name, not this one and an ending */ !listed.some(p => right(p, h)) && without(h).some(x => is(w, x)))); });
  // In the order they were said, as many as fit; each word heard serves one name.
  const d = Array.from({ length: said.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = said.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = Math.max(d[i + 1][j], d[i][j + 1], at(said[i], j, right) ? 1 + d[i + 1][Math.min(b.length, j + said[i].as.length)] : 0);
  const used = new Set<number>(), left: Said[] = []; const use = (s: Said, j: number) => s.as.forEach((_, k) => used.add(j + k));
  for (let i = 0, j = 0; i < said.length;) { const s = said[i]; if (j < b.length && at(s, j, right) && d[i][j] === 1 + d[i + 1][Math.min(b.length, j + s.as.length)]) { use(s, j); j += s.as.length; i++; } else if (j < b.length && d[i][j] === d[i][j + 1]) j++; else { left.push(s); i++; } }
  const asked: string[] = [], lost: string[] = [];
  for (const s of left) { const j = b.findIndex((_, n) => !s.as.some((_w, k) => used.has(n + k)) && at(s, n, sameWord)); if (j < 0) lost.push(s.name); else { use(s, j); asked.push(s.name); } }
  return { said: said.length, right: said.length - left.length, lost, asked };
}
