// The coach's answers about words that may be a child's name (V6-R-27): for one text, never kept for the next. The database asks for the same answers before anything leaves (202612251000_v6_names_ask.sql).
import { staleCode } from '../auth/requestBudget';
import type { Names } from './childNames';

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const same = (w: string) => w.trim().toLowerCase().normalize('NFC');
/** By text: each word as the coach wrote it, with what the coach said. true: a child's name. false: an ordinary word. null: the server asks, no answer yet. */
export type Said = Readonly<Record<string, Readonly<Record<string, { word: string; name: boolean | null }>>>>;
export const nothingSaid: Said = {};
/** An answer, or words the server asks about; an answer that was given stays. */
export const saidOf = (all: Said, text: string, words: Record<string, boolean | null>): Said => {
  const now = { ...all[text] }; for (const [word, name] of Object.entries(words)) { const was = now[same(word)]; if (!was) now[same(word)] = { word, name }; else if (name !== null) now[same(word)] = { word: was.word, name }; }
  return { ...all, [text]: now };
};
export type Judged = { /** The word that is a name, by the rule or by the coach. */ named?: string; /** A child is named: it cannot go. */ stopped: boolean; /** The next word to ask about. */ next?: string; ordinary: string[]; /** It may go. */ ready: boolean };
export function judge(all: Said, text: string, found: Names): Judged {
  const said = all[text] ?? {}, asked = [...found.ask, ...Object.keys(said).filter(k => !found.ask.some(a => same(a) === k)).map(k => said[k].word)], answer = (w: string) => said[same(w)]?.name, yes = asked.find(w => answer(w) === true);
  if (found.certain || yes) return { named: found.certain ? found.word : yes, next: undefined, stopped: true, ordinary: [], ready: false };
  const next = asked.find(w => answer(w) !== false);
  return { named: undefined, stopped: false, next, ordinary: asked.filter(w => answer(w) === false), ready: !next };
}
/** Words still to ask about, of those found. */
export const unanswered = (ask: readonly string[], ordinary: readonly string[]) => ask.filter(w => !ordinary.some(o => same(o) === same(w)));

const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? ''), missing = (e: unknown) => ['PGRST202', '42883'].includes(codeOf(e));
/** Sent just before the text itself. A server without the question decides by its own rule, which refuses more. */
export async function sayOrdinary(client: Rpc, text: string, words: readonly string[]): Promise<void> {
  if (!words.length) return;
  const r = await client.rpc('v6_ordinary_words', { said: text, words: [...words] }); if (r.error && !missing(r.error)) throw r.error;
}
/** The database refused a text because a word in it was not answered for. The client may hand its P0409 on as 40001. */
export const asksForAnswer = (e: unknown): boolean => staleCode(codeOf(e)) && /may be a child's name/.test(String((e as { message?: unknown }).message ?? ''));
/** Which words: for a screen that does not hold every child of the academy (an invited coach, the private conversation). */
export async function wordsToAsk(client: Rpc, to: { batch: string; student: string | null } | { link: string }, text: string): Promise<string[]> {
  try { const r = await ('link' in to ? client.rpc('v6_message_words_to_ask', { target_link: to.link, said: text }) : client.rpc('v6_words_to_ask', { target_batch: to.batch, target_student: to.student, said: text })); return !r.error && Array.isArray(r.data) ? (r.data as string[]) : []; }
  catch { return []; }
}
