// A small page of its own for the words tab: the real tab and the real worker, invented engines and an invented store. Built by hear.spec.ts, never shipped.
import type { Lab, KeptRecording, KeptTranscript } from '../../admin/voice-lab/tab.ts';
import { cloudTranscribers } from '../../admin/voice-lab/hear/cloud.ts';
import { shruti } from '../../admin/voice-lab/hear/shruti.ts';
import { isKept } from '../../admin/voice-lab/hear/model.ts';
import { wordsTab, type Keep } from '../../admin/voice-lab/hear/tab.ts';
import type { Option, Pcm, Recorder, Result, Transcriber, Transcript, Word } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { spoken } from '../../tests/voice-lab/hear-sounds.ts';

const set = JSON.parse(decodeURIComponent(location.hash.slice(1) || '%7B%7D')) as { kept?: boolean; model?: { url: string; bytes: number; sha256: string }; cloud?: string[]; recordings?: number; script?: string };
const g = globalThis as unknown as { asked: { what: string; engine: string; bytes: number }[]; rows: KeptTranscript[]; stops: number; starts: number };
g.asked = []; g.rows = []; g.stops = g.starts = 0;
const option = (id: string, more: Partial<Option> = {}): Option => ({ id, kind: 'transcriber', name: id.toUpperCase(), place: 'cloud', service: 'groq', sound: 'leaves', cost: 'Free', limit: '20 a day here', maker: 'https://maker.test', licence: 'MIT', scoreTrusted: false, live: false, ...more });
const said = (engine: string, text: string, live: Partial<Transcript> = {}): Result<Transcript> => { const words: Word[] = text.split(' ').map((t, i) => ({ text: t, from: i * 0.3 + 0.5, to: i * 0.3 + 0.8, timed: 'engine', score: null })); return { ok: true, engine, text, words, pieces: [], ms: 700, firstMs: null, lagMs: null, ...live }; };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const talker: Transcriber = { option: option('talker', { place: 'phone', service: null, sound: 'stays', live: true }), status: async () => ({ state: 'ready', why: '' }),
  run: async () => said('talker', 'Good walk Mira is brave today'),
  live: async (_i, words) => { g.starts++; const list: string[] = []; let end: Promise<Result<Transcript>> | null = null; return { ok: true, hearing: { feed: () => { list.push(['Good', 'work', 'Mira', 'was', 'brave'][list.length] ?? ''); const t = said('talker', list.filter(Boolean).join(' ')); if (t.ok) words(t); }, finish: () => (end ??= Promise.resolve(said('talker', 'Good work Mira was brave', { firstMs: 1200, lagMs: 800 }))), cancel() {} } }; } };
const mayLeave: Transcriber = { ...talker, option: option('phone-service', { place: 'browser', service: null, sound: 'may-leave', live: true }), run: async () => ({ ok: false, code: 'NOT_HERE' }) };
const sound = spoken([[0.5, 0], [2, 0.3], [0.5, 0], [2, 0.3], [0.5, 0]]), recordings: KeptRecording[] = Array.from({ length: set.recordings ?? 1 }, (_, i) => ({ id: `r${i}`, at: `2026-12-30T10:0${i}:00Z`, recorder: 'standard', whole: true, quality: null }));
const told: (() => void)[] = [], tell = () => told.forEach(t => t());
const lab = {
  inputs: () => ({ subject: '', className: '', ages: '', names: ['Mira'], skills: [], language: 'auto' }), left: () => ({ cloudflare: 20, groq: 19, sarvam: 20 }), online: () => navigator.onLine, say() {}, choose() {}, transcript: () => null, changed: (t: () => void) => { told.push(t); },
  store: { all: async (t: string) => (t === 'recordings' ? recordings : [...g.rows].reverse()), put: async (_t: string, row: KeptTranscript) => { const i = g.rows.findIndex(r => r.id === row.id); if (i < 0) g.rows.push(row); else g.rows[i] = row; tell(); }, get: async () => null, sound: async () => sound, remove: async () => {}, clear: async () => {} },
  ask: async (what: string, body: FormData, signal?: AbortSignal) => {
    if (what === 'options') return { ok: true, options: (set.cloud ?? []).map(id => ({ option: option(id), status: id === 'nokey' ? { state: 'needs-key', why: 'No key is set for this service yet.' } : { state: 'ready', why: '' } })), left: lab.left(), day: '', original: '' };
    const engine = String(body.get('engine')); g.asked.push({ what, engine, bytes: (body.get('sound') as Blob).size });
    if (engine === 'full') return { ok: false, code: 'FULL' }; if (engine === 'breaks') throw new Error('unexpected'); if (engine === 'slow') return new Promise(r => signal?.addEventListener('abort', () => { g.stops++; r({ ok: false, code: 'STOPPED' }); }));
    await wait(100); return engine === 'tags' ? said(engine, '<img src=x onerror=alert(1)> Mira') : said(engine, 'Good work Mira was brave today');
  },
} as unknown as Lab;
const recorder = { option: { ...option('standard'), kind: 'recorder', name: 'Standard' }, status: async () => ({ state: 'ready', why: '' }) } as unknown as Recorder;
const keep: Keep = async (_l, _r, on) => { let n = 0; const t = setInterval(() => { on.heard?.({ at: n++ * 0.25, samples: new Int16Array(4000) } satisfies Pcm); on.level?.(0.5); }, 60); return { ok: true, recording: 'r0', stop: async () => { clearInterval(t); return recordings[0]; }, cancel: () => clearInterval(t) }; };
const model = set.model, mine = model ? shruti({ model, kept: () => isKept(model, caches) }) : shruti({ kept: async () => !!set.kept });
wordsTab({ keep, recorders: [recorder], engines: async l => { const c = await cloudTranscribers(l); return { list: [mine, talker, mayLeave, ...(c.ok ? c.list : [])], cloud: c.ok ? null : c }; } }).mount(document.querySelector('main')!, lab);
