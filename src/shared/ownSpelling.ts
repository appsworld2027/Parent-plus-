// "How do you write it in your language?" (05-DECISIONS, names): how a child's name is written in the script the coach writes to families in, said once by the coach. The rule then compares with the exact spelling.
// The contract between the screens (src/v6/names/Spelling.tsx) and the rule and database (202612251700). A server without it knows no script, so nothing is asked.
export type Script = 'latin' | 'devanagari' | 'gujarati' | 'gurmukhi' | 'bengali' | 'odia' | 'tamil' | 'telugu' | 'kannada' | 'malayalam' | 'urdu';
export type Spelling = { student: string; script: Script; /** null: the coach left it out. */ written: string | null };
export type Spellings = { /** The scripts this coach writes to families in; none when not known. */ scripts: readonly Script[]; said: readonly Spelling[] };
/** Not read, or a server without the question: this very object. Then nothing is asked and nothing is said. */
export const NOTHING_KNOWN: Spellings = { scripts: [], said: [] };
type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };

const LETTERS: Record<Script, RegExp> = { latin: /\p{Script=Latin}/u, devanagari: /\p{Script=Devanagari}/u, gujarati: /\p{Script=Gujarati}/u, gurmukhi: /\p{Script=Gurmukhi}/u, bengali: /\p{Script=Bengali}/u, odia: /\p{Script=Oriya}/u, tamil: /\p{Script=Tamil}/u, telugu: /\p{Script=Telugu}/u, kannada: /\p{Script=Kannada}/u, malayalam: /\p{Script=Malayalam}/u, urdu: /\p{Script=Arabic}/u };
const SCRIPTS = Object.keys(LETTERS) as Script[];
/** The scripts a text is written in. */
export const scriptsIn = (text: string): Script[] => SCRIPTS.filter(s => LETTERS[s].test(text));
/** Every letter of the answer is of that script. */
export const fitsScript = (written: string, script: Script): boolean => LETTERS[script].test(written) && scriptsIn(written).length === 1;

const missing = (e: unknown) => ['PGRST202', '42883'].includes(String((e as { code?: unknown } | null)?.code ?? ''));
export async function loadSpellings(client: Rpc, academy: string): Promise<Spellings> {
  const r = await client.rpc('v6_name_spellings', { target_academy: academy }); if (r.error) { if (missing(r.error)) return NOTHING_KNOWN; throw r.error; }
  const d = (r.data ?? {}) as { scripts?: unknown; said?: unknown }, known = (s: unknown): s is Script => SCRIPTS.includes(s as Script);
  return { scripts: Array.isArray(d.scripts) ? d.scripts.filter(known) : [], said: Array.isArray(d.said) ? (d.said as Spelling[]).filter(x => !!x && known(x.script) && typeof x.student === 'string').map(x => ({ student: x.student, script: x.script, written: typeof x.written === 'string' ? x.written : null })) : [] };
}
/** `name`: the name on the screen, so an answer never lands on one corrected meanwhile. Throws 42501 (not yours), 22023 (other letters, or longer than 60), P0409 (the name has changed). */
export async function saveSpelling(client: Rpc, a: Spelling & { name: string }): Promise<void> { const r = await client.rpc('v6_save_name_spelling', { target_student: a.student, name: a.name, script: a.script, written: a.written }); if (r.error) throw r.error; }
/** '' when there is no good one: the coach then writes it. The suggestion itself is P300's. */
export const suggestSpelling = (_name: string, _script: Script): string => '';
/** The script to ask for, or null: the name stands in it already, it was answered or left out, or the coach writes in no other. `student` null: a child who is being added now. */
export function scriptToAsk(name: string, student: string | null, s: Spellings): Script | null {
  const own = scriptsIn(name); return own.length ? s.scripts.find(x => !own.includes(x) && !s.said.some(a => a.student === student && a.script === x)) ?? null : null;
}
/** Children whose name stands in another script than this text and nobody wrote in the text's. What the coach has sent before does not matter. */
export function notChecked(text: string, children: readonly { id: string; name: string }[], s: Spellings): string[] {
  const used = scriptsIn(text); return children.filter(k => { const own = scriptsIn(k.name); return own.length > 0 && used.some(x => !own.includes(x) && !s.said.some(a => a.student === k.id && a.script === x && a.written)); }).map(k => k.id);
}
