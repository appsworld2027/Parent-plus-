// The one way out of the Voice lab. One request = one call that leaves our server: each is counted in the database first, and only then sent (docs/product/voice-lab/CONTRACT.md section 5).
// What it hands on is kept as it was handed on, so "what was sent" on the page is never a second making of it. Nothing is stored or logged here.
import type { LabError, LabService, Left, Sent, Status } from '../_shared/voice-lab/contract.ts';
import { mayAsk, ServiceFault, type Env } from '../_shared/review/services.ts';

/** An answer to the page that is a code. */
export class Refused extends Error { code: LabError; words?: string[]; constructor(code: LabError, words?: string[]) { super(code); this.code = code; this.words = words; } }

/** Whose day an address uses. An address that is not here is never asked. */
const HOSTS: Record<string, LabService> = { 'api.cloudflare.com': 'cloudflare', 'api.groq.com': 'groq', 'api.sarvam.ai': 'sarvam' };
const KEYS: Record<LabService, string[]> = { cloudflare: ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'], groq: ['GROQ_API_KEY'], sarvam: ['SARVAM_API_KEY'] };
const open = (env: Env, s: LabService) => (s === 'sarvam' ? !!env.SARVAM_API_KEY && env.SARVAM_ZDR_CONFIRMED === 'yes' : mayAsk(env, s));
/** May this service be asked, and if not, why, in plain words. */
export function statusOf(env: Env, service: LabService): Status {
  if (open(env, service)) return { state: 'ready', why: '' };
  return { state: 'needs-key', why: KEYS[service].every(k => env[k]) && env[`${service.toUpperCase()}_ZDR_CONFIRMED`] !== 'yes' ? 'The no-storage promise of this service is not confirmed on our server.' : 'There is no working key for this service on our server.' };
}
/** One letter as it stands, or as JSON may write it ("\/", "\u002f"), also in JSON inside JSON, where the strokes double. */
const written = (c: string) => { const hex = c.charCodeAt(0).toString(16).padStart(4, '0').replace(/[a-f]/g, h => `[${h}${h.toUpperCase()}]`), own = c.replace(/[^A-Za-z0-9]/, '\\$&'); return `(?:${/[A-Za-z0-9]/.test(c) ? own : `\\\\{0,7}${own}`}|\\\\{1,7}u${hex})`; };
const ORG = new RegExp(`\\b${[...'org_'].map(written).join('')}(?:[A-Za-z0-9]|\\\\{1,7}u00[3-7][0-9A-Fa-f]){8,}`, 'g');
/** Keys and account numbers out of a text: a service may repeat them in its answer. */
export function withoutSecrets(env: Env, text: string): string {
  for (const v of Object.values(KEYS).flat().map(k => env[k])) if (v) text = text.replace(new RegExp(v.split('').map(written).join(''), 'g'), '…');
  return text.replace(ORG, 'org_…');
}

export type Counted = {
  ask: typeof fetch; /** Calls that left. */ calls: number; /** After the last count. */ left: Left | null; /** Why a call was not let out. */ refused: LabError | null;
  /** The time was over while a service was asked. */ late: boolean; /** Of the last call; null: no answer came. */ status: number | null;
  /** Why the last call gave nothing of use: services.ts tells every error as fault or full, so it is remembered here. */ code(e: unknown): LabError;
};
/** `use` counts one request, or refuses. `sent` gets every call that leaves, before it leaves; without it nothing is kept (sound is not). */
export function counted(d: { env: Env; service: LabService; send: typeof fetch; use(service: LabService): Promise<Left>; sent?: Sent[] }): Counted {
  const state: Counted = { calls: 0, left: null, refused: null, late: false, status: null,
  code(e) {
    if (state.refused) return state.refused; if (state.late) return 'SLOW'; if (!state.calls) return 'UNAVAILABLE';
    return e instanceof ServiceFault && e.kind === 'full' ? 'FULL' : state.status !== null && state.status >= 200 && state.status < 300 ? 'BAD_ANSWER' : 'PROVIDER';
  },
  async ask(input, init) {
    const url = String(input), body = init?.body, signal = init?.signal, fault = () => new ServiceFault('fault');
    if (HOSTS[new URL(url).hostname] !== d.service || !url.startsWith('https:') || init?.method !== 'POST' || !open(d.env, d.service) || (d.sent && typeof body !== 'string')) { state.refused = 'UNAVAILABLE'; throw fault(); }
    if (signal?.aborted) { state.late = true; throw fault(); }
    try { state.left = await d.use(d.service); } catch (e) { state.refused = e instanceof Refused ? e.code : 'UNAVAILABLE'; throw fault(); }
    if (signal?.aborted) { state.late = true; throw fault(); }
    const began = Date.now(), text = typeof body === 'string' ? body : '', kept: Sent = { service: d.service, method: 'POST', url: withoutSecrets(d.env, url), body: text, ms: 0, bytes: new TextEncoder().encode(text).length, status: null, raw: '' };
    state.calls++; state.status = null; d.sent?.push(kept);
    // Cleaned once, and only the cleaned answer is handed on: a key inside a good answer would else stand in a line or a transcript.
    // A redirect would be a second call to an address nobody checked.
    try { const r = await d.send(url, { ...init, redirect: 'error' }), raw = withoutSecrets(d.env, await r.text()); state.status = kept.status = r.status; kept.raw = raw; return new Response([204, 205, 304].includes(r.status) ? null : raw, { status: r.status }); }
    catch { if (signal?.aborted) state.late = true; throw fault(); }
    finally { kept.ms = Date.now() - began; }
  } };
  return state;
}
