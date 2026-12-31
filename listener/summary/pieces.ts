// From one stretch of speech to pieces that speak of one thing. Stretches are never joined, so nobody's praise reaches the next child (docs/product/class-listener/CONTRACT.md; ORDER.md, 3).
import type { Utterance } from '../core/types';
import { calledAt, personAt, type Known, type Names } from './guard';
import { alarm, calls, isKnown, notOf, notOfTwo, plain, same } from './words';

/** c: the word in the one spelling of the rules; "@" a child of the list, "#" a word nobody knows, perhaps a name. at: its word in the stretch, to: its last word ("priya sharma"). */
export type Token = { c: string; at: number; to: number; kid: number | null; /** A name that is most likely this child's, but not surely: no line, and not "nothing heard" either. */ near: number | null; /** A listed child whose name is a word too, where nobody surely called or spoke of a person (decision 23a). */ perhaps?: number | null; /** A listed name, and nobody can say whose: two children share it, or it was heard as two words. It only takes lines away (decision 26a). */ some?: boolean; doubt: boolean; end: '' | '.' | '?' | ','; /** One full stop, and a space or nothing behind it: the speech surely ends here. */ stop: boolean; gap: number };
export type Piece = { u: Utterance; tokens: Token[]; /** The tokens as one text, for the patterns. */ s: string; /** Children in it, each once. */ kids: number[]; /** Several children, joined by "and": what is said is said of each. */ joined: boolean; question: boolean; /** More than one child stands in the stretch this was cut from, or a name stands alone beside it: whose it is nobody can say, so it gives no line about a child and never leaves (CONTRACT.md, decision 18). */ mixed: boolean; whole: Stretch };
/** All that was said up to a sure end, turn words included: praise is judged on this, never on a piece (CONTRACT.md, decision 22). */
export type Stretch = { s: string; tokens: Token[]; pieces: Piece[]; from: number; to: number; question: boolean; /** What followed at once took it back, or may have. */ taken: boolean };

const LONG = 12;
/** Seconds of silence that part what is said. */
export const SILENCE = 0.45;
/** Seconds in which the next words may still speak of the ones before. */
export const AT_ONCE = 1.5;
const TURN = /^(?:now|ab|abhi|next|chalo|ok|okay|phir|then|but|lekin|magar|and|aur)$/, FILLER = /^(?:accha|ok|okay|ji|haan|hey|oye|arre|so|and|aur|now|ab|chalo|hello|hi|yes|beta|please)$/;
/** Behind a silence these words go on with, or take back, what was said before it. */
const GOES_ON = /^(?:and|aur|or|ya|no|nahi|matlab)$/, goesOn = (tokens: Token[]) => GOES_ON.test(tokens[0]?.c ?? '') || (tokens[0]?.c === 'i' && tokens[1]?.c === 'mean');
const textOf = (tokens: Token[]) => tokens.map(t => t.c).join(' ');
const bare = (tokens: Token[]) => tokens.some(t => t.kid !== null) && tokens.every(t => t.kid !== null || FILLER.test(t.c));

function read(u: Utterance, names: Names, known: Known): Token[] {
  const starts: number[] = []; let text = ''; for (const w of u.words) { if (text) text += ' '; starts.push(text.length); text += w.text; }
  const found = names.find(text), raw: { w: string; from: number; to: number; at: number }[] = [];
  for (const [at, w] of u.words.entries()) for (const m of w.text.matchAll(/[\p{L}\p{M}\p{N}'’\p{Cf}]+/gu)) if (plain(m[0])) raw.push({ w: m[0], from: starts[at] + m.index, to: starts[at] + m.index + m[0].length, at });
  const out: Token[] = [], done = new Set<unknown>();
  /** Nothing but names: they are called out. */
  const called = raw.every(r => FILLER.test(same(r.w)) || found.some(x => x.from < r.to && r.from < x.to));
  for (const [k, r] of raw.entries()) {
    const word = u.words[r.at], first = raw[k - 1]?.at !== r.at, base = { at: r.at, to: r.at, near: null as number | null, doubt: word.doubtful, end: '' as Token['end'], stop: false, gap: first && r.at > 0 ? word.from - u.words[r.at - 1].to : 0 };
    if (raw[k + 1]?.at !== r.at) base.end = /[?？]\S*$/.test(word.text) ? '?' : /[.!…।]\S*$/.test(word.text) ? '.' : /,$/.test(word.text) ? ',' : '';
    if (raw[k + 1]?.at !== r.at) base.stop = /(?<![.!?？…।])[.!?？।]["'”’)]*$/.test(word.text);
    const f = found.find(x => x.from < r.to && r.from < x.to), rest = f ? (text.slice(r.from, Math.max(r.from, f.from)) + text.slice(Math.min(r.to, f.to), r.to)).replace(/^['’]s?$/, m => (m.length > 1 ? 's' : '')) : '';
    const person = f && (!f.word || (called && !isKnown(r.w)) || personAt(raw.slice(0, k).map(x => x.w), raw.slice(k + 1).map(x => x.w)) || calledAt(raw.slice(0, k).map(x => x.w), raw.slice(k + 1).map(x => x.w)));
    if (f && person) {
      if (done.has(f)) { const last = out[out.length - 1]; last.end = base.end; last.stop = base.stop; last.to = r.at; last.doubt ||= base.doubt; continue; }
      done.add(f); const kid = rest === '' || rest === 's' ? f.kid : null; out.push({ ...base, c: kid === null ? '#' : '@', kid, near: f.near, some: kid === null && f.near === null }); if (rest === 's') out.push({ ...base, c: 'ka', kid: null, gap: 0 }); continue;
    }
    const pair = (a?: { w: string }, b?: { w: string }) => !!a && !!b && names.listed(plain(a.w) + plain(b.w)) && !names.listed(plain(a.w)) && !names.listed(plain(b.w));
    const two = pair(raw[k - 1], r) || pair(r, raw[k + 1]), strange = (f && !f.word) || two, sure = known(r.w, raw[k - 1]?.w, raw[k + 1]?.w);
    // "Abhi" begins a new part of the speech; whoever is called so has no praise from it. "Bina" is "without", but where somebody is called or praised it is the girl.
    const word_ = same(r.w), read = sure || word_ === 'abhi' || (word_ === 'bina' && !calls(raw[k - 1]?.w ?? ''));
    out.push({ ...base, kid: null, near: f?.word ? null : f?.near ?? null, perhaps: f?.word ? f.near : null, some: two || (!!f && f.near === null), c: strange ? '#' : read ? word_ : alarm(r.w) ?? '#' });
  }
  return oneNot(out, u);
}
/** Every "not" in one spelling before a sign is read. Only the words of the rules change: a quote is cut from the stretch, by the places `at` and `to`. A silence or a comma between the two keeps them apart. */
function oneNot(tokens: Token[], u: Utterance): Token[] {
  const out: Token[] = [], said = (t?: Token) => (t && t.kid === null && t.near === null && t.at === t.to ? u.words[t.at].text.replace(/[^\p{L}\p{M}\p{N}'’]+/gu, '') : '');
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], next = tokens[i + 1], two = !t.end && !!next && next.gap < SILENCE ? notOfTwo(said(t), said(next)) : null, form = two ?? notOf(said(t)); if (!form) { out.push(t); continue; }
    const last = two ? next : t, all = { ...t, near: null, doubt: t.doubt || last.doubt };
    if (form.length === 1) out.push({ ...all, c: form[0], to: last.to, end: last.end, stop: last.stop }); else out.push({ ...all, c: form[0], end: '', stop: false }, { ...last, c: form[1], gap: two ? last.gap : 0 });
    if (two) i++;
  }
  return out;
}

const kidsOf = (tokens: Token[]) => [...new Set(tokens.flatMap(t => (t.kid === null ? [] : [t.kid])))];
/** "mira and kabir", "mira, kabir and zoya": all in one row, held together by a word. */
function inOneRow(tokens: Token[]): boolean {
  const at = tokens.flatMap((t, i) => (t.kid === null ? [] : [i])), row = tokens.slice(at[0], at[at.length - 1] + 1);
  return row.some(t => /^(?:and|aur)$/.test(t.c)) && row.every((t, i) => (t.kid === null ? /^(?:and|aur)$/.test(t.c) && i > 0 && row[i - 1].kid !== null : i === row.length - 1 || row[i + 1].kid === null || t.end === ','));
}

export function piecesOf(u: Utterance, names: Names, known: Known): Piece[] {
  const tokens = read(u, names, known); if (!tokens.length) return []; const cuts: Token[][] = [[]], stretch = [0], several = kidsOf(tokens).length > 1; let mixed = false;
  for (const [k, t] of tokens.entries()) {
    const now = cuts[cuts.length - 1], next = tokens[k + 1]?.c ?? '', before = tokens[k - 1]; let cut = false, sure = false;
    if (now.length) {
      const on = t.gap >= SILENCE && goesOn(tokens.slice(k)); if (before.stop && !on) cut = sure = true;
      else if (TURN.test(t.c)) {
        const own = tokens.slice(k + 1), stop = own.findIndex(x => TURN.test(x.c)), ahead = kidsOf(stop < 0 ? own : own.slice(0, stop));
        cut = t.c === 'next' ? !/^(?:class|time|week|lesson|session|month|day|baar)$/.test(next) && !/^(?:the|our|your|my|this)$/.test(before.c) : t.c === 'phir' ? !/^(?:se|bhi)$/.test(next) : /^(?:and|aur)$/.test(t.c) ? tokens[k + 1]?.kid != null && before.kid === null && kidsOf(now).length > 0 : /^(?:but|lekin|magar|then)$/.test(t.c) ? ahead.length > 0 : true;
      }
      if (!sure && !on && t.gap >= SILENCE && (several || tokens.length > LONG)) { const rest = tokens.slice(k), stop = rest.findIndex((x, i) => i > 0 && x.gap >= SILENCE), after = stop < 0 ? rest : rest.slice(0, stop); if (bare(now) || bare(after)) mixed ||= several; else cut = sure = true; }
    }
    if (cut) { cuts.push([t]); stretch.push(stretch[stretch.length - 1] + (sure ? 1 : 0)); } else now.push(t);
  }
  // Only a sure end parts two children. A turn ("now", "and") parts what is said, not who is meant; a word nobody knows right behind a turn may be one more child.
  const crowded = (n: number) => { const own = cuts.filter((_, i) => stretch[i] === n), kids = kidsOf(own.flat()).length; return kids > 1 || (kids > 0 && own.some((c, i) => i > 0 && c.slice(0, 2).some(t => t.c === '#'))); };
  // "kabir, ab ghutne modo": the correction behind the turn is still for the one who was called. Praise there is not: it may be for anybody.
  const out: Piece[] = [], wholes = Array.from({ length: stretch[stretch.length - 1] + 1 }, (_, n): Stretch => { const own = cuts.filter((_c, i) => stretch[i] === n).flat(), last = own[own.length - 1]; return { s: textOf(own), tokens: own, pieces: [], from: u.words[own[0].at].from, to: u.words[last.to].to, question: own.some(t => t.end === '?'), taken: false }; });
  for (let i = 0; i < cuts.length; i++) {
    let part = cuts[i]; const behind = cuts[i + 1], own = wholes[stretch[i]], crowd = crowded(stretch[i]);
    if (behind && stretch[i + 1] === stretch[i] && bare(part) && !/[.?]/.test(part[part.length - 1].end) && /^(?:ab|now)$/.test(behind[0].c) && !kidsOf(behind).length && !behind.some(t => t.c === '#' || /^(?:good|accha|acchi|acche|great|nice|well|shabash|wah|badhiya|kamaal|excellent|super|perfect|tum|you|aao|come|turn|bari)$/.test(t.c))) { part = [...part, ...behind]; i++; }
    const kids = kidsOf(part), piece: Piece = { u, tokens: part, s: textOf(part), kids, joined: kids.length > 1 && inOneRow(part), question: part.some(t => t.end === '?'), mixed: mixed || crowd, whole: own }; own.pieces.push(piece); out.push(piece);
  }
  return out;
}
/** "Very good mira", and at once in a stretch of its own "no, kabir": the second one takes the name back or shares the words. */
export function together(a: Piece[], b: Piece[]): void { const x = a[a.length - 1], y = b[0]; if (x && y && y.u.from - x.u.to < AT_ONCE && goesOn(y.tokens) && new Set([...x.kids, ...y.kids]).size > 1) x.mixed = y.mixed = true; }
/** Word for word as it was said, with its seconds. */
export function sourceOf(p: Piece): { quote: string; from: number; to: number; first: number; last: number } {
  const first = p.tokens[0].at, last = p.tokens[p.tokens.length - 1].to, words = p.u.words.slice(first, last + 1); return { quote: words.map(w => w.text).join(' '), from: words[0].from, to: words[words.length - 1].to, first, last };
}
