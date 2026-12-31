// What may leave the phone: names are hidden here first, and a passage with a word nobody knows stays (docs/product/class-listener/CONTRACT.md, decision 7).
// The finding of names is the Voice lab's own code. What is added: one label a child however it is written, and "no" at the smallest doubt.
import { namesOf } from '../../supabase/functions/_shared/voice-lab/check.ts';
import { labelOf, soundsLike } from '../../supabase/functions/_shared/review/names.ts';
import { harmless, safetyOf } from '../../supabase/functions/_shared/review/safe.ts';
import type { ClassInfo } from '../core/types';
import { BODY, NOUN } from './order';
import { isKnown, isWord, mayBePhone, plain, same } from './words';

/** A stretch of a text that is a name. `kid`: its number on the list; null: a name, but not surely one child of this class. `word`: the name is an ordinary word too ("diya"). */
export type Found = { from: number; to: number; kid: number | null; /** The child the lab took it for, sure or not. */ near: number | null; word: boolean };
export type Names = { /** The class list, as typed. */ children: string[]; find(text: string): Found[]; /** Letters that sound like a part of a listed name. */ listed(w: string): boolean };
export type Known = (w: string, before?: string, behind?: string) => boolean;

/** The same letters, but for spellings of one sound that nobody hears as another name: aa/a, ee/i, iy/i, v/w (CONTRACT.md, decision 22). The dot that makes a z of an Indian j stays. */
const letters = (w: string): string => plain(w.normalize('NFD').replace(/\u091C\u093C/g, 'ॹ')).replace(/w/g, 'v').replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/iy(?=[aeiou])/g, 'i');
/** Each Indian letter and the one way a Latin list writes it: d is not dh, s is not sh, j is not z, or one child becomes another. Only two letters have two spellings of one sound: F (f, ph) and U (u, oo). The Indian blocks of Unicode run side by side, so each is moved to its place in Devanagari first. */
const LATIN: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', ॹ: 'z', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'F', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'U', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'U', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', '्': '' };
/** Letters that stand for two sounds in their script: Tamil k/g, ch/s, t/d, p/b; Bengali and Odia b/v and y/j. No line then. */
const TWO_SOUNDS = /[கசடதபবযବଯ]/;
const SOUTH = /[\u0B80-\u0D7F]/, C = /[क-हॹ]/, SIGN = /[ा-ौ]/;
/** The word in Latin letters. The short a, which no Indian script writes, is the difference between Ankit and Ankita, Anya and Anaya: it is never "perhaps" there. In the south it is always spoken. Elsewhere it is silent at the end (अंकित), and in the middle between two spoken vowels (तनवी is Tanvi), but not before y (अनया is Anaya) or a last "vi" behind a long vowel (मानवी is Manavi). */
function inLatin(as: string): string | null {
  // The dot below counts for z alone; elsewhere it is left out, and one on r-like d or in another script is not known here.
  const w = as.normalize('NFD').replace(/\p{Cf}/gu, '').replace(/ज\u093C/g, 'ॹ').replace(/([कखगनफरळ])\u093C/g, '$1'); if (TWO_SOUNDS.test(w)) return null;
  const south = SOUTH.test(w); if (new Set([...w].map(c => c.charCodeAt(0) >> 7)).size > 1) return null;
  const row = [...w].map(c => (c >= '\u0980' && c <= '\u0D7F' ? String.fromCharCode(0x0900 + (c.charCodeAt(0) & 0x7f)) : c)); let out = '', spoken = false;
  // From the end to the front: whether a short a is silent depends on the vowel behind it. `spoken`: the consonant just read has a vowel.
  for (let i = row.length - 1; i >= 0; i--) {
    const c = row[i], l = LATIN[c], next = row[i + 1] ?? '', before = row[i - 1] ?? ''; if (l === undefined) return null;
    if (!C.test(c)) { out = (c === 'ं' && /[पफबभम]/.test(next) ? 'm' : l) + out; continue; } if (SIGN.test(next) || next === 'ृ' || next === '्') { spoken = next !== '्'; out = l + out; continue; }
    const cluster = row[i + 2] === '्', viEnd = next === 'व' && row[i + 2] === 'ी' && i + 3 === row.length && /[आईऊएऐओऔाीूेैोौ]/.test(before);
    const silent: boolean = !south && (!next || (C.test(next) && (cluster ? row[i + 3] === 'र' : spoken) && next !== 'य' && !viEnd && (C.test(before) || SIGN.test(before) || /[अ-औ]/.test(before))));
    spoken = !silent; out = l + (silent ? '' : 'a') + out;
  }
  return out;
}
/** A word in Indian letters as somebody would type it in Latin ones, or null. */
export const typed = (w: string): string | null => inLatin(w)?.replace(/U/g, 'u').replace(/F/g, 'f') ?? null;
/** Whether an Indian spelling is this listed name, letter by letter. */
function acrossScripts(listed: string, as: string): boolean {
  if (!/^[a-z]+$/.test(listed) || !/^[\u0900-\u0D7F\p{Cf}]+$/u.test(as)) return false; const w = inLatin(as);
  return w !== null && ['u', 'oo'].some(u => ['f', 'ph'].some(f => letters(w.replace(/U/g, u).replace(/F/g, f)) === listed));
}
/** Listed names that are ordinary words of a class as well, in either script (CONTRACT.md, decision 23a): the child only where somebody is called or spoken of. */
const NAME_WORDS = new Set(`khushi asha jyoti dev roshni joy pari shanti veer tara diya kiran sagar akash chand suraj sapna pooja puja aarti arti deepak deep jeet vijay vidya maya seema kavita lata pushpa kamal gulab badal barkha varsha sandhya usha nisha tej prem aman shakti bhakti mukti preeti priti kirti anand harsh amrit sona heera moti rani raja mehek chahat tamanna armaan umeed sahil vishwas vikas prakash dhara sarita megha bijli hope grace faith rose lily daisy ruby pearl sky star sunny happy lucky may june april summer dawn eve will mark bill jack rob drew grant frank angel prince princess honey rocky crystal amber ivy iris violet olive melody harmony destiny art gene chase hunter miles dash max ace chance rich guy dean duke earl king carol robin jay penny dale cliff lane brook forest bud buddy ray dot`.split(' ').map(letters));
const nameWord = (w: string): boolean => NAME_WORDS.has(letters(w)) || (/^[\u0900-\u0D7F\p{Cf}]+$/u.test(w) && NAME_WORDS.has(letters(typed(w) ?? '')));
export function hiding(info: Pick<ClassInfo, 'children'>): { names: Names; known: Known } {
  const children = info.children, lab = namesOf(children), own = children.map(c => c.match(/[\p{L}\p{M}]+/gu) ?? []), parts = own.map(c => c.map(letters)), all = new Set(own.flat().map(p => soundsLike(p)));
  const find = (text: string): Found[] => {
    const h = lab.hide(text), out: Found[] = [];
    for (const m of h.text.matchAll(/Child [A-Z]{1,2}(?![A-Za-z])/g)) {
      const who = lab.who(m[0]), [from, to] = h.back(m.index, m.index + m[0].length); if (!who) { out.push({ from, to, kid: null, near: null, word: false }); continue; }
      // "mirza" and "sanaya" are taken for Mira and Sana by the lab, which only hides; a line for a child needs the same letters, equal sound is only `near`.
      const id = who.ids.length === 1 ? Number(who.ids[0]) : null, said = (text.slice(from, to).match(/[\p{L}\p{M}]+/gu) ?? []), kid = id !== null && said.length > 0 && said.every(s => parts[id].some(p => p === letters(s) || acrossScripts(p, s))) ? id : null, last = out[out.length - 1];
      if (last && kid !== null && last.kid === kid && /^\s*$/.test(text.slice(last.to, from)) && parts[kid].length > 1) last.to = to; else out.push({ from, to, kid, near: id, word: who.word || (said.length === 1 && (isWord(text.slice(from, to)) || nameWord(text.slice(from, to)))) });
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

const BY_ITSELF = /^(?:bahut|badhiya|zabardast|kamaal|perfect|wow|accha|ok|okay|ji|haan|hey|oye|arre|so|and|aur|now|ab|chalo|hello|hi|yes|beta|please|good|nice|great|super|excellent|shabash|very|well|done|job|phir|se)$/, YOU = /^(?:you|your|youre|tum|tumne|tumhara|tumhari|tumhare|tu|tera|teri|aap)$/, SOON = /^(?:aaj|today|ab|abhi|now|please|beta|very|bahut)$/, SAYS_YOU = new RegExp(`^(?:${BODY}|bend|keep|look|stop|slow|try|use|stay|plant|wait|come|open|listen|lift|raise|lower|jump|kick|push|pull|stretch|reach|hold|point|roll|spread|tuck|straighten|stand|sit|run|walk|relax|breathe|focus|dont|pass|haath|eyes|gir|gira|ro|rone|roti|rote|fell|slipped|got|crying|baitho|baith|idhar|yahan|kahan|wahin|khade|utho)$`), OWN = new RegExp(`^(?:${BODY}|${NOUN})$`), CALL = /^(?:badhiya|zabardast|kamaal|good|done|nice|great|job|excellent|shabash|super|wow|bravo|perfect|yes|hey|oye|beta|listen|sorry)$/;
/** On this phone only, for a listed name that is a word too: whether the sentence calls this person or speaks of one. In doubt it does not (decision 23a). What may leave asks `personAt` alone. */
export function calledAt(before: string[], behind: string[]): boolean {
  const back = before.map(same), on = behind.map(same); if (on[0] === 'ne') return true; if (!on.length || (on.length === 1 && on[0] === 'beta')) return /^bahut (?:accha|acchi|acche) \S+$/.test(back.join(' ')) && OWN.test(back[2]) || back.length > 0 && back.length < 5 && (CALL.test(back[back.length - 1]) || (OWN.test(back[back.length - 1]) && back.slice(0, -1).some(w => CALL.test(w))));
  if (/(?:^| )where is$/.test(back.join(' '))) return true; if (/^(?:here|present)$/.test(on[0]) && back.every(w => /^(?:is|and|aur)$/.test(w))) return true; const praised = back.length > 1 && back.length < 4 && (back.slice(0, -1).some(w => CALL.test(w)) || /^bahut (?:accha|acchi|acche) /.test(back.join(' '))) && OWN.test(back[back.length - 1]); if (praised && (!on.length || !/^(?:se|hai|hui|hua|band|and|aur|of|to|in|ka|ki|ke|ko)$/.test(on[0]))) return true; if (!back.every(w => BY_ITSELF.test(w))) return false; if (YOU.test(on[0]) || SAYS_YOU.test(on[0])) return true; if (/^(?:ka|ki|ke)$/.test(on[0])) return OWN.test(on[1] ?? ''); return /^(?:worked|that|listened|tried)$/.test(on[0]) || (CALL.test(back[back.length - 1] ?? '') && !/^(?:se|hai|hui|hua|band|and|aur|of|to|in)$/.test(on[0])) || SOON.test(on[0]) && (/^(?:good|great|nice|accha|acchi|acche|badhiya)$/.test(on[1] ?? '') || YOU.test(on[1] ?? '') || SAYS_YOU.test(on[1] ?? ''));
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
