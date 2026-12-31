// Doubtful words, worked out on the device (docs/product/voice-lab/CONTRACT.md, section 9). Plain functions, no page.
// The rule is that of the live app (review-words/ears.ts): what two listeners heard alike is sure, all else is not. A listener's own score never makes a word sure.
import { otherLetters, sameWord } from '../hear/same.ts';
import { compare, wordsOf } from '../../../supabase/functions/review-words/compare.ts';
import { disguise, soundsLike } from '../../../supabase/functions/_shared/review/names.ts';
import type { Marked, Quality, Reason, Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

export const STEPS = [1, 2, 3, 4, 5] as const;
export type Strictness = (typeof STEPS)[number];
/** What a step changes. `score`: a trusted score below it is a reason. `noise`: seconds around a loud second that count too; null: the middle of the word must stand in it.
 *  `spelling`: two spellings that sound alike count as different. `everyday`: an everyday word that sounds like a name counts too. Every line holds all of the line before, so stricter never marks fewer. */
const LIMITS: Record<Strictness, { score: number; noise: number | null; spelling: boolean; everyday: boolean }> = {
  1: { score: 0.2, noise: null, spelling: false, everyday: false }, 2: { score: 0.4, noise: 0, spelling: false, everyday: false }, 3: { score: 0.6, noise: 0, spelling: false, everyday: false },
  4: { score: 0.75, noise: 0.5, spelling: true, everyday: true }, 5: { score: 0.9, noise: 1, spelling: true, everyday: true },
};
const plain = (w: string) => w.normalize('NFC').toLowerCase(), latin = (w: string) => /\p{Script=Latin}/u.test(w);

/** For each word of `a` its place in `b`, in the same order; -1: it is not there. As `places` of the live app, with a rule in place of equal letters. */
function places(a: readonly string[], b: readonly string[], same: (x: string, y: string) => boolean): number[] {
  const like = a.map(x => b.map(y => same(x, y))), d = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = like[i][j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const out = a.map(() => -1); for (let i = 0, j = 0; i < a.length && j < b.length;) if (like[i][j] && d[i][j] === d[i + 1][j + 1] + 1) out[i++] = j++; else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; return out;
}
type Token = { text: string; word: number; from: number; end: number };
/** The parts of a text that are compared, each with the word it stands in and its place in the whole. */
function tokensOf(words: readonly Word[]): { whole: string; tokens: Token[] } {
  let whole = ''; const tokens: Token[] = [];
  words.forEach((w, word) => { if (word) whole += ' '; const text = w.text.normalize('NFC'); let at = 0; for (const t of wordsOf(text)) { at = text.indexOf(t, at); tokens.push({ text: t, word, from: whole.length + at, end: whole.length + at + t.length }); at += t.length; } whole += text; });
  return { whole, tokens };
}
/** For each word of `main` the other's wording where it heard something else, null where both heard the same. Taking every wording gives the other's text. */
function wordings(main: readonly Word[], other: readonly Word[], spelling: boolean): (string | null)[] {
  const a = tokensOf(main), b = tokensOf(other), at = places(a.tokens.map(t => t.text), b.tokens.map(t => t.text), sameWord);
  const differs = main.map(() => false), theirs = main.map(() => new Set<number>()), matched = new Set<number>();
  at.forEach((j, i) => { const { word, text } = a.tokens[i]; if (j < 0) { differs[word] = true; return; } matched.add(j); theirs[word].add(j); const said = b.tokens[j].text; if (spelling && plain(said) !== plain(text) && latin(said) === latin(text)) differs[word] = true; });
  // What the other heard between two shared words belongs to our words there; if we have none there, to the shared word before it, at the beginning to the one behind it.
  const pairs = at.flatMap((j, i) => (j < 0 ? [] : [{ i, j }]));
  for (let g = 0; g <= pairs.length; g++) {
    const before = pairs[g - 1], next = pairs[g], gap: number[] = []; for (let j = (before?.j ?? -1) + 1; j < (next?.j ?? b.tokens.length); j++) gap.push(j); if (!gap.length) continue;
    const ours = [...new Set(a.tokens.slice((before?.i ?? -1) + 1, next?.i ?? a.tokens.length).map(t => t.word))], units: number[][] = [];
    for (const j of gap) { const last = units[units.length - 1]; if (last && b.tokens[last[0]].word === b.tokens[j].word) last.push(j); else units.push([j]); }
    if (!ours.length) { const w = before ? a.tokens[before.i].word : next ? a.tokens[next.i].word : -1; if (w >= 0) { differs[w] = true; gap.forEach(j => theirs[w].add(j)); } continue; }
    units.forEach((u, n) => { const w = ours[Math.min(n, ours.length - 1)]; u.forEach(j => theirs[w].add(j)); });
  }
  // Too little in common, and the two did not hear the same: the live app's own rule says when, and then no word is sure.
  const strangers = compare([{ at: 0, text: a.whole }], [b.whole]).every(p => (p.unsure?.length ?? 0) >= wordsOf(p.text).length);
  return main.map((_, w) => { if (!strangers && !differs[w]) return null; const js = [...theirs[w]]; return js.length ? b.whole.slice(b.tokens[Math.min(...js)].from, b.tokens[Math.max(...js)].end) : ''; });
}
/** For each word the listed name it sounds like without being it, or null. The app's own name rules decide (names.ts). */
function nearNames(main: readonly Word[], names: readonly string[], everyday: boolean): (string | null)[] {
  const out: (string | null)[] = main.map(() => null), list = names.map(n => n.trim()).filter(Boolean); if (!list.length || !main.length) return out;
  const parts = list.flatMap(wordsOf), who = disguise(list.map((n, i) => ({ id: String(i), names: [n] }))), ends: number[] = [], whole = main.map(w => w.text.normalize('NFC')).join(' ');
  main.reduce((at, w, i) => (ends[i] = at + w.text.normalize('NFC').length) + 1, 0);
  const look = (text: string, start: number, several: boolean) => {
    const hidden = who.hide(text);
    for (const m of hidden.text.matchAll(/Child [A-Z]{1,2}/g)) {
      const w = who.who(m[0]); if (!w || w.unknown === null) continue; const [from, to] = hidden.back(m.index, m.index + m[0].length), at = ends.findIndex(e => e > start + from);
      // Two names side by side that belong to no one child are one stranger to the app ("Meera Kabeer"): here each word is asked by itself.
      if (!w.ids.length && several && at >= 0) { for (let i = at; i < main.length && startOf(i) < start + to; i++) if (/\s/.test(w.said)) look(main[i].text.normalize('NFC'), startOf(i), false); continue; }
      if (!w.ids.length || (w.word && !everyday)) continue;
      // Spelled like the name, or the name in other letters: that is the name itself.
      if (parts.some(p => plain(p) === plain(w.said) || (latin(p) !== latin(w.said) && soundsLike(p) === soundsLike(w.said)))) continue;
      if (at >= 0) out[at] = w.ids.map(id => list[Number(id)]).join(' or ');
    }
  };
  const startOf = (i: number) => (i ? ends[i - 1] + 1 : 0); look(whole, 0, true);
  return out;
}
const inNoise = (w: Word, loudAt: readonly number[], around: number | null) => loudAt.some(s => (around === null ? (w.from + w.to) / 2 >= s && (w.from + w.to) / 2 < s + 1 : w.from < s + 1 + around && w.to > s - around));

/** `others`: what further engines heard of the same recording. The same engine asked again is no second listener. */
export function mark(main: Transcript, others: readonly Transcript[], quality: Quality | null, names: readonly string[], strictness: Strictness, scoreTrusted: boolean): Marked[] {
  const limit = LIMITS[strictness], second = others.filter(o => o.engine !== main.engine).map(o => wordings(main.words, o.words, limit.spelling)), near = nearNames(main.words, names, limit.everyday);
  return main.words.map((w, i) => {
    const reasons: Reason[] = [], other = second.find(s => s[i] !== null)?.[i] ?? null;
    if (!second.length) reasons.push('ONE_LISTENER'); if (other !== null) reasons.push('HEARD_DIFFERENTLY');
    if (scoreTrusted && w.score !== null && w.score < limit.score) reasons.push('LOW_SCORE'); if (near[i]) reasons.push('NEAR_NAME'); if (quality && inNoise(w, quality.loudAt, limit.noise)) reasons.push('LOUD_NOISE');
    return { ...w, state: !reasons.length ? 'sure' : reasons.includes('LOUD_NOISE') ? 'noisy' : 'doubtful', reasons, other, name: near[i] };
  });
}

/** Underlined, listed and counted: there is a reason other than that only one engine listened, which stands above the text once. */
export const isMarked = (m: Marked): boolean => m.reasons.some(r => r !== 'ONE_LISTENER');

/** One entry of the list. Words side by side that the other engine heard differently are one entry with its whole wording. */
export type Group = { at: number; count: number; ours: string; other: string | null; reasons: Reason[]; name: string | null; state: 'doubtful' | 'noisy' };
export function groups(marked: readonly Marked[]): Group[] {
  const out: Group[] = [];
  marked.forEach((m, at) => {
    const reasons = m.reasons.filter(r => r !== 'ONE_LISTENER'); if (!reasons.length || m.state === 'sure') return;
    const last = out[out.length - 1];
    if (last && last.at + last.count === at && last.other !== null && m.other !== null) {
      last.count++; last.ours += ` ${m.text}`; last.other = [last.other, m.other].filter(Boolean).join(' '); last.reasons = [...new Set([...last.reasons, ...reasons])]; last.name ??= m.name; if (m.state === 'noisy') last.state = 'noisy';
    } else out.push({ at, count: 1, ours: m.text, other: m.other, reasons, name: m.name, state: m.state });
  });
  return out;
}

/** Words, not places: a word the engine left out is one wrong word, and it was marked when a word beside it was. */
export type Well = { /** Wrong, and marked. */ wrongMarked: number; /** Wrong, and nobody was warned. */ wrongMissed: number; /** Right, and marked for nothing. */ rightMarked: number };
/** The marks held against what was really said. Capitals, stops and other letters are no mistake; another spelling in the same letters is one the founder put right. */
export function howWell(marked: readonly Marked[], truth: string): Well {
  const said = wordsOf(truth).map(plain), own = marked.flatMap((m, word) => wordsOf(m.text).map(t => ({ t: plain(t), word }))), at = places(own.map(o => o.t), said, (x, y) => x === y || (otherLetters(x, y) && sameWord(x, y))), doubted = marked.map(isMarked), wrong = marked.map(() => false), used = marked.map(() => false), out: Well = { wrongMarked: 0, wrongMissed: 0, rightMarked: 0 };
  at.forEach((j, i) => { if (j < 0) wrong[own[i].word] = true; });
  const pairs = at.flatMap((j, i) => (j < 0 ? [] : [{ i, j }]));
  for (let g = 0; g <= pairs.length; g++) {
    const i0 = (pairs[g - 1]?.i ?? -1) + 1, i1 = pairs[g]?.i ?? own.length, missing = (pairs[g]?.j ?? said.length) - (pairs[g - 1]?.j ?? -1) - 1 - new Set(own.slice(i0, i1).map(o => o.word)).size; if (missing <= 0) continue;
    const beside = [...new Set(own.slice(Math.max(0, i0 - 1), i1 + 1).map(o => o.word))].filter(w => doubted[w]); beside.forEach(w => { used[w] = true; }); if (beside.length) out.wrongMarked += missing; else out.wrongMissed += missing;
  }
  marked.forEach((_, w) => { if (wrong[w]) { if (doubted[w]) out.wrongMarked++; else out.wrongMissed++; } else if (doubted[w] && !used[w]) out.rightMarked++; });
  return out;
}
