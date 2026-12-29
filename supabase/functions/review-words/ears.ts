// Two listeners for one recording. Whisper writes sentences into noise and is as sure of them as of real ones, so its own sureness helps nobody (testing/v6/ai-measure/SUMMARY.md). Two different listeners hear the same words in a voice, and different ones in noise:
// words are dropped only when nothing speaks for a voice. In doubt they stay, all unsure, and their lines wait for the coach's tick. A word only one of them heard goes to the coach as unsure.
import type { WordsPart } from '../_shared/review/contract.ts';
import { soundsLike } from '../_shared/review/names.ts';
import { safetyOf } from '../_shared/review/safe.ts';
import { hear, hearHindi, ServiceFault, type Env, type Service } from '../_shared/review/services.ts';
import { cleanWords, type Kind, type Piece } from '../_shared/review/sound.ts';
import { SMALL_WORDS } from '../_shared/review/words.ts';

/** Fewer words in common than this, and the two did not hear the same. Measured 29 Dec 2026: noise 0 to 25 of 100, badly heard speech from 37, clear speech from 88. */
const SPOKEN = 1 / 3;
/** More words than this from one listener are a note, whatever the other one says: what is written into noise is a sentence, 14 words at most so far. */
const A_NOTE = 20;
/** The second listener is not waited for longer than this once the first has answered. */
const WAIT_MS = 8000;
const WORD = /[\p{L}\p{M}\p{N}]+/gu, wordsOf = (t: string) => t.normalize('NFC').match(WORD) ?? [], sounds = (w: string) => soundsLike(w) || w.toLowerCase();
/** For each word of `a` its place in `b`, in the same order; -1: it is not there. */
function places(a: readonly string[], b: readonly string[]): number[] {
  const d = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const out = a.map(() => -1); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) out[i++] = j++; else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; return out;
}
/** Both heard the same: enough of the longer answer, or, where one stopped early, most of the shorter one. */
function agree(a: string, b: string): boolean {
  const x = wordsOf(a).map(sounds), y = wordsOf(b).map(sounds), both = places(x, y).filter(j => j >= 0).length;
  return both / Math.max(1, x.length, y.length) >= SPOKEN || (both >= 3 && both / Math.min(x.length, y.length) >= 1 / 2);
}
/** The letters of a language a coach here speaks. Hindi in Urdu letters has letters that Arabic does not have; Arabic itself, or any other, is what a listener writes into noise. */
const lettersOf = (t: string): 'indian' | 'latin' | 'urdu' | null => (/[\u0900-\u097F\u0A80-\u0AFF]/.test(t) ? 'indian' : /[ٹڈڑںھہیےکگچپژ]/.test(t) ? 'urdu' : /\p{Script=Latin}/u.test(t) ? 'latin' : null);
/** The two differ, and still somebody may have spoken: much was heard, or harm, or the same in other letters or another language. Then the words are kept, all unsure. */
const mayBeVoice = (a: string, b: string): boolean => [a, b].some(t => (lettersOf(t) && wordsOf(t).length > A_NOTE) || !!safetyOf(t)) || (!!lettersOf(a) && !!lettersOf(b) && lettersOf(a) !== lettersOf(b));

/** A word that turns the sentence round. */
const NOT = /(?<![\p{L}\p{M}])(?:not|never|no|cannot|nahi|nahin|nahee|nai|नहीं|नही|नहि|मत|न|नाही|नको|નથી|નહીં|નહિ|નહી|ના)(?![\p{L}\p{M}])|n['’]t(?!\p{L})/iu;
const SMALL = new Set([...SMALL_WORDS, 'um', 'umm', 'uh', 'हाँ', 'हां', 'तो', 'और', 'भी', 'है', 'हैं', 'था', 'थी', 'थे', 'ને', 'છે', 'તો']);
/** What only the other one heard: a sentence of its own becomes words of its own, none of them sure; less than that is told beside the words. */
function withOther(parts: readonly WordsPart[], other: string): WordsPart[] {
  const own = parts.flatMap((p, part) => [...p.text.matchAll(WORD)].map((m, n) => ({ part, n, from: m.index, end: m.index + m[0].length, text: m[0] }))), theirs = [...other.matchAll(WORD)].map(m => ({ from: m.index, end: m.index + m[0].length, text: m[0] }));
  const at = places(own.map(w => sounds(w.text)), theirs.map(w => sounds(w.text))), alone = new Map<number, string>(), beside = new Map<number, string[]>();
  for (let i = 0, j = 0, from = 0; i <= own.length; i++) {
    if (i < own.length && at[i] < 0) continue; const to = i < own.length ? at[i] : theirs.length;
    if (to > j) {
      const text = other.slice(theirs[j].from, to < theirs.length ? theirs[to].from : undefined).trim(), mine = own.slice(from, i), said = mine.map(w => w.text).join(' '), before = own[from - 1], next = own[from];
      const between = !before || !next || before.part !== next.part || /[.?!।\n]/.test(parts[before.part].text.slice(before.end, next.from));
      if (!mine.length && to - j >= 3 && between) alone.set(from, text);
      else if ((NOT.test(text) && !NOT.test(said)) || (safetyOf(text) && !safetyOf(said)) || (mine.length ? to - j - mine.length >= 3 : theirs.slice(j, to).some(w => !SMALL.has(w.text.toLowerCase())))) { const part = before?.part ?? 0; beside.set(part, [...(beside.get(part) ?? []), `${before ? before.n + 1 : 0} ${text}`]); }
    }
    if (i < own.length) { j = at[i] + 1; from = i + 1; }
  }
  const extra = (at: number, text: string): WordsPart => ({ at, text, unsure: wordsOf(text) }), out: WordsPart[] = []; let count = 0;
  parts.forEach((p, n) => {
    const words = own.filter(w => w.part === n), also = (beside.get(n) ?? []).map(x => ({ after: parseInt(x), text: x.slice(x.indexOf(' ') + 1) })); let begin = 0, first = 0;
    const piece = (until: number, end: number) => { const text = p.text.slice(begin, end).trim(), mine = new Set(wordsOf(text)), unsure = p.unsure?.filter(w => mine.has(w)) ?? [], told = also.filter(x => (x.after || 1) > first && (x.after || 1) <= until).map(x => ({ ...x, after: Math.max(0, x.after - first) })); if (text) out.push({ at: p.at, text, ...(unsure.length && { unsure }), ...(told.length && { also: told }) }); begin = end; first = until; };
    words.forEach((w, k) => { const more = alone.get(count + k); if (more) { if (k) piece(k, w.from); out.push(extra(p.at, more)); } }); piece(Infinity, p.text.length); count += words.length;
  });
  const last = alone.get(own.length); if (last) out.push(extra(parts[parts.length - 1]?.at ?? 0, last)); return out;
}
/** `parts` with the words nobody else heard. Empty: nothing speaks for a voice. `others` empty: nobody else listened, so every word is unsure. */
export function compare(parts: readonly WordsPart[], others: readonly string[]): WordsPart[] {
  const own = parts.map(p => wordsOf(p.text)), whole = parts.map(p => p.text).join(' '), all = own.flat().map(sounds), heard = all.map(() => false), same = others.filter(o => agree(whole, o));
  if (others.length && !same.length && !others.some(o => mayBeVoice(whole, o))) return []; let n = 0;
  for (const o of same) places(all, wordsOf(o).map(sounds)).forEach((j, i) => { heard[i] ||= j >= 0; });
  const out = parts.map((p, i): WordsPart => { const unsure = own[i].filter(() => !heard[n++]); return { at: p.at, text: p.text, ...(unsure.length && { unsure }) }; });
  return same.length === 1 && others.length === 1 ? withOther(out, same[0]) : out;
}
/** Whose words the coach reads: the first one's, unless the other heard far more, or harm the first one did not hear. */
const other = (a: string, b: string): boolean => !!lettersOf(b) && (!lettersOf(a) || (agree(a, b) ? wordsOf(b).length > wordsOf(a).length * 2 : wordsOf(b).length > Math.max(A_NOTE, wordsOf(a).length * 2) || (!!safetyOf(b) && !safetyOf(a))));
const GUJARATI = /[\u0A80-\u0AFF]/, /** Everyday Gujarati words as a Hindi ear writes them; none of them is Hindi. */ OWN = /(?<![\p{L}\p{M}])(?:आजे|हतो|हती|हता|पछी|पची|छे|अने|नथी|वधारे|करिने|करीने|त्रण|त्रन|बद्धा)(?![\p{L}\p{M}])/gu;
/** One answer at a time: a word both of them heard is one word. "पण" is not in the list, it is everyday Marathi too. */
export const looksGujarati = (texts: readonly string[]): boolean => texts.some(t => GUJARATI.test(t) || (t.match(OWN) ?? []).length > 1);

/** `again` counts one more use; `at`: the second in the recording for a second in what is sent. The two first questions are one use: each service is asked once. */
export async function twoEars(env: Env, services: readonly Service[], sound: Uint8Array, kind: Kind, signal: AbortSignal, ms: number, again: () => Promise<boolean>, ask: typeof fetch = fetch, at: (second: number) => number = s => s): Promise<WordsPart[]> {
  const end = Date.now() + ms, left = () => end - Date.now(), clean = (p: readonly Piece[]) => cleanWords(p.map(x => ({ ...x, start: at(x.start) }))).parts, textOf = (p: readonly WordsPart[]) => p.map(x => x.text).join(' ');
  const [one, two] = services; if (one === 'stand-in') return clean(await hearHindi(env, services, sound, kind, signal, ms, again, ask));
  type Said = { service: Service; parts: WordsPart[] }; let why: unknown = new ServiceFault('fault');
  const first = hearHindi(env, [one], sound, kind, signal, ms * 0.6, again, ask).then((p): Said => ({ service: one, parts: clean(p) }), e => { why = e; return null; });
  const second = two ? hearHindi(env, [two], sound, kind, signal, ms * 0.6, again, ask).then((p): Said => ({ service: two, parts: clean(p) }), e => { if (!(e instanceof ServiceFault && e.kind === 'full')) why = e; return null; }) : Promise.resolve(null);
  const soon = <T,>(p: Promise<T>): Promise<T | null> => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<null>(ok => { t = setTimeout(() => ok(null), Math.max(0, Math.min(WAIT_MS, left()))); })]).finally(() => clearTimeout(t)); };
  const a = await first; let b = await (a ? soon(second) : second), main = a ?? b; if (!main) throw why; if (!a) b = null;
  if (b && other(textOf(main.parts), textOf(b.parts))) [main, b] = [b, main]; if (!main.parts.length) return [];
  // The other service is away: Groq has a second listener of its own, with its own free day.
  if (!b && main.service === 'groq' && left() > 500) b = await soon(hear(env, ['groq'], sound, kind, undefined, signal, left(), ask, true).then((p): Said => ({ service: 'groq', parts: clean(p.pieces) }), () => null));
  const others = b ? [textOf(b.parts)] : [], said = [textOf(main.parts), ...others];
  if (looksGujarati(said) && compare(main.parts, others).length && left() > 500 && await again().catch(() => false)) {
    const by: Service = services.includes('groq') ? 'groq' : main.service, gu = await soon(hear(env, [by], sound, kind, 'gu', signal, left(), ask).then(p => clean(p.pieces), () => null));
    if (gu && GUJARATI.test(textOf(gu))) { const kept = compare(gu, said); if (said.some(t => agree(textOf(gu), t)) && kept.length) return kept; }
  }
  return compare(main.parts, others);
}
