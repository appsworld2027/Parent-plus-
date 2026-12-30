// The Voice lab's server function with invented people, invented sound and written answers. Nobody is asked, nothing leaves (tests/voice-lab/server-*.test.ts).
import { vi } from 'vitest';
import { createVoiceLab, type Deps, type FeedbackSeam } from '../../supabase/functions/voice-lab/handler';
import type { CloudEar } from '../../supabase/functions/voice-lab/hear/list';
import type { Env } from '../../supabase/functions/_shared/review/services';
import { LAB, type Do, type Feedback, type LabService, type Left } from '../../supabase/functions/_shared/voice-lab/contract';

export const ENV: Env = { CLOUDFLARE_ACCOUNT_ID: 'acc0000000000000000000000000000f', CLOUDFLARE_API_TOKEN: 'cf-token-secret', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'groq-key-secret', GROQ_ZDR_CONFIRMED: 'yes', SARVAM_API_KEY: 'sarvam-key-secret', SARVAM_ZDR_CONFIRMED: 'yes' };
export const FOUNDER = '00000000-0000-4000-8000-000000000001', COACH = '00000000-0000-4000-8000-000000000002', PARENT = '00000000-0000-4000-8000-000000000003';
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A tone of invented sound; `quiet` parts are [from, to] in seconds. */
export function wav(seconds: number, o: { quiet?: [number, number][]; rate?: number; channels?: number; width?: number } = {}): Uint8Array {
  const { quiet = [], rate = LAB.rate, channels = 1, width = 16 } = o, frame = (channels * width) / 8, n = Math.round(seconds * rate), b = new Uint8Array(44 + n * frame), v = new DataView(b.buffer), put = (at: number, t: string) => b.set(new TextEncoder().encode(t), at);
  put(0, 'RIFF'); v.setUint32(4, b.length - 8, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true); v.setUint32(24, rate, true); v.setUint32(28, rate * frame, true); v.setUint16(32, frame, true); v.setUint16(34, width, true); put(36, 'data'); v.setUint32(40, n * frame, true);
  if (width === 16) for (let i = 0; i < n; i++) if (!quiet.some(([f, t]) => i / rate >= f && i / rate < t)) for (let c = 0; c < channels; c++) v.setInt16(44 + i * frame + c * 2, Math.round(8000 * Math.sin(i / 5)), true);
  return b;
}
export type Caught = { url: string; method: string; body: unknown; headers: Record<string, string> };
export type World = ReturnType<typeof lab>;
export type Answer = (url: string, init: RequestInit) => Response | Promise<Response>;
const OPTION = { kind: 'feedback', name: 'Stand-in', place: 'cloud', sound: 'stays', cost: 'Free', limit: '20 a day', maker: 'https://example.test', licence: 'none', scoreTrusted: false, live: false } as const;
export const FEEDBACK: Omit<Feedback, 'sent'> = { engine: 'groq', coach: [], parent: [], children: [], next: [], unsure: [], dropped: [], withheld: [], labels: [], ms: 1 };
/** Lane C2 writes the real one; this one asks once and passes on what it got. */
export const seam: FeedbackSeam = {
  original: 'You write class notes. The class may be loud.',
  options: () => [{ option: { ...OPTION, id: 'groq', service: 'groq' }, status: { state: 'ready', why: '' } }, { option: { ...OPTION, id: 'cloudflare', service: 'cloudflare' }, status: { state: 'needs-key', why: 'No key' } }],
  mayUsePrompt: (t, names) => names.filter(n => t.includes(n)),
  async run(r, d) {
    const a = await d.ask('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', signal: d.signal, headers: { Authorization: `Bearer ${d.env.GROQ_API_KEY}` }, body: JSON.stringify({ system: r.instruction }) });
    return a.ok ? { ok: true, ...FEEDBACK, sent: d.sent } : { ok: false, code: 'PROVIDER' };
  },
};
/** `who`: which sign-in belongs to whom. The count is kept as the database keeps it. */
export function lab(o: { env?: Env; answer?: Answer; feedback?: Partial<FeedbackSeam>; ears?: readonly CloudEar[]; used?: Partial<Left>; deps?: Partial<Deps>; db?: Deps['db'] } = {}) {
  const caught: Caught[] = [], db: { name: string; args: Record<string, unknown> }[] = [], used: Left = { cloudflare: 0, groq: 0, sarvam: 0, ...o.used }, left = (): Left => ({ cloudflare: LAB.usesPerDay - used.cloudflare, groq: LAB.usesPerDay - used.groq, sarvam: LAB.usesPerDay - used.sarvam });
  const people: Record<string, string> = { founder: FOUNDER, coach: COACH, parent: PARENT }, at = '2026-12-30T10:00:00+00:00';
  const own: Deps['db'] = async (name, args) => {
    const say = (body: unknown) => ({ ok: true, code: '', hint: '', body }), no = (code: string, hint: string) => ({ ok: false, code, hint, body: null });
    if (name === 'voice_lab_use') { const s = args.p_service as LabService; if (used[s] >= LAB.usesPerDay) return no('P0409', 'limit'); used[s]++; return say(left()); }
    if (name === 'voice_lab_state') return say({ left: left(), day: '2026-12-30' });
    if (name === 'voice_lab_prompt_list') return say([]);
    if (name === 'voice_lab_prompt_save') return say({ id: FOUNDER, name: args.p_name, instruction: args.p_instruction, at });
    if (name === 'voice_lab_prompt_delete') return say(args.p_id);
    if (name === 'voice_lab_choice_read') return say(null);
    return say({ recorder: args.p_recorder, transcriber: args.p_transcriber, second: args.p_second, feedback: args.p_feedback, prompt: args.p_prompt, at });
  };
  const send = vi.fn(async (url: string | URL | Request, init?: RequestInit) => { caught.push({ url: String(url), method: init!.method!, body: init!.body, headers: init!.headers as Record<string, string> }); return (o.answer ?? (() => json({})))(String(url), init!); });
  const deps: Deps = { env: o.env ?? ENV, fetch: send as typeof fetch, ears: o.ears, feedback: { ...seam, ...o.feedback },
    verifyUser: async token => (people[token] ? { id: people[token] } : null), admin: async token => token === 'founder',
    db: async (name, args, signal) => { db.push({ name, args }); return (o.db ?? own)(name, args, signal); }, ...o.deps };
  const handler = createVoiceLab(deps);
  async function ask(door: Do | string, body: unknown = {}, who: string | null = 'founder', method = 'POST') {
    const form = body instanceof FormData, r = await handler(new Request(`https://x.test/voice-lab/${door}`, { method, headers: { ...(who && { Authorization: `Bearer ${who}` }), ...(!form && { 'Content-Type': 'application/json' }) }, ...(method === 'POST' && { body: form ? body : typeof body === 'string' ? body : JSON.stringify(body) }) }));
    const text = await r.text(); return { status: r.status, headers: r.headers, text, body: JSON.parse(text) };
  }
  return { ask, caught, db, used, handler };
}
export function sound(bytes: Uint8Array = wav(2), engine = 'groq-whisper', language = 'auto', more: Record<string, string> = {}): FormData {
  const f = new FormData(); f.append('engine', engine); f.append('language', language); f.append('sound', new Blob([bytes as BlobPart], { type: 'audio/wav' }), 'sound.wav'); for (const [k, v] of Object.entries(more)) f.append(k, v); return f;
}
export const feedbackAsk = (more: object = {}, inputs: object = {}) => ({ engine: 'groq', words: 'Mira was brave today.', instruction: null, inputs: { subject: 'Gymnastics', className: 'Little Stars', ages: '5 to 7', names: ['Mira'], skills: ['cartwheel'], language: 'auto', ...inputs }, ...more });
/** One good request for every door. */
export const GOOD: Record<Do, () => unknown> = {
  options: () => ({}), transcribe: () => sound(), feedback: () => feedbackAsk(), prompts: () => ({}), 'prompt-save': () => ({ name: 'Shorter', instruction: 'Write short lines.', names: ['Mira'] }), 'prompt-delete': () => ({ id: FOUNDER }),
  choice: () => ({}), 'choice-save': () => ({ recorder: 'raw', transcriber: 'shruti', second: 'groq-whisper', feedback: 'groq', prompt: null }),
};
