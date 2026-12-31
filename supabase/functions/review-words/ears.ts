// Two listeners for one recording. Whisper writes sentences into noise and is as sure of them as of real ones, so its own sureness helps nobody (testing/v6/ai-measure/SUMMARY.md).
// One rule, in `compare`: what both heard is sure; wherever they differ is unsure, and the sentence carries the other listener's wording. No word is dropped here: "no words" is said only when no listener heard one.
import type { WordsPart } from '../_shared/review/contract.ts';
import { safetyOf } from '../_shared/review/safe.ts';
import { hear, hearHindi, ServiceFault, type Env, type Service } from '../_shared/review/services.ts';
import { cleanWords, type Kind, type Piece } from '../_shared/review/sound.ts';
import { agree, compare, wordsOf } from './compare.ts';
export { compare, places, sounds, wordsOf } from './compare.ts';

/** The second listener is not waited for longer than this once the first has answered. */
const WAIT_MS = 8000;
const GUJARATI = /[\u0A80-\u0AFF]/;
/** The letters a coach here writes; anything else is a poorer answer, never no answer. */
const lettersOf = (t: string): 'indian' | 'latin' | 'urdu' | null => (/[\u0900-\u097F\u0A80-\u0AFF]/.test(t) ? 'indian' : /[ٹڈڑںھہیےکگچپژ]/.test(t) ? 'urdu' : /\p{Script=Latin}/u.test(t) ? 'latin' : null);
/** Whose words the coach reads first; those of the other stand beside them. Harm, then letters of a coach here, then much more heard, then Indian letters: Hindi speech is often written as a sentence in some Latin language. */
function better(a: string, b: string): boolean {
  const x = wordsOf(a).length, y = wordsOf(b).length; if (!x || !y) return !x && !!y; const same = agree(a, b), la = lettersOf(a), lb = lettersOf(b);
  if (!same && !!safetyOf(a) !== !!safetyOf(b)) return !!safetyOf(b); if (!la !== !lb) return !la; if (same && GUJARATI.test(a) !== GUJARATI.test(b)) return GUJARATI.test(b);
  if (y > x * 2) return true; return !same && x <= y * 2 && la === 'latin' && lb === 'indian';
}
const /** Everyday Gujarati words as a Hindi ear writes them; none of them is Hindi. */ OWN = /(?<![\p{L}\p{M}])(?:आजे|हतो|हती|हता|पछी|पची|छे|अने|नथी|वधारे|करिने|करीने|त्रण|त्रन|बद्धा)(?![\p{L}\p{M}])/gu;
/** One answer at a time: a word both of them heard is one word. "पण" is not in the list, it is everyday Marathi too. */
export const looksGujarati = (texts: readonly string[]): boolean => texts.some(t => GUJARATI.test(t) || (t.match(OWN) ?? []).length > 1);

/** `again` counts one more use; `at`: the second in the recording for a second in what is sent. The two first questions are one use: each service is asked once. */
export async function twoEars(env: Env, services: readonly Service[], sound: Uint8Array, kind: Kind, signal: AbortSignal, ms: number, again: () => Promise<boolean>, ask: typeof fetch = fetch, at: (second: number) => number = s => s): Promise<WordsPart[]> {
  const end = Date.now() + ms, left = () => end - Date.now(), /* A listener's own sureness drops nothing: the comparison decides. */ clean = (p: readonly Piece[]) => cleanWords(p.map(x => ({ start: at(x.start), text: x.text, noSpeech: null, sure: null, repeats: x.repeats }))).parts, textOf = (p: readonly WordsPart[]) => p.map(x => x.text).join(' ');
  const [one, two] = services; if (one === 'stand-in') return clean(await hearHindi(env, services, sound, kind, signal, ms, again, ask));
  type Said = { service: Service; parts: WordsPart[] }; let why: unknown = new ServiceFault('fault');
  const first = hearHindi(env, [one], sound, kind, signal, ms * 0.6, again, ask).then((p): Said => ({ service: one, parts: clean(p) }), e => { why = e; return null; });
  const second = two ? hearHindi(env, [two], sound, kind, signal, ms * 0.6, again, ask).then((p): Said => ({ service: two, parts: clean(p) }), e => { if (!(e instanceof ServiceFault && e.kind === 'full')) why = e; return null; }) : Promise.resolve(null);
  const soon = <T,>(p: Promise<T>): Promise<T | null> => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<null>(ok => { t = setTimeout(() => ok(null), Math.max(0, Math.min(WAIT_MS, left()))); })]).finally(() => clearTimeout(t)); };
  const a = await first; let b = await (a ? soon(second) : second), main = a ?? b; if (!main) throw why; if (!a) b = null;
  if (b && better(textOf(main.parts), textOf(b.parts))) [main, b] = [b, main]; if (!main.parts.length) return [];
  // The other service is away: Groq has a second listener of its own, with its own free day.
  if (!b && main.service === 'groq' && left() > 500) b = await soon(hear(env, ['groq'], sound, kind, undefined, signal, left(), ask, true).then((p): Said => ({ service: 'groq', parts: clean(p.pieces) }), () => null));
  const others = b ? [textOf(b.parts)] : [], said = [textOf(main.parts), ...others];
  if (!said.some(t => GUJARATI.test(t)) /* else it is readable already */ && looksGujarati(said) && left() > 500 && await again().catch(() => false)) {
    const by: Service = services.includes('groq') ? 'groq' : main.service, gu = await soon(hear(env, [by], sound, kind, 'gu', signal, left(), ask).then(p => clean(p.pieces), () => null));
    if (gu && GUJARATI.test(textOf(gu)) && said.some(t => agree(textOf(gu), t))) return compare(gu, said);
  }
  return compare(main.parts, others);
}
