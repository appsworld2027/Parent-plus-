// V6.4, "AI reads": the coach's words, heard, read from a photo or typed, become the classes of the check step. AI is asked once (week-read); off, slow, over its limit, offline or wrong, the fixed rules read the words and the coach goes on the same way.
// Nothing is kept: the words are in memory while the sheet is open and nowhere else.
import { supabase } from '../../auth/client';
import { DAYS, DEFAULT_NAME, type Day } from './week';
import { isHour, readByRules, type Draft, type Mark } from './drafts';
export { draftsToSittings, missing, readByRules, type Draft, type Mark } from './drafts';

export type ReadWay = 'voice' | 'photo' | 'text';
/** `by` and `why` are for tests and measuring, never shown. */
export type Reading = { classes: Draft[]; by: 'ai' | 'rules'; why?: string };
/** Asks AI. Fails with a code of week-read as its message. */
export type ReadingDeps = { ask(academy: string, way: ReadWay, words: string): Promise<unknown> };
/** `MAX_WORDS` in supabase/functions/week-read/handler.ts. */
const LONGEST = 2000, WAIT_MS = 20_000;

const live: ReadingDeps = {
  async ask(academy, way, words) {
    if (!supabase) throw new Error('UNAVAILABLE');
    const r = await supabase.functions.invoke('week-read', { body: { academy, way, words }, timeout: WAIT_MS });
    if (!r.error) return r.data;
    let code = ''; try { code = String((await (r.error as { context?: { json?(): Promise<{ code?: unknown }> } }).context?.json?.())?.code ?? ''); } catch { /* no body */ }
    throw new Error(code);
  },
};
/** The server checked the answer already; one that has not its form at all is not used in part. */
function drafts(answer: unknown): Draft[] | null {
  const list = (answer as { classes?: unknown } | null)?.classes; if (!Array.isArray(list)) return null;
  const out: Draft[] = [], word = (v: unknown) => v === null || typeof v === 'string', hour = (v: unknown) => v === null || isHour(v);
  for (const c of list as { name: string | null; days: Day[]; start: string | null; end: string | null; place: string | null; worked_out: Mark[] }[]) {
    if (!c || !word(c.name) || !word(c.place) || !hour(c.start) || !hour(c.end) || !Array.isArray(c.days) || !c.days.every(d => DAYS.includes(d)) || !Array.isArray(c.worked_out)) return null;
    const marks = (['name', 'days', 'time'] as const).filter(m => c.worked_out.includes(m) || (m === 'name' && !c.name));
    out.push({ name: c.name || DEFAULT_NAME, days: DAYS.filter(d => c.days.includes(d)), start: c.start, end: c.end, place: c.place, chk: Object.fromEntries(marks.map(m => [m, true])) });
  }
  return out;
}
const CODE = /^[A-Z_]{2,20}$/;
/** Never fails and never takes longer than 20 seconds. An empty list means: no class was found. */
export async function readWords(academy: string, way: ReadWay, words: string, deps: ReadingDeps = live): Promise<Reading> {
  const byRules = (why: string): Reading => ({ by: 'rules', why, classes: readByRules(words) });
  if (words.length > LONGEST) return byRules('LONG');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return byRules('OFFLINE');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const classes = drafts(await Promise.race([deps.ask(academy, way, words), new Promise<never>((_ok, no) => { timer = setTimeout(() => no(new Error('LATE')), WAIT_MS); })]));
    return classes ? { by: 'ai', classes } : byRules('PROVIDER');
  } catch (e) { const code = e instanceof Error ? e.message : ''; return byRules(CODE.test(code) ? code : 'UNAVAILABLE'); }
  finally { clearTimeout(timer); }
}
