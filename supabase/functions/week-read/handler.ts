// week-read: a coach's words (heard, read from a photo or typed) come in, the weekly classes in them go out (07-V6.4-CHANGES 4.2). Asked once, after the coach has finished.
// Nothing is stored or logged here: not the words, not the AI's answer, not the provider's fault. On every code below the app reads the words with its own fixed rules.
import { checkClasses, WAYS, type Way } from './check.ts';
import type { Reader } from './reader.ts';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_WORDS = 2000;
/** The app gives up after 15 seconds (src/auth/requestBudget.ts) and must have the answer before; the whole call, the checks included, ends here. */
const LONGEST_MS = 14_000, MAX_BODY = 32_768;
export type Quota = 'ok' | 'limit' | 'limit_month';
export interface WeekReadDeps {
  /** The off switch: the setting WEEK_READ_AI is exactly "on". */
  on: boolean; reader: Reader | null;
  verifyUser(token: string, signal: AbortSignal): Promise<{ id: string } | null>;
  ownsAcademy(academy: string, user: string, token: string, signal: AbortSignal): Promise<boolean>;
  reserveQuota(academy: string, user: string, signal: AbortSignal): Promise<Quota>;
}
/** What reserve_week_read said. Any other failure (not applied, not reachable) throws: the words are then not sent on. */
export function quotaAnswer(ok: boolean, code: string): Quota {
  if (ok) return 'ok';
  if (code === 'P0409') return 'limit';
  if (code === 'P0002') return 'limit_month';
  throw new Error('quota');
}
type Asked = { academy: string; way: Way; words: string; language?: string };
function asked(body: string): Asked | null {
  let v: Record<string, unknown> | null; try { v = JSON.parse(body); } catch { return null; }
  if (!v || typeof v.academy !== 'string' || !uuid.test(v.academy) || !(WAYS as readonly unknown[]).includes(v.way) || typeof v.words !== 'string' || !v.words.trim() || v.words.length > MAX_WORDS) return null;
  if (v.language !== undefined && v.language !== null && (typeof v.language !== 'string' || !/^[A-Za-z]{2,12}(?:-[A-Za-z]{2,4})?$/.test(v.language))) return null;
  return { academy: v.academy, way: v.way as Way, words: v.words, ...(v.language ? { language: v.language as string } : {}) };
}
export function createWeekReadHandler(deps: WeekReadDeps) {
  return async (request: Request): Promise<Response> => {
    const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } });
    if (request.method === 'OPTIONS') return reply(200, {});
    if (request.method !== 'POST') return reply(405, { code: 'METHOD' });
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), LONGEST_MS), { signal } = stop;
    const inTime = <T>(work: Promise<T>) => Promise.race([work, new Promise<never>((_ok, no) => { const late = () => no(new Error('late')); if (signal.aborted) late(); else signal.addEventListener('abort', late, { once: true }); })]);
    try {
      const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
      const user = token ? await inTime(deps.verifyUser(token, signal)) : null;
      if (!token || !user || !uuid.test(user.id)) return reply(401, { code: 'UNAUTHORIZED' });
      if (!deps.on) return reply(503, { code: 'OFF' });
      if (!deps.reader) return reply(503, { code: 'SETUP' });
      if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return reply(413, { code: 'INVALID' });
      const body = await inTime(request.text()); if (body.length > MAX_BODY) return reply(413, { code: 'INVALID' });
      const said = asked(body); if (!said) return reply(400, { code: 'INVALID' });
      if (!await inTime(deps.ownsAcademy(said.academy, user.id, token, signal))) return reply(403, { code: 'UNAUTHORIZED' });
      const quota = await inTime(deps.reserveQuota(said.academy, user.id, signal));
      if (quota !== 'ok') return reply(429, { code: quota === 'limit_month' ? 'LIMIT_MONTH' : 'LIMIT' });
      const { academy: _academy, ...words } = said; let classes = null;
      try { classes = checkClasses(await inTime(deps.reader(words, signal)), said.words); } catch { /* told as PROVIDER */ }
      return classes ? reply(200, { classes }) : reply(502, { code: 'PROVIDER' });
    } catch { return reply(502, { code: 'UNAVAILABLE' }); }
    finally { clearTimeout(timer); }
  };
}
