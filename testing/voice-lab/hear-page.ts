// A small page of its own for the words tab: the real tab and the real worker, invented engines and an invented store. Built by hear.spec.ts, never shipped.
import type { Lab, KeptRecording, KeptTranscript } from '../../admin/voice-lab/tab.ts';
import { cloudTranscribers } from '../../admin/voice-lab/hear/cloud.ts';
import { indic } from '../../admin/voice-lab/hear/indic.ts';
import { shruti } from '../../admin/voice-lab/hear/shruti.ts';
import { wordsTab } from '../../admin/voice-lab/hear/tab.ts';
import type { Choice, LabError, Option, Pcm, Result, Transcriber, Transcript, Word } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { spoken } from '../../tests/voice-lab/hear-sounds.ts';

const set = JSON.parse(decodeURIComponent(location.hash.slice(1) || '%7B%7D')) as { files?: { url: string; bytes: number; sha256: string }[]; indic?: { url: string; bytes: number; sha256: string }[]; second?: string; noMicrophone?: boolean; full?: boolean; cloud?: string[]; recordings?: number; script?: string; /** The page opens as main.ts does it; the tab only when the button is pressed. */ later?: boolean };
const g = globalThis as unknown as { asked: { what: string; engine: string; bytes: number }[]; rows: KeptTranscript[]; stops: number; starts: number; used: unknown[]; chosen: Partial<Choice>; opened: (string | null)[]; shut: number; givenBack: number; /** The phone has no room. */ full: boolean; end(why: string): void };
g.full = !!set.full; g.asked = []; g.rows = []; g.used = []; g.chosen = set.second ? { second: set.second } : {}; g.opened = []; g.shut = g.givenBack = 0; g.stops = g.starts = 0;
const option = (id: string, more: Partial<Option> = {}): Option => ({ id, kind: 'transcriber', name: id.toUpperCase(), place: 'cloud', service: 'groq', sound: 'leaves', cost: 'Free', limit: '20 a day here', maker: 'https://maker.test', licence: 'MIT', scoreTrusted: false, live: false, ...more });
const said = (engine: string, text: string, live: Partial<Transcript> = {}): Result<Transcript> => { const words: Word[] = text.split(' ').map((t, i) => ({ text: t, from: i * 0.3 + 0.5, to: i * 0.3 + 0.8, timed: 'engine', score: null })); return { ok: true, engine, text, words, pieces: [], ms: 700, firstMs: null, lagMs: null, ...live }; };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const talker: Transcriber = { option: option('talker', { place: 'phone', service: null, sound: 'stays', live: true }), status: async () => ({ state: 'ready', why: '' }),
  run: async () => said('talker', 'Good walk Mira is brave today'),
  live: async (_i, words) => { g.starts++; const list: string[] = []; let end: Promise<Result<Transcript>> | null = null; return { ok: true, hearing: { feed: () => { list.push(['Good', 'work', 'Mira', 'was', 'brave'][list.length] ?? ''); const t = said('talker', list.filter(Boolean).join(' ')); /* The last word may still change. */ if (t.ok) words({ ...t, settled: t.words.length - 1 }); }, finish: () => (end ??= Promise.resolve(said('talker', 'Good work Mira was brave', { firstMs: 1200, lagMs: 800 }))), cancel() { g.givenBack++; } } }; } };
const mayLeave: Transcriber = { ...talker, option: option('phone-service', { place: 'browser', service: null, sound: 'may-leave', live: true, ownMicrophone: true }), run: async () => ({ ok: false, code: 'NOT_HERE' }),
  live: async (_i, words) => { g.starts++; const t = said('phone-service', 'Good work'); if (t.ok) words({ ...t, settled: 1 }); return { ok: true, hearing: { feed() {}, finish: async () => said('phone-service', 'Good work'), cancel() { g.givenBack++; } } }; } };
const sound = spoken([[0.5, 0], [2, 0.3], [0.5, 0], [2, 0.3], [0.5, 0]]), recordings: KeptRecording[] = Array.from({ length: set.recordings ?? 1 }, (_, i) => ({ id: `r${i}`, at: `2026-12-30T10:0${i}:00Z`, recorder: 'standard', whole: true, quality: null }));
let recordingInUse = recordings[0]?.id ?? null, picked: string | null = null; const told: (() => void)[] = [], tell = () => told.forEach(t => t());
const lab = {
  inputs: () => ({ subject: '', className: '', ages: '', names: ['Mira'], skills: [], language: 'auto' }), left: () => ({ cloudflare: 20, groq: 19, sarvam: 20 }), online: () => navigator.onLine, say() {}, choice: () => g.chosen, choose: (c: Partial<Choice>) => { g.chosen = { ...g.chosen, ...c }; tell(); },
  recording: () => recordings.find(r => r.id === recordingInUse) ?? null, transcript: () => { const mine = g.rows.filter(r => r.recording === recordingInUse && r.result.ok && !r.live); return mine.find(r => r.id === picked) ?? mine[0] ?? null; },
  use: (w: { recording?: string; transcript?: string }) => { g.used.push(w); if (w.recording) recordingInUse = w.recording; else { picked = w.transcript!; recordingInUse = g.rows.find(r => r.id === picked)!.recording; } tell(); },
  // Stands for record/lab.ts: opens the "microphone" once, keeps the recording, makes it the one in use.
  record: async (recorder: string | null, on: { piece?(p: Pcm): void; level?(l: number): void; ended(why: string): void }) => {
    g.opened.push(recorder); if (set.noMicrophone) return { ok: false, code: 'MIC_REFUSED' }; let n = 0, over = false; const t = setInterval(() => { on.piece?.({ at: n++ * 0.25, samples: new Int16Array(4000) }); on.level?.(0.5); }, 60), stop = async () => { if (!over) { over = true; clearInterval(t); g.shut++; recordingInUse = 'r0'; tell(); } return { seconds: 1, missing: 0 }; };
    g.end = why => { void stop(); on.ended(why as LabError); }; return { ok: true, id: 'r0', recording: { stop, cancel() { throw new Error('never cancelled'); } } };
  }, changed: (t: () => void) => { told.push(t); },
  store: { all: async (t: string) => (t === 'recordings' ? recordings : [...g.rows].reverse()), put: async (_t: string, row: KeptTranscript) => { if (g.full) throw new Error('no room'); const i = g.rows.findIndex(r => r.id === row.id); if (i < 0) g.rows.push(row); else g.rows[i] = row; tell(); }, get: async (_t: string, id: string) => g.rows.find(r => r.id === id) ?? null, change: async (_t: string, id: string, to: (r: KeptTranscript) => KeptTranscript) => { const i = g.rows.findIndex(r => r.id === id); if (i < 0) return null; if (g.full) throw new Error('no room'); const row = g.rows[i] = to(g.rows[i]); tell(); return row; }, sound: async () => sound, remove: async () => {}, clear: async () => {} },
  ask: async (what: string, body: FormData, signal?: AbortSignal) => {
    if (what === 'options') return { ok: true, options: (set.cloud ?? []).map(id => ({ option: option(id), status: id === 'nokey' ? { state: 'needs-key', why: 'No key is set for this service yet.' } : { state: 'ready', why: '' } })), left: lab.left(), day: '', original: '' };
    const engine = String(body.get('engine')); g.asked.push({ what, engine, bytes: (body.get('sound') as Blob).size });
    if (engine === 'full') return { ok: false, code: 'FULL' }; if (engine === 'breaks') throw new Error('unexpected'); if (engine === 'slow') return new Promise(r => signal?.addEventListener('abort', () => { g.stops++; r({ ok: false, code: 'STOPPED' }); }));
    await wait(100); return engine === 'tags' ? said(engine, '<img src=x onerror=alert(1)> Mira') : said(engine, 'Good work Mira was brave today');
  },
} as unknown as Lab;
const mine = shruti(set.files ? { files: set.files } : {}), hindi = indic(set.indic ? { files: set.indic } : {});
for (const e of ['online', 'offline']) window.addEventListener(e, tell); // as main.ts
const open = () => wordsTab(async l => { const c = await cloudTranscribers(l); return { list: [mine, talker, mayLeave, ...(set.indic ? [hindi] : []), ...(c.ok ? c.list : [])], cloud: c.ok ? null : c }; }).mount(document.querySelector('main')!, lab);
if (set.later) { void Promise.all([mine.standBy(), hindi.standBy()]); const b = document.createElement('button'); b.textContent = 'Open the tab'; b.onclick = () => { b.remove(); open(); }; document.body.prepend(b); } else open();
