// The coach's answers about words that may be a child's name (V6-R-27): for one text, never kept for the next. The database asks for the same answers before anything leaves (202612251000_v6_names_ask.sql).
import { staleCode } from '../auth/requestBudget';
import { shipped } from '../library';
import type { Names } from './childNames';

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const same = (w: string) => w.trim().toLowerCase().normalize('NFC');
/** An answer belongs to a text and to whom it goes: "Meeraji" is no other child in a note for Meera, but it is in one for Mira (P266). */
export const about = (to: string | null | undefined, text: string) => `${to ?? ''}\n${text}`;
/** By `about`: each word as the coach wrote it, with what the coach said. true: a child's name. false: an ordinary word. null: the server asks, no answer yet. */
export type Said = Readonly<Record<string, Readonly<Record<string, { word: string; name: boolean | null }>>>>;
export const nothingSaid: Said = {};
/** An answer, or words the server asks about; an answer that was given stays. */
export const saidOf = (all: Said, text: string, words: Record<string, boolean | null>): Said => {
  const now = { ...all[text] }; for (const [word, name] of Object.entries(words)) { const was = now[same(word)]; if (!was) now[same(word)] = { word, name }; else if (name !== null) now[same(word)] = { word: was.word, name }; }
  return { ...all, [text]: now };
};
export type Judged = { /** The word that is a name, by the rule or by the coach. */ named?: string; /** A child is named: it cannot go. */ stopped: boolean; /** The next word to ask about. */ next?: string; /** The word the coach called a name, when only the coach did: it can be answered again. */ undo?: string; ordinary: string[]; /** It may go. */ ready: boolean };
export function judge(all: Said, text: string, found: Names): Judged {
  const said = all[text] ?? {}, asked = [...found.ask, ...Object.keys(said).filter(k => !found.ask.some(a => same(a) === k)).map(k => said[k].word)], answer = (w: string) => said[same(w)]?.name, yes = asked.find(w => answer(w) === true);
  if (found.certain || yes) return { named: found.certain ? found.word : yes, next: undefined, undo: found.certain ? undefined : yes, stopped: true, ordinary: [], ready: false };
  const next = asked.find(w => answer(w) !== false);
  return { named: undefined, stopped: false, next, ordinary: asked.filter(w => answer(w) === false), ready: !next };
}
/** Words still to ask about, of those found. */
export const unanswered = (ask: readonly string[], ordinary: readonly string[]) => ask.filter(w => !ordinary.some(o => same(o) === same(w)));

const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? ''), missing = (e: unknown) => ['PGRST202', '42883'].includes(codeOf(e));
/** `recipient`: the child a note is about, the academy for a message to a class, the link of a private conversation. Sent just before the text itself. A server without the question decides by its own rule, which refuses more. */
export async function sayOrdinary(client: Rpc, recipient: string, text: string, words: readonly string[]): Promise<void> {
  if (!words.length) return;
  const r = await client.rpc('v6_ordinary_words', { recipient, said: text, words: [...words] }); if (r.error && !missing(r.error)) throw r.error;
}
/** The database refused a text because a word in it was not answered for. The client may hand its P0409 on as 40001. */
export const asksForAnswer = (e: unknown): boolean => staleCode(codeOf(e)) && /may be a child's name/.test(String((e as { message?: unknown }).message ?? ''));
/** Which words: for a screen that does not hold every child of the academy (an invited coach, the private conversation). */
export async function wordsToAsk(client: Rpc, to: { batch: string; student: string | null } | { link: string }, text: string): Promise<string[]> {
  try { const r = await ('link' in to ? client.rpc('v6_message_words_to_ask', { target_link: to.link, said: text }) : client.rpc('v6_words_to_ask', { target_batch: to.batch, target_student: to.student, said: text })); return !r.error && Array.isArray(r.data) ? (r.data as string[]) : []; }
  catch { return []; }
}
/** The class has had its messages for now: ten an hour, thirty a day (claim_broadcast). Pressing again does not help (QA-DEF-13791). */
export const tooMany = (e: unknown): boolean => { const { code, message } = (e ?? {}) as { code?: unknown; message?: unknown }; return code === '54000' && /too many messages/i.test(String(message ?? '')); };
/** For an earlier screen, which has no question to show: what stopped the message, or null when it was something else. */
export async function sayWhyNot(client: Rpc, e: unknown, to: { batch: string; student: string | null } | { link: string }, text: string): Promise<string | null> {
  if (/cannot name a child/.test(String((e as { message?: unknown } | null)?.message ?? ''))) return shipped('classes.names-a-child');
  if (tooMany(e)) return shipped('classes.too-many-messages');
  if (!asksForAnswer(e)) return null;
  const word = (await wordsToAsk(client, to, text))[0]; return word ? shipped('names.looks-like', { word }) : shipped('names.unclear');
}
