// Lab.record as tabs a and b get it: which recorder, one at a time, what `ended` says and when it is silent (CONTRACT.md section 2, tab.ts). Recorder and store are made by hand.
import { beforeEach, expect, it } from 'vitest';
import { LAB, LAB_ERRORS, type Pcm, type Recorder } from '../../supabase/functions/_shared/voice-lab/contract';
import { LabFault, type DeviceStore } from '../../admin/voice-lab/store';
import { recordFor } from '../../admin/voice-lab/record/lab';
import type { TakeInput } from '../../admin/voice-lab/record/take';
import type { KeptRecording, Lab } from '../../admin/voice-lab/tab';
import { toWav } from '../../admin/voice-lab/wav';

const OFF = { voiceIsolation: false, noiseSuppression: false, autoGainControl: false, echoCancellation: false }, ON = { ...OFF, noiseSuppression: null };
let rows: Map<string, KeptRecording>, sound: Map<string, Int16Array[]>, input: TakeInput, open: string[], used: unknown[], said: string[], ended: string[], now: number, full: boolean, page: EventTarget, wait: Promise<void> | null, chosen: string | undefined;
const store = {
  put: async (_: string, r: KeptRecording) => { rows.set(r.id, structuredClone(r)); }, get: async (_: string, id: string) => rows.get(id) ?? null, remove: async (_: string, id: string) => { rows.delete(id); sound.delete(id); },
  addPiece: async (id: string, n: number, s: Int16Array) => { if (full) throw new LabFault('NO_ROOM'); const list = sound.get(id) ?? []; list[n] = s; sound.set(id, list); }, sound: async (id: string) => toWav(Int16Array.from((sound.get(id) ?? []).flatMap(p => [...p]))),
} as unknown as DeviceStore;
const say = (seconds: number) => { input.piece({ at: now, samples: new Int16Array(seconds * LAB.rate).fill(500) }); now += seconds; };
const made = (id: string, tail = 0): Recorder => ({ option: { id } as Recorder['option'], status: async () => ({ state: 'ready', why: '' }), run: async i => { await wait; input = i; now = 0; open.push(id); const close = () => { open = open.filter(o => o !== id); }; return { ok: true, recording: { asked: OFF, on: ON, pause() {}, resume() {}, seconds: () => now, async stop() { if (tail) say(tail); close(); return { seconds: now, missing: 0.5 }; }, cancel: close } }; } });
let record: Lab['record'];
const lab = { store, use: (w: unknown) => { used.push(w); }, say: (t: string) => { said.push(t); }, choice: () => ({ recorder: chosen }) } as unknown as Lab;
const start = async (recorder: string | null = 'standard', more: Partial<Parameters<Lab['record']>[1]> = {}) => { const a = await record(recorder, { ended: w => { ended.push(w); }, ...more }); if (!a.ok) throw new Error(a.code); return a; };
const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(r => setTimeout(r, 0)); };
beforeEach(() => { rows = new Map(); sound = new Map(); open = []; used = []; said = []; ended = []; full = false; wait = null; chosen = undefined; page = new EventTarget(); record = recordFor(lab, store, { recorders: [made('standard', 0.5), made('focus'), made('raw')], page }); });

it('the recorder I name; without a name the chosen one; without a choice the standard one', async () => {
  for (const [name, choice, is] of [['raw', undefined, 'raw'], [null, 'focus', 'focus'], [null, undefined, 'standard']] as const) { chosen = choice; const a = await start(name); say(1); await a.recording.stop(); expect(rows.get(a.id)!.recorder).toBe(is); }
  expect(await record('nobody', { ended() {} })).toEqual({ ok: false, code: 'NOT_HERE' });
});
it('Stop: everything is stored when it resolves, the recording is the one in use, and `ended` stays silent', async () => {
  const a = await start(); expect(a.recording).toMatchObject({ asked: OFF, on: ON }); say(2); expect(a.recording.seconds()).toBe(2); expect(await a.recording.stop()).toEqual({ seconds: 2.5, missing: 0.5 });
  expect(rows.get(a.id)!.whole).toBe(true); expect((await store.sound(a.id)).length).toBe(44 + 2.5 * LAB.rate * 2); expect(used).toEqual([{ recording: a.id }]); expect(open).toEqual([]); await settle(); expect(ended).toEqual([]);
});
it('live words get what the recorder hears, and the level comes through', async () => {
  const pieces: Pcm[] = [], levels: number[] = [], a = await start('raw', { piece: p => pieces.push(p), level: l => levels.push(l) }), p = { at: 0, samples: new Int16Array(1600) }; input.hear!(p); input.level(0.4); expect(pieces).toEqual([p]); expect(levels).toEqual([0.4]); say(1); await a.recording.stop();
});
it('a call: `ended` says taken, once, when all that was heard is stored', async () => { const a = await start('standard', { ended: w => { ended.push(`${w} ${rows.get([...rows.keys()][0])!.whole}`); } }); say(2); input.ended(); input.ended(); await settle(); expect(ended).toEqual(['taken true']); expect(used).toEqual([{ recording: a.id }]); await a.recording.stop(); await settle(); expect(ended).toHaveLength(1); });
it('three minutes: full-length', async () => { await start('raw'); say(LAB.seconds + 1); await settle(); expect(ended).toEqual(['full-length']); });
it('the tab is left, somebody signs out or the page goes: left, the microphone is given back, the sound is kept', async () => { const a = await start('raw'); say(2); page.dispatchEvent(new Event('leave')); await settle(); expect(ended).toEqual(['left']); expect(open).toEqual([]); expect(rows.get(a.id)!.whole).toBe(true); });
it('no room left: NO_ROOM; found only while stopping, it is said at the top instead', async () => {
  const a = await start('raw'); say(2); await settle(); full = true; say(2); await settle(); expect(ended).toEqual(['NO_ROOM']); expect(rows.get(a.id)).toMatchObject({ whole: true, quality: { seconds: 2 } });
  full = false; const b = await start('standard'); say(2); await settle(); full = true; await b.recording.stop(); await settle(); expect(ended).toHaveLength(1); expect(said).toEqual([LAB_ERRORS.NO_ROOM.say]);
});
it('Stop pressed while it was ending by itself: still no `ended`', async () => { const a = await start('raw'); say(2); input.ended(); expect(await a.recording.stop()).toMatchObject({ seconds: 2 }); await settle(); expect(ended).toEqual([]); });
it('one at a time: a new one ends the open one, keeps it, and waits until its microphone is back', async () => { const a = await start('raw'); say(2); await start('focus'); expect(open).toEqual(['focus']); expect(rows.get(a.id)!.whole).toBe(true); expect(ended).toEqual(['left']); });
it('left while the browser still asks: STOPPED, the microphone goes back, nothing is kept', async () => { let go!: () => void; wait = new Promise(r => { go = r; }); const a = record('raw', { ended: w => { ended.push(w); } }); await settle(); page.dispatchEvent(new Event('leave')); go(); expect(await a).toEqual({ ok: false, code: 'STOPPED' }); await settle(); expect([open, rows.size, ended]).toEqual([[], 0, []]); });
it('cancel throws the recording away', async () => { const a = await start('raw'); say(2); a.recording.cancel(); await settle(); expect([open, rows.size, used, ended]).toEqual([[], 0, [], []]); });
it('nothing was said: 0 seconds, no row, the recording in use stays as it was', async () => { const a = await start('raw'); expect(await a.recording.stop()).toMatchObject({ seconds: 0 }); expect(rows.size).toBe(0); expect(used).toEqual([]); });
it('a refused microphone gives its word and leaves room for the next try', async () => { record = recordFor(lab, store, { page, recorders: [{ ...made('standard'), run: async () => ({ ok: false, code: 'MIC_REFUSED' }) }, made('raw')] }); expect(await record(null, { ended() {} })).toEqual({ ok: false, code: 'MIC_REFUSED' }); await (await start('raw')).recording.stop(); });
