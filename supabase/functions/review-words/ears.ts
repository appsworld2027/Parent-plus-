// Two listeners for one recording. Whisper writes sentences into noise and is as sure of them as of real ones, so its own sureness helps nobody (testing/v6/ai-measure/SUMMARY.md). Two different listeners hear the same words in a voice, and different ones in noise:
// what hardly any second listener heard is no note; a word only one of them heard goes to the coach as unsure. A missing note is better than a wrong one.
import type { WordsPart } from '../_shared/review/contract.ts';
import { soundsLike } from '../_shared/review/names.ts';
import { hear, hearHindi, ServiceFault, type Env, type Service } from '../_shared/review/services.ts';
import { cleanWords, type Kind, type Piece } from '../_shared/review/sound.ts';

/** Fewer words in common than this, and nobody spoke. Measured 29 Dec 2026: noise 0 to 25 of 100, badly heard speech from 37, clear speech from 88. */
const SPOKEN = 1 / 3;
/** The second listener is not waited for longer than this once the first has answered. */
const WAIT_MS = 8000;
const wordsOf = (t: string) => t.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], sounds = (w: string) => soundsLike(w) || w.toLowerCase();
/** Which words of `a` stand in `b` too, in the same order. */
function common(a: readonly string[], b: readonly string[]): boolean[] {
  const d = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const out = a.map(() => false); for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) { out[i++] = true; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; return out;
}
/** `parts` with the words nobody else heard. Empty: nothing was said that two listeners heard. `others` empty: nobody else listened, so every word is unsure. */
export function compare(parts: readonly WordsPart[], others: readonly string[]): WordsPart[] {
  const own = parts.map(p => wordsOf(p.text)), all = own.flat().map(sounds), heard = all.map(() => false); let most = 0;
  for (const o of others) { const b = wordsOf(o).map(sounds), both = common(all, b); both.forEach((x, i) => { heard[i] ||= x; }); most = Math.max(most, both.filter(Boolean).length / Math.max(1, all.length, b.length)); }
  if (others.length && most < SPOKEN) return []; let n = 0;
  return parts.map((p, i) => { const unsure = own[i].filter(() => !heard[n++]); return { at: p.at, text: p.text, ...(unsure.length && { unsure }) }; });
}
const GUJARATI = /[\u0A80-\u0AFF]/, /** Everyday Gujarati words as a Hindi ear writes them; none of them is Hindi. */ OWN = /(?<![\p{L}\p{M}])(?:आजे|हतो|हती|हता|पण|पछी|पची|छे|अने|नथी|वधारे|करिने|करीने|त्रण|त्रन|बद्धा)(?![\p{L}\p{M}])/gu;
export const looksGujarati = (texts: readonly string[]): boolean => texts.some(t => GUJARATI.test(t)) || (texts.join(' ').match(OWN) ?? []).length > 1;

/** `again` counts one more use; `at`: the second in the recording for a second in what is sent. The two first questions are one use: each service is asked once. */
export async function twoEars(env: Env, services: readonly Service[], sound: Uint8Array, kind: Kind, signal: AbortSignal, ms: number, again: () => Promise<boolean>, ask: typeof fetch = fetch, at: (second: number) => number = s => s): Promise<WordsPart[]> {
  const end = Date.now() + ms, left = () => end - Date.now(), clean = (p: readonly Piece[]) => cleanWords(p.map(x => ({ ...x, start: at(x.start) }))).parts, textOf = (p: readonly WordsPart[]) => p.map(x => x.text).join(' ');
  const [one, two] = services; if (one === 'stand-in') return clean(await hearHindi(env, services, sound, kind, signal, ms, again, ask));
  type Said = { service: Service; parts: WordsPart[] }; let why: unknown = new ServiceFault('fault');
  const first = hearHindi(env, [one], sound, kind, signal, ms * 0.6, again, ask).then((p): Said => ({ service: one, parts: clean(p) }), e => { why = e; return null; });
  const second = two ? hear(env, [two], sound, kind, undefined, signal, ms * 0.6, ask).then((p): Said => ({ service: two, parts: clean(p.pieces) }), e => { if (!(e instanceof ServiceFault && e.kind === 'full')) why = e; return null; }) : Promise.resolve(null);
  const soon = <T,>(p: Promise<T>): Promise<T | null> => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<null>(ok => { t = setTimeout(() => ok(null), Math.max(0, Math.min(WAIT_MS, left()))); })]).finally(() => clearTimeout(t)); };
  const a = await first; let b = await (a ? soon(second) : second); const main = a ?? b; if (!main) throw why; if (!a) b = null; if (!main.parts.length) return [];
  // The other service is away: Groq has a second listener of its own, with its own free day.
  if (!b && main.service === 'groq' && left() > 500) b = await soon(hear(env, ['groq'], sound, kind, undefined, signal, left(), ask, true).then((p): Said => ({ service: 'groq', parts: clean(p.pieces) }), () => null));
  const others = b ? [textOf(b.parts)] : [], said = [textOf(main.parts), ...others];
  if (looksGujarati(said) && compare(main.parts, others).length && left() > 500 && await again().catch(() => false)) {
    const by: Service = services.includes('groq') ? 'groq' : main.service, gu = await soon(hear(env, [by], sound, kind, 'gu', signal, left(), ask).then(p => clean(p.pieces), () => null));
    if (gu && GUJARATI.test(textOf(gu))) { const kept = compare(gu, said); if (kept.length) return kept; }
  }
  return compare(main.parts, others);
}
