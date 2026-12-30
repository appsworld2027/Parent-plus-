// Who is asked, and how (10-V6.6-CHANGES 6.5). Free services only, Cloudflare first and Groq behind it, and only one that keeps nothing of what it is given.
// A key alone never switches anything on: GROQ_API_KEY belongs to the live app as well. Three things must be there: the job's own switch "on", the service's key, and the service's own "zero data retention confirmed".
// Read from the makers' own pages on 28 Dec 2026: 10-V6.6-CHANGES 6.5.
import { LIMITS } from './contract.ts';
import type { Kind, Piece } from './sound.ts';
import { MIME } from './sound.ts';
import type { Question } from './sort.ts';

export type Env = Record<string, string | undefined>;
export type Job = 'words' | 'sort' | 'moment';
export type Service = 'cloudflare' | 'groq' | 'stand-in';
/** The server's settings. The keys and accounts are secrets; the others are not. */
export const SETTINGS = {
  words: { on: 'REVIEW_WORDS_AI', services: 'REVIEW_WORDS_SERVICES', usual: ['cloudflare', 'groq'] },
  sort: { on: 'REVIEW_SORT_AI', services: 'REVIEW_SORT_SERVICES', usual: ['cloudflare', 'groq'] },
  moment: { on: 'MOMENT_NOTES_AI', services: 'MOMENT_NOTES_SERVICES', usual: ['cloudflare'] },
} as const satisfies Record<Job, { on: string; services: string; usual: Service[] }>;
export const MODELS = { cloudflare: { hear: '@cf/openai/whisper-large-v3-turbo', think: '@cf/google/gemma-4-26b-a4b-it' }, groq: { hear: 'whisper-large-v3', /** Another listener, for the comparison in review-words/ears.ts. */ hearToo: 'whisper-large-v3-turbo', think: 'openai/gpt-oss-120b' } } as const;

/** Nothing of the service's own text is in it: that text may repeat the coach's words. */
export class ServiceFault extends Error { kind: 'full' | 'fault'; constructor(kind: 'full' | 'fault') { super(kind); this.kind = kind; } }

/** The one door. Asked again right before anything is sent. */
export function mayAsk(env: Env, service: Service): boolean {
  if (service === 'stand-in') return true;
  if (service === 'cloudflare') return env.CLOUDFLARE_ZDR_CONFIRMED === 'yes' && !!env.CLOUDFLARE_API_TOKEN && /^[0-9a-z]{8,64}$/i.test(env.CLOUDFLARE_ACCOUNT_ID ?? '');
  return service === 'groq' && env.GROQ_ZDR_CONFIRMED === 'yes' && !!env.GROQ_API_KEY;
}
/** A long note is slow at Cloudflare's model, so Groq is asked first (measured 28 Dec 2026: testing/v6/p314/v66-ai-measurement-2.md). */
export const sortOrder = (services: readonly Service[], letters: number): Service[] => (letters > LIMITS.longWords && services.includes('groq') ? ['groq', ...services.filter(s => s !== 'groq')] : [...services]);
export function readServices(env: Env, job: Job): { state: 'OFF' | 'SETUP' | 'ON'; services: Service[] } {
  const own = SETTINGS[job]; if (env[own.on] !== 'on') return { state: 'OFF', services: [] };
  const asked = (env[own.services]?.trim() ? env[own.services]!.split(',').map(s => s.trim()) : [...own.usual]) as Service[];
  if (asked.length === 1 && asked[0] === 'stand-in') return { state: 'ON', services: ['stand-in'] };
  const services = [...new Set(asked)].filter(s => (own.usual as readonly Service[]).includes(s) && mayAsk(env, s)); return { state: services.length ? 'ON' : 'SETUP', services };
}

function base64(b: Uint8Array): string { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
const cloudflare = (env: Env, path: string) => `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/${path}`;
type Fetch = typeof fetch;
/** Only the Voice lab asks for these (docs/product/voice-lab/CONTRACT.md section 5). Without them a request is as it always was. */
export type More = { model?: string; /** The end of each piece and the time of each word. */ wordTimes?: boolean };
/** Seconds in the sound that was sent. */
export type HeardWord = { text: string; start: number; end: number };
export type Heard = Piece & { end?: number | null; words?: HeardWord[] };
/** An answer that is no answer is told as "full" or "fault", and the rest of it is thrown away unread. */
async function body(r: Response): Promise<Record<string, unknown>> {
  if (!r.ok) { await r.body?.cancel().catch(() => undefined); throw new ServiceFault(r.status === 429 || r.status === 503 ? 'full' : 'fault'); }
  const b = await r.json(); if (!b || typeof b !== 'object' || b.success === false) throw new ServiceFault('fault'); return b;
}
/** One after the other. While another one waits, the first gets six tenths of the time that is left. */
async function inOrder<T>(env: Env, services: readonly Service[], signal: AbortSignal, ms: number, ask: (s: Service, signal: AbortSignal) => Promise<T>): Promise<T> {
  const end = Date.now() + ms; let full = services.length > 0;
  for (let i = 0; i < services.length; i++) {
    const left = end - Date.now(); if (signal.aborted || left < 500) { full = false; break; } if (!mayAsk(env, services[i])) { full = false; continue; }
    const stop = new AbortController(), over = () => stop.abort(), timer = setTimeout(over, i + 1 < services.length ? left * 0.6 : left); signal.addEventListener('abort', over, { once: true });
    try { return await ask(services[i], stop.signal); } catch (e) { full &&= e instanceof ServiceFault && e.kind === 'full'; } finally { clearTimeout(timer); signal.removeEventListener('abort', over); }
  }
  throw new ServiceFault(full ? 'full' : 'fault');
}

/** Words to a filled form. What comes back is only read as JSON here; sort.ts and moment.ts check it. */
export function think(env: Env, services: readonly Service[], q: Question, pictures: readonly Uint8Array[], signal: AbortSignal, ms: number, ask: Fetch = fetch, more: More = {}): Promise<unknown> {
  return inOrder(env, services, signal, ms, async (service, stop) => {
    if (service === 'stand-in') return q.sample; if (service === 'groq' && pictures.length) throw new ServiceFault('fault');
    const cf = service === 'cloudflare', user = pictures.length ? [{ type: 'text', text: q.user }, ...pictures.map(p => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64(p)}` } }))] : q.user;
    const b = await body(await ask(cf ? cloudflare(env, 'v1/chat/completions') : 'https://api.groq.com/openai/v1/chat/completions', { method: 'POST', signal: stop, headers: { Authorization: `Bearer ${cf ? env.CLOUDFLARE_API_TOKEN : env.GROQ_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
      model: more.model ?? MODELS[service].think, temperature: 0, max_completion_tokens: q.tokens, ...(cf ? { chat_template_kwargs: { enable_thinking: false } } : { reasoning_effort: 'low', include_reasoning: false }),
      response_format: { type: 'json_schema', json_schema: { name: q.name, strict: true, schema: q.schema } }, messages: [{ role: 'system', content: q.system }, { role: 'user', content: user }] }) }));
    const inside = (b.result && typeof b.result === 'object' ? b.result : b) as { choices?: { finish_reason?: string; message?: { content?: unknown } }[]; response?: unknown }, choice = inside.choices?.[0]; if (choice && choice.finish_reason !== 'stop') throw new ServiceFault('fault');
    const said = choice ? choice.message?.content : inside.response; if (said && typeof said === 'object') return said; if (typeof said !== 'string') throw new ServiceFault('fault');
    return JSON.parse(said.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  });
}
const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const NAMES: Record<Kind, string> = { webm: 'webm', mp4: 'm4a', ogg: 'ogg', mp3: 'mp3', wav: 'wav', flac: 'flac' };
const wordTimes = (v: unknown): HeardWord[] => (Array.isArray(v) ? v : []).flatMap(w => { const text = w?.word, start = number(w?.start), end = number(w?.end); return typeof text === 'string' && start !== null && end !== null ? [{ text, start, end }] : []; });
/** Sound to pieces of words. No name and no word of the class is given as a hint. The sound itself holds the names that were spoken: that cannot be helped, and is why only a service that keeps nothing is asked. */
export function hear(env: Env, services: readonly Service[], sound: Uint8Array, kind: Kind, language: string | undefined, signal: AbortSignal, ms: number, ask: Fetch = fetch, other = false, more: More = {}): Promise<{ service: Service; pieces: Heard[] }> {
  return inOrder(env, services, signal, ms, async (service, stop) => ({ service, pieces: await (async (): Promise<Heard[]> => {
    if (service === 'stand-in') return [{ start: 0, text: 'Sample words from the stand-in, nobody listened to the recording.', noSpeech: 0, sure: 0, repeats: 1 }];
    let b: Record<string, unknown>;
    if (service === 'cloudflare') b = await body(await ask(cloudflare(env, `run/${more.model ?? MODELS.cloudflare.hear}`), { method: 'POST', signal: stop, headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ audio: base64(sound), task: 'transcribe', vad_filter: true, condition_on_previous_text: false, ...(language ? { language } : {}) }) })).then(x => (x.result ?? {}) as Record<string, unknown>);
    else {
      const form = new FormData(); form.append('file', new Blob([sound as BlobPart], { type: MIME[kind] }), `sound.${NAMES[kind]}`); form.append('model', more.model ?? (other ? MODELS.groq.hearToo : MODELS.groq.hear)); form.append('response_format', 'verbose_json'); form.append('temperature', '0'); if (language) form.append('language', language);
      if (more.wordTimes) for (const each of ['word', 'segment']) form.append('timestamp_granularities[]', each);
      b = await body(await ask('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', signal: stop, headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` }, body: form }));
    }
    if (Array.isArray(b.segments) && b.segments.length) return (b.segments as Record<string, unknown>[]).flatMap(s => (s && typeof s.text === 'string' ? [{ start: number(s.start) ?? 0, text: s.text, noSpeech: number(s.no_speech_prob), sure: number(s.avg_logprob), repeats: number(s.compression_ratio), ...(more.wordTimes && { end: number(s.end), words: wordTimes(s.words) }) }] : [])).map((p, i, all) => (more.wordTimes && service === 'groq' ? { ...p, words: wordTimes(b.words).filter(w => (i === 0 || w.start >= p.start) && (i === all.length - 1 || w.start < all[i + 1].start)) } : p));
    if (typeof b.text !== 'string') throw new ServiceFault('fault'); return b.text.trim() ? [{ start: 0, text: b.text, noSpeech: null, sure: null, repeats: null, ...(more.wordTimes && { end: null, words: wordTimes(b.words) }) }] : [];
  })() }));
}
const URDU = /[\u0600-\u06FF]/;
/** Without a language, because "hi" for every recording spoils the English words. Whisper sometimes writes Hindi in Urdu letters: then the same service is asked once more, in Hindi. `again` counts that second use; when it says no, or the second answer fails, the first stays. */
export async function hearHindi(env: Env, services: readonly Service[], sound: Uint8Array, kind: Kind, signal: AbortSignal, ms: number, again: () => Promise<boolean>, ask: Fetch = fetch, more: More = {}): Promise<Heard[]> {
  const end = Date.now() + ms, { service, pieces } = await hear(env, services, sound, kind, undefined, signal, ms, ask, false, more); if (!pieces.some(p => URDU.test(p.text)) || !await again().catch(() => false)) return pieces;
  try { const second = await hear(env, [service], sound, kind, 'hi', signal, end - Date.now(), ask, false, more); return second.pieces.length ? second.pieces : pieces; } catch { return pieces; }
}
