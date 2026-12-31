// The gate with the lab's real server function behind it, invented people and an invented tone. Nothing leaves this computer.
import { lab, wav, ENV, FEEDBACK, json, type Answer } from '../../voice-lab/server-support';
import { createGate } from '../../../listener/gate/gate';
import { createStore } from '../../../listener/gate/store';
import type { ClassSummaryRequest, Gate, Piece, Recorder, RecorderStatus } from '../../../listener/core/types';

export const NAMES = ['Mira', 'Kabir', 'Anaya'];
export type Call = { url: string; body: unknown; headers: Record<string, string>; signal?: AbortSignal | null };
const heard = { text: ' Mira was brave.', segments: [{ start: 0, end: 2, text: ' Mira was brave.', no_speech_prob: 0, avg_logprob: 0, compression_ratio: 1 }], words: [['Mira', 0.1, 0.4], ['was', 0.5, 0.7], ['brave', 0.7, 1.1]].map(([word, start, end]) => ({ word, start, end })) };
export const saysGroq: Answer = () => json(heard);

/** A recorder of whose sound every reading is counted. */
export function fakeRecorder(make: (from: number, to: number) => Uint8Array = (f, t) => wav(t - f)) {
  const files = new Map<string, string>(), made = new Map<string, Uint8Array>(), read = { cut: 0, bytes: 0 }, dropped: string[] = [], onStatus = new Set<(s: RecorderStatus) => void>(), played: { from: number; to?: number }[] = [], ears = new Set<(at: number, playing: boolean) => void>();
  const pieces: Piece[] = Array.from({ length: 720 }, (_, i) => ({ file: `${i}.aac`, from: i * 5, to: i * 5 + 5, silenced: false }));
  const state: RecorderStatus = { state: 'idle', classId: null, seconds: 0, missing: 0, level: 0, reason: null };
  const recorder = {
    cut: async (_c: string, from: number, to: number) => { read.cut++; const name = `cut-${from}-${to}.wav`; made.set(name, make(from, to)); return name; },
    bytes: async (_c: string, name: string) => { read.bytes++; return made.get(name)!; }, drop: async (c: string, name: string) => { dropped.push(`${c}/${name}`); made.delete(name); },
    read: async (c: string, name: string) => files.get(`${c}/${name}`) ?? null, write: async (c: string, name: string, text: string) => { files.set(`${c}/${name}`, text); },
    status: async () => state, onStatus: (f: (s: RecorderStatus) => void) => { onStatus.add(f); return () => { onStatus.delete(f); }; }, remove: async (c: string) => { for (const k of [...files.keys()]) if (k.startsWith(`${c}/`)) files.delete(k); }, pieces: async () => pieces, classes: async () => ['k1'], play: async (_c: string, from: number, to?: number) => { played.push({ from, to }); }, pause: async () => { for (const f of ears) f(0, false); },
    onPlay: (f: (at: number, playing: boolean) => void) => { ears.add(f); return () => { ears.delete(f); }; },
  } as unknown as Recorder;
  return { recorder, read, files, played, state, dropped, /** WAV files that still lie in the class folder. */ made, says: (s: Partial<RecorderStatus>) => { Object.assign(state, s); for (const f of onStatus) f({ ...state }); }, at: (s: number, playing = true) => { for (const f of ears) f(s, playing); } };
}

export type World = { gate: Gate; calls: Call[]; kept: Map<string, string>; /** The safe store cannot remove anything just now. */ store: { stuck: boolean; /** Nor write. */ full: boolean }; server: ReturnType<typeof lab>; answer: { with: ((c: Call) => Response | null | Promise<Response | null>) | null }; again(): Gate };
export function world(o: Parameters<typeof lab>[0] & { admin?: boolean; now?: () => number; /** With the gate's own store in pieces between, as in the app. */ pieces?: boolean } = {}): World {
  const server = lab({ answer: saysGroq, ...o }), calls: Call[] = [], kept = new Map<string, string>(), answer: World['answer'] = { with: null }, store = { stuck: false, full: false };
  const net = async (input: unknown, init?: RequestInit): Promise<Response> => {
    const call = { url: String(input), body: init?.body, headers: init?.headers as Record<string, string>, signal: init?.signal }; calls.push(call);
    const own = await answer.with?.(call); if (own) return own;
    if (init?.signal?.aborted) throw new Error('aborted');
    if (call.url.includes('/auth/v1/token')) { const b = JSON.parse(String(call.body)); return b.password === 'right' || b.refresh_token ? json({ access_token: o.admin === false ? 'coach' : 'founder', refresh_token: 'r', expires_in: 3600 }) : json({ code: 'invalid_credentials' }, 400); }
    if (call.url.includes('/auth/v1/logout')) return new Response(null, { status: 204 });
    if (call.url.endsWith('/rpc/library_admin_check')) return json(o.admin !== false);
    return server.handler(new Request(call.url, { method: 'POST', headers: call.headers, body: init!.body }));
  };
  const safe = { getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => { if (store.full) throw new Error('safe store'); kept.set(k, v); }, removeItem: async (k: string) => { if (store.stuck) throw new Error('safe store'); kept.delete(k); } };
  const make = () => createGate({ url: 'https://x.test', key: 'sb_publishable_test', fetch: net as typeof fetch, now: o.now, store: o.pieces ? createStore(safe) : safe });
  return { gate: make(), calls, kept, store, server, answer, again: make };
}
export const signedIn = async (o: Parameters<typeof world>[0] = {}) => { const w = world(o); await w.gate.signIn('founder@example.test', 'right'); w.calls.length = 0; return w; };
export const REQUEST: ClassSummaryRequest = { engine: 'groq-feedback', language: 'hinglish', subject: 'Gymnastics', plan: 'Rolls and balance', skills: ['forward roll'], children: ['Child A', 'Child B'], passages: [{ n: 1, text: 'Child A did a forward roll' }], instruction: null };
export const bytesOf = (body: unknown): Uint8Array => (typeof body === 'string' ? new TextEncoder().encode(body) : body as Uint8Array);
export { ENV, FEEDBACK, json, lab, wav };
