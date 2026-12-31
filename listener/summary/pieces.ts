// From one stretch of speech to pieces that speak of one thing. Stretches are never joined, so nobody's praise reaches the next child (docs/product/class-listener/CONTRACT.md; ORDER.md, 3).
import type { Utterance } from '../core/types';
import { personAt, type Known, type Names } from './guard';
import { alarm, plain, same } from './words';

/** c: the word in the one spelling of the rules; "@" a child of the list, "#" a word nobody knows, perhaps a name. at: its word in the stretch, to: its last word ("priya sharma"). */
export type Token = { c: string; at: number; to: number; kid: number | null; doubt: boolean; end: '' | '.' | '?' | ','; gap: number };
export type Piece = { u: Utterance; tokens: Token[]; /** The tokens as one text, for the patterns. */ s: string; /** Children in it, each once. */ kids: number[]; /** Several children, joined by "and": what is said is said of each. */ joined: boolean; question: boolean; /** A name stands alone beside this piece in the same breath: whose it is nobody can say. */ mixed: boolean };

const SILENCE = 0.45, LONG = 12;
const TURN = /^(?:now|ab|abhi|next|chalo|ok|okay|phir|then|but|lekin|magar|and|aur)$/, FILLER = /^(?:accha|ok|okay|ji|haan|hey|oye|arre|so|and|aur|now|ab|chalo|hello|hi|yes|beta|please)$/;
export const textOf = (tokens: Token[]) => tokens.map(t => t.c).join(' ');
const bare = (tokens: Token[]) => tokens.some(t => t.kid !== null) && tokens.every(t => t.kid !== null || FILLER.test(t.c));

function read(u: Utterance, names: Names, known: Known): Token[] {
  const starts: number[] = []; let text = ''; for (const w of u.words) { if (text) text += ' '; starts.push(text.length); text += w.text; }
  const found = names.find(text), raw: { w: string; from: number; to: number; at: number }[] = [];
  for (const [at, w] of u.words.entries()) for (const m of w.text.matchAll(/[\p{L}\p{M}\p{N}'’\p{Cf}]+/gu)) if (plain(m[0])) raw.push({ w: m[0], from: starts[at] + m.index, to: starts[at] + m.index + m[0].length, at });
  const out: Token[] = [], done = new Set<unknown>();
  for (const [k, r] of raw.entries()) {
    const word = u.words[r.at], first = raw[k - 1]?.at !== r.at, base = { at: r.at, to: r.at, doubt: word.doubtful, end: '' as Token['end'], gap: first && r.at > 0 ? word.from - u.words[r.at - 1].to : 0 };
    if (raw[k + 1]?.at !== r.at) base.end = /[?？]\S*$/.test(word.text) ? '?' : /[.!…।]\S*$/.test(word.text) ? '.' : /,$/.test(word.text) ? ',' : '';
    const f = found.find(x => x.from < r.to && r.from < x.to), rest = f ? (text.slice(r.from, Math.max(r.from, f.from)) + text.slice(Math.min(r.to, f.to), r.to)).replace(/^['’]s?$/, m => (m.length > 1 ? 's' : '')) : '';
    const person = f && (!f.word || personAt(raw.slice(0, k).map(x => x.w), raw.slice(k + 1).map(x => x.w)));
    if (f && person) {
      if (done.has(f)) { const last = out[out.length - 1]; last.end = base.end; last.to = r.at; last.doubt ||= base.doubt; continue; }
      done.add(f); const kid = rest === '' || rest === 's' ? f.kid : null; out.push({ ...base, c: kid === null ? '#' : '@', kid }); if (rest === 's') out.push({ ...base, c: 'ka', kid: null, gap: 0 }); continue;
    }
    const pair = (a?: { w: string }, b?: { w: string }) => !!a && !!b && names.listed(plain(a.w) + plain(b.w)) && !names.listed(plain(a.w)) && !names.listed(plain(b.w));
    const strange = (f && !f.word) || pair(raw[k - 1], r) || pair(r, raw[k + 1]), sure = known(r.w, raw[k - 1]?.w, raw[k + 1]?.w);
    // "Abhi" begins a new part of the speech; whoever is called so has no praise from it.
    out.push({ ...base, kid: null, c: strange ? '#' : sure || same(r.w) === 'abhi' ? same(r.w) : alarm(r.w) ?? '#' });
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
  const tokens = read(u, names, known); if (!tokens.length) return []; const cuts: Token[][] = [[]], several = kidsOf(tokens).length > 1; let mixed = false;
  for (const [k, t] of tokens.entries()) {
    const now = cuts[cuts.length - 1], next = tokens[k + 1]?.c ?? '', before = tokens[k - 1]; let cut = false;
    if (now.length) {
      if (before.end === '.' || before.end === '?') cut = true;
      else if (TURN.test(t.c)) {
        const own = tokens.slice(k + 1), stop = own.findIndex(x => TURN.test(x.c)), ahead = kidsOf(stop < 0 ? own : own.slice(0, stop));
        cut = t.c === 'next' ? !/^(?:class|time|week|lesson|session|month|day|baar)$/.test(next) && !/^(?:the|our|your|my|this)$/.test(before.c) : t.c === 'phir' ? !/^(?:se|bhi)$/.test(next) : /^(?:and|aur)$/.test(t.c) ? tokens[k + 1]?.kid != null && before.kid === null && kidsOf(now).length > 0 : /^(?:but|lekin|magar|then)$/.test(t.c) ? ahead.length > 0 : true;
      }
      if (!cut && t.gap >= SILENCE && (several || tokens.length > LONG)) { const rest = tokens.slice(k), stop = rest.findIndex((x, i) => i > 0 && x.gap >= SILENCE), after = stop < 0 ? rest : rest.slice(0, stop); if (bare(now) || bare(after)) mixed ||= several; else cut = true; }
    }
    if (cut) cuts.push([t]); else now.push(t);
  }
  // "kabir, ab ghutne modo": the correction behind the turn is still for the one who was called. Praise there is not: it may be for anybody.
  const out: Piece[] = [];
  for (let i = 0; i < cuts.length; i++) {
    let part = cuts[i]; const behind = cuts[i + 1];
    if (behind && bare(part) && !/[.?]/.test(part[part.length - 1].end) && /^(?:ab|now)$/.test(behind[0].c) && !kidsOf(behind).length && !behind.some(t => t.c === '#' || /^(?:good|accha|acchi|acche|great|nice|well|shabash|wah|badhiya|kamaal|excellent|super|perfect|tum|you|aao|come|turn|bari)$/.test(t.c))) { part = [...part, ...behind]; i++; }
    const kids = kidsOf(part); out.push({ u, tokens: part, s: textOf(part), kids, joined: kids.length > 1 && inOneRow(part), question: part.some(t => t.end === '?'), mixed });
  }
  return out;
}
/** The same piece, only the words around one place: an engine without pauses may write a minute as one stretch. */
export function around(p: Piece, middle: number, before = 9, behind = 18): Piece { if (p.tokens.length <= before + behind + 1) return p; const tokens = p.tokens.slice(Math.max(0, middle - before), middle + behind + 1); return { ...p, tokens, s: textOf(tokens) }; }
/** Word for word as it was said, with its seconds. */
export function sourceOf(p: Piece): { quote: string; from: number; to: number; first: number; last: number } {
  const first = p.tokens[0].at, last = p.tokens[p.tokens.length - 1].to, words = p.u.words.slice(first, last + 1); return { quote: words.map(w => w.text).join(' '), from: words[0].from, to: words[words.length - 1].to, first, last };
}
