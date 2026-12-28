// What the three functions share: who asks, may they, is it switched on, is there time, and an answer that never says more than a code (10-V6.6-CHANGES 6.4).
// Nothing is kept or logged here: not the words, not a name, not a picture, not what a service said, also not when something fails.
import { ERRORS, LIMITS, SERVER_MS, type AiActivity, type AiChild, type MomentWho, type ReviewAiError } from './contract.ts';
import { readServices, ServiceFault, type Env, type Job, type Service } from './services.ts';

export type Reserved = 'ok' | 'limit' | 'not-yours';
export interface Deps {
  env: Env; fetch?: typeof fetch;
  verifyUser(token: string, signal: AbortSignal): Promise<{ id: string } | null>;
  /** The children this coach teaches in the academy whose parent said yes to AI notes; null when the person does not coach there. Asked with the coach's own sign-in. */
  coach(academy: string, token: string, signal: AbortSignal): Promise<Set<string> | null>;
  /** Every child of the academy, also of other classes and those who left, with every spelling the coach has confirmed. Only to hide the names; none of it goes back to the phone. */
  names(academy: string, signal: AbortSignal): Promise<AiChild[]>;
  /** Counts one use, right before a service is asked. */
  reserve(academy: string, user: string, job: Job, signal: AbortSignal): Promise<Reserved>;
}
/** What class_media_agreements said. Any other failure (not applied, not reachable) throws: nothing is then sent on. */
export function agreements(ok: boolean, code: string, rows: unknown): Set<string> | null {
  if (!ok && code === '42501') return null; if (!ok || !Array.isArray(rows)) throw new Error('agreements');
  return new Set(rows.flatMap(r => (r && r.ai_notes === true && typeof r.student_id === 'string' ? [r.student_id] : [])));
}
/** What ai_child_names said. Without the list nothing is sent on. */
export function childNames(ok: boolean, rows: unknown): AiChild[] {
  if (!ok || !Array.isArray(rows)) throw new Error('names');
  return rows.flatMap(r => { const names = r && typeof r.id === 'string' && Array.isArray(r.names) ? r.names.filter((n: unknown): n is string => typeof n === 'string' && !!n.trim()) : []; return names.length ? [{ id: r.id, names }] : []; });
}
/** The phone's children with every spelling the server knows, and everybody else of the academy among the others: they are hidden, and come back as "not on your list". */
export function withAcademy<T extends { children: AiChild[]; others?: string[] }>(r: T, academy: readonly AiChild[]): T {
  const known = new Map(academy.map(c => [c.id.toLowerCase(), c.names])), mine = new Set(r.children.map(c => c.id.toLowerCase()));
  return { ...r, children: r.children.map(c => ({ id: c.id, names: [...new Set([...c.names, ...(known.get(c.id.toLowerCase()) ?? [])])] })), others: [...(r.others ?? []), ...academy.filter(c => !mine.has(c.id.toLowerCase())).flatMap(c => c.names)] };
}
/** What reserve_ai_use said. */
export function reserved(ok: boolean, code: string): Reserved { if (ok) return 'ok'; if (code === 'P0409') return 'limit'; if (code === '42501') return 'not-yours'; throw new Error('reserve'); }
/** An answer to the app that is a code. */
export class Refusal extends Error { code: ReviewAiError; constructor(code: ReviewAiError) { super(code); this.code = code; } }

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (v: unknown): v is string => typeof v === 'string' && uuid.test(v);
export const need = (ok: unknown, code: ReviewAiError = 'INVALID'): void => { if (!ok) throw new Refusal(code); };
export const isText = (v: unknown, max: number, empty = true): v is string => typeof v === 'string' && v.length <= max && (empty || !!v.trim());
export const isList = <T>(v: unknown, max: number, each: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.length <= max && v.every(each);
export const isLabel = (max: number) => (v: unknown): v is string => isText(v, max, false);
export const isChild = (v: unknown): v is AiChild => { const c = v as AiChild | null; return !!c && typeof c === 'object' && isId(c.id) && isList(c.names, LIMITS.names, isLabel(LIMITS.name)) && c.names.length > 0; };
export const isActivity = (v: unknown): v is AiActivity => { const a = v as AiActivity | null; return !!a && typeof a === 'object' && isText(a.key, LIMITS.label, false) && isText(a.name, LIMITS.label, false); };
export const once = (ids: readonly string[]) => new Set(ids).size === ids.length;
/** Who can be seen, as the coach said: at least one child, or nobody; never both. */
export function seen(who: MomentWho): string[] { need(who && typeof who === 'object' && isList(who.visible, LIMITS.children, isId) && typeof who.none === 'boolean' && once(who.visible) && !(who.none && who.visible.length)); need(who.none || who.visible.length, 'WHO'); return who.visible; }
export function parse(text: unknown): Record<string, unknown> { let v: unknown = null; try { v = JSON.parse(String(text)); } catch { /* told below */ } need(v && typeof v === 'object' && !Array.isArray(v)); return v as Record<string, unknown>; }
export type Form = { get(name: string): unknown; getAll(name: string): unknown[]; keys(): Iterable<string> };
export async function readForm(r: Request, max: number): Promise<Form> { need(Number(r.headers.get('Content-Length') ?? 0) <= max, 'TOO_LARGE'); const f = await r.formData().catch(() => null); need(f); return f as unknown as Form; }

export type Asked = {
  signal: AbortSignal; /** Milliseconds left for the services. */ left(): number; /** This request may take so long from its beginning. */ within(ms: number): void; services: readonly Service[];
  /** Stops here unless the person coaches in this academy, and the parent of everyone who can be seen said yes. */ mayUse(academy: string, visible?: readonly string[]): Promise<void>;
  /** The request with the academy's own names added. */ hideAll<T extends { academy: string; children: AiChild[]; others?: string[] }>(r: T): Promise<T>;
  /** Counts one use. The last thing before a service is asked. */ count(academy: string): Promise<void>;
};
export function createHandler(job: Job, deps: Deps, work: (request: Request, a: Asked) => Promise<unknown>) {
  return async (request: Request): Promise<Response> => {
    const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } });
    if (request.method === 'OPTIONS') return reply(200, {}); if (request.method !== 'POST') return reply(ERRORS.METHOD, { code: 'METHOD' });
    const stop = new AbortController(), began = Date.now(), { signal } = stop; let sent = false, end = began + SERVER_MS[job], timer = setTimeout(() => stop.abort(), SERVER_MS[job]);
    const late = new Promise<never>((_ok, no) => signal.addEventListener('abort', () => no(new Error('late')), { once: true })); late.catch(() => undefined);
    const inTime = async (): Promise<unknown> => {
      const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1], user = token ? await deps.verifyUser(token, signal) : null; if (!token || !user || !isId(user.id)) throw new Refusal('SIGN_IN');
      const { state, services } = readServices(deps.env, job); if (state !== 'ON') throw new Refusal(state);
      return work(request, { signal, services, left: () => Math.max(0, end - Date.now() - 300),
        within(ms) { clearTimeout(timer); end = began + ms; timer = setTimeout(() => stop.abort(), end - Date.now()); },
        async mayUse(academy, visible = []) { const yes = await deps.coach(academy, token, signal); if (!yes) throw new Refusal('NOT_YOURS'); need(visible.every(id => yes.has(id)), 'NO_AGREEMENT'); },
        async hideAll(r) { return withAcademy(r, await deps.names(r.academy, signal)); },
        async count(academy) { const said = await deps.reserve(academy, user.id, job, signal); if (said !== 'ok') throw new Refusal(said === 'limit' ? 'LIMIT' : 'NOT_YOURS'); if (signal.aborted) throw new Error('late'); sent = true; } });
    };
    try { return reply(200, await Promise.race([inTime(), late])); }
    catch (e) { const code: ReviewAiError = e instanceof Refusal ? e.code : e instanceof ServiceFault ? (e.kind === 'full' ? 'BUSY' : 'PROVIDER') : sent ? (signal.aborted ? 'BUSY' : 'PROVIDER') : 'UNAVAILABLE'; return reply(ERRORS[code], { code }); }
    finally { clearTimeout(timer); }
  };
}
