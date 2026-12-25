// V6.4, "AI reads": the coach's words, heard, read from a photo or typed, become the classes of the check step. AI is asked once (week-read); off, slow, over its limit, offline or wrong, the fixed rules read the words and the coach goes on the same way.
// Nothing is kept: the words are in memory while the sheet is open and nowhere else.
import { supabase } from '../../auth/client';
import { draftsOf, readByRules, type Draft } from './drafts';
export { draftsToSittings, missing, readByRules, type Draft, type Mark } from './drafts';

export type ReadWay = 'voice' | 'photo' | 'text';
/** `by` and `why` are for tests and measuring, never shown. */
export type Reading = { classes: Draft[]; by: 'ai' | 'rules'; why?: string };
/** Asks AI. Fails with a code of week-read as its message. */
export type ReadingDeps = { ask(academy: string, way: ReadWay, words: string): Promise<unknown> };
/** `MAX_WORDS` in supabase/functions/week-read/handler.ts. */
const LONGEST = 2000, WAIT_MS = 20_000;
/** The fixed rules read no more than this, up to the last whole line or sentence: a whole page of a timetable, and still at once on an old phone. */
const RULES_READ = 8000;
const capped = (words: string) => { if (words.length <= RULES_READ) return words; const cut = words.slice(0, RULES_READ), end = Math.max(cut.lastIndexOf('\n'), cut.lastIndexOf('. '), cut.lastIndexOf('। ')); return cut.slice(0, end > RULES_READ / 2 ? end : Math.max(cut.lastIndexOf(' '), 1)); };

const live: ReadingDeps = {
  async ask(academy, way, words) {
    if (!supabase) throw new Error('UNAVAILABLE');
    const r = await supabase.functions.invoke('week-read', { body: { academy, way, words }, timeout: WAIT_MS });
    if (!r.error) return r.data;
    let code = ''; try { code = String((await (r.error as { context?: { json?(): Promise<{ code?: unknown }> } }).context?.json?.())?.code ?? ''); } catch { /* no body */ }
    throw new Error(code);
  },
};
const CODE = /^[A-Z_]{2,20}$/;
/** Never fails and never takes longer than 20 seconds. An empty list means: no class was found. */
export async function readWords(academy: string, way: ReadWay, words: string, deps: ReadingDeps = live): Promise<Reading> {
  const byRules = (why: string): Reading => ({ by: 'rules', why, classes: readByRules(capped(words)) });
  if (words.length > LONGEST) return byRules('LONG');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return byRules('OFFLINE');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const classes = draftsOf(await Promise.race([deps.ask(academy, way, words), new Promise<never>((_ok, no) => { timer = setTimeout(() => no(new Error('LATE')), WAIT_MS); })]));
    return classes ? { by: 'ai', classes } : byRules('PROVIDER');
  } catch (e) { const code = e instanceof Error ? e.message : ''; return byRules(CODE.test(code) ? code : 'UNAVAILABLE'); }
  finally { clearTimeout(timer); }
}
