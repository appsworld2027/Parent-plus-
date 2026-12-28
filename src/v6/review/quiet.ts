// The three AI services of V6.6 are asked through here. One that said "off", or that cannot be reached, is not asked again and again (QA-DEF-15046): the screens get the same answer without another request.
import type { ReviewAiError } from '../../contracts/reviewAi';

export const OFF_MS = 60 * 60_000, UNREACHED_MS = 10 * 60_000;
/** The first time may be a weak moment of the connection, or a service just being switched on: "Try again" does try again, once. */
const TRIES = 2;
type Rest = { until: number; code: string; missed: number };
let rests: Record<string, Rest> = {};
/** Everything may be asked again. */
export const wakeServices = () => { rests = {}; };

type Answer = { data: unknown; error: unknown };
const fails = (code: string) => Object.assign(new Error('No answer'), { code });
/** Answers, or throws with the server's `code`; '' when nothing answered. */
export async function askService<T>(name: string, ask: () => Promise<Answer>): Promise<T> {
  const rest = rests[name]; if (rest && Date.now() < rest.until) throw fails(rest.code);
  const { data, error } = await ask(); if (!error) { delete rests[name]; return data as T; }
  const context = (error as { context?: { name?: string; json?: () => Promise<{ code?: string } | null> } }).context;
  let code = ''; try { code = (await context?.json?.())?.code ?? ''; } catch { /* no answer of ours */ }
  const off = code === 'OFF' || code === 'SETUP' satisfies ReviewAiError;
  if ((code && !off) || context?.name === 'AbortError') delete rests[name]; // it is there: full, slow, refused, or the coach left
  else { const missed = (rest?.missed ?? 0) + 1; rests[name] = missed < TRIES ? { until: 0, code, missed } : { until: Date.now() + (off ? OFF_MS : UNREACHED_MS), code, missed: 0 }; }
  throw fails(code);
}
