// What may leave the phone: names are hidden here first, and a passage with a word nobody knows stays (docs/product/class-listener/CONTRACT.md, decision 7).
// The finding of names is the Voice lab's own code. What is added: one label a child however it is written, and "no" at the smallest doubt.
import { namesOf } from '../../supabase/functions/_shared/voice-lab/check.ts';
import { labelOf, soundsLike } from '../../supabase/functions/_shared/review/names.ts';
import { harmless, safetyOf } from '../../supabase/functions/_shared/review/safe.ts';
import type { ClassInfo } from '../core/types';
import { isKnown, isWord, mayBePhone, plain, same } from './words';

/** A stretch of a text that is a name. `kid`: its number on the list; null: a name, but not surely one child of this class. `word`: the name is an ordinary word too ("diya"). */
export type Found = { from: number; to: number; kid: number | null; /** The child the lab took it for, sure or not. */ near: number | null; word: boolean };
export type Names = { /** The class list, as typed. */ children: string[]; find(text: string): Found[]; /** Letters that sound like a part of a listed name. */ listed(w: string): boolean };
export type Known = (w: string, before?: string, behind?: string) => boolean;

/** The same letters, but for spellings of one sound that nobody hears as another name: aa/a, ee/i, iy/i, v/w (CONTRACT.md, decision 22). */
const letters = (w: string): string => plain(w).replace(/w/g, 'v').replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/iy(?=[aeiou])/g, 'i');
/** Each Indian letter and how a Latin list may write it. The Indian blocks of Unicode run side by side, so each is moved to its place in Devanagari first. */
const LATIN: Record<string, string> = { क: 'k', ख: 'kh?', ग: 'g', घ: 'gh?', ङ: 'n', च: 'ch?', छ: 'ch?h?', ज: '(?:j|z)', झ: '(?:jh?|z)', ञ: 'n', ट: 't', ठ: 'th?', ड: 'd', ढ: 'dh?', ण: 'n', त: 'th?', थ: 'th?', द: 'dh?', ध: 'dh?', न: 'n', प: 'p', फ: '(?:ph?|f)', ब: 'b', भ: 'bh?', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh?', ष: 'sh?', स: 's', ह: 'h', अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: '(?:u|oo)', ऊ: '(?:u|oo)', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': '(?:u|oo)', 'ू': '(?:u|oo)', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': '[nm]', 'ः': 'h?', '्': '' };
/** Whether an Indian spelling is this listed name, letter by letter. Only the short a, which Hindi does not write, may be there or not. */
function acrossScripts(listed: string, as: string): boolean {
  if (!/^[a-z]+$/.test(listed)) return false; const row = [...as.normalize('NFD').replace(/[\u093C\p{Cf}]/gu, '').replace(/[\u0980-\u0D7F]/g, c => String.fromCharCode(0x0900 + (c.charCodeAt(0) & 0x7f)))]; let r = '';
  for (const [i, c] of row.entries()) { const l = LATIN[c]; if (l === undefined) return false; r += c === 'य' && /[िी]/.test(row[i - 1] ?? '') ? 'y?' : l; if (/[क-ह]/.test(c) && !/[ा-्]/.test(row[i + 1] ?? '')) r += 'a?'; }
  return new RegExp(`^${r}$`).test(listed);
}
export function hiding(info: Pick<ClassInfo, 'children'>): { names: Names; known: Known } {
  const children = info.children, lab = namesOf(children), own = children.map(c => c.match(/[\p{L}\p{M}]+/gu) ?? []), parts = own.map(c => c.map(letters)), all = new Set(own.flat().map(p => soundsLike(p)));
  const find = (text: string): Found[] => {
    const h = lab.hide(text), out: Found[] = [];
    for (const m of h.text.matchAll(/Child [A-Z]{1,2}(?![A-Za-z])/g)) {
      const who = lab.who(m[0]), [from, to] = h.back(m.index, m.index + m[0].length); if (!who) { out.push({ from, to, kid: null, near: null, word: false }); continue; }
      // "mirza" and "sanaya" are taken for Mira and Sana by the lab, which only hides; a line for a child needs the same letters, equal sound is only `near`.
      const id = who.ids.length === 1 ? Number(who.ids[0]) : null, said = (text.slice(from, to).match(/[\p{L}\p{M}]+/gu) ?? []), kid = id !== null && said.length > 0 && said.every(s => parts[id].some(p => p === letters(s) || acrossScripts(p, s))) ? id : null, last = out[out.length - 1];
      if (last && kid !== null && last.kid === kid && /^\s*$/.test(text.slice(last.to, from)) && parts[kid].length > 1) last.to = to; else out.push({ from, to, kid, near: id, word: who.word || (said.length === 1 && isWord(text.slice(from, to))) });
    }
    return out;
  };
  return { names: { children, find, listed: w => all.has(soundsLike(w)) }, known: isKnown };
}

/** Whether somebody stands at this place, for a listed name that is a word too: at the start before "ne" or "ko", or right behind praise at the end. */
export function personAt(before: string[], behind: string[]): boolean {
  const next = behind[0], last = before[before.length - 1]; if (next && /^(?:ne|ko)$/.test(same(next))) return true;
  if (!behind.length) return !!last && /^(?:good|done|nice|great|job|excellent|shabash|super|wow|bravo|perfect)$/.test(same(last)); return !before.length && !!next && /^(?:very|good|well|nice|great|bend|keep|look|try|did|is|was|has)$/.test(same(next));
}

const wordsOf = (t: string) => t.match(/[\p{L}\p{M}\p{N}'’\u200B-\u200F\u2060]+/gu) ?? [];
export type Hidden = { sent: string; /** From a place in what is sent to the same place in the words as they were said. */ back(from: number, to: number): [number, number] };
/** The text with labels for the children, or null: it stays on the phone. */
export function mayLeave(text: string, names: Names, known: Known): Hidden | null {
  if (!text.trim() || !harmless(text) || safetyOf(text) || mayBePhone(wordsOf(text))) return null;
  const found = names.find(text), cuts: { at: number; end: number; a: number; b: number }[] = []; let sent = '', at = 0;
  for (const f of found) {
    if (f.kid === null || f.from < at) return null; if (f.word && !personAt(wordsOf(text.slice(0, f.from)), wordsOf(text.slice(f.to)))) return null;
    // Joined to other letters the word is more than the name: "teammira".
    if (/[\p{L}\p{M}\p{N}_-]$/u.test(text.slice(0, f.from)) || /^[\p{L}\p{M}\p{N}_-]/u.test(text.slice(f.to))) return null;
    sent += text.slice(at, f.from); const from = sent.length; sent += labelOf(f.kid); cuts.push({ at: from, end: sent.length, a: f.from, b: f.to }); at = f.to;
  }
  sent += text.slice(at);
  // Every other word must be known, by itself and between its neighbours; two words side by side must not make a listed name ("ka bir").
  let end = 0; const stretches = [...found.map(f => { const s = text.slice(end, f.from); end = f.to; return s; }), text.slice(end)];
  for (const [i, s] of stretches.entries()) {
    const rest = i ? s.replace(/^['’]s(?![\p{L}\p{M}])/u, '') : s; if (/[@/\\]|\p{L}\.\p{L}/u.test(rest)) return null; const w = rest.match(/[\p{L}\p{M}\p{N}\p{Cf}'’]+/gu) ?? [];
    for (const [k, x] of w.entries()) { if (!plain(x)) continue; if (!known(x, w[k - 1], w[k + 1]) || names.listed(plain(x)) || (k && names.listed(plain(w[k - 1]) + plain(x))) || (k > 1 && names.listed(plain(w[k - 2]) + plain(w[k - 1]) + plain(x)))) return null; }
  }
  const point = (n: number, last: boolean): number => { let shift = 0; for (const c of cuts) { if (n >= c.end) shift = c.b - c.end; else { if (n > c.at) return last ? c.b : c.a; break; } } return n + shift; };
  return { sent, back: (from, to) => [point(from, false), point(to, true)] };
}
