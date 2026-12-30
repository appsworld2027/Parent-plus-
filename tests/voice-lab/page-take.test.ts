// One recording from Start to the store: every piece is written while somebody talks, and whatever goes wrong, what was said stays (VL-A-06, 07, 09, 10, 14). Recorder and store are made by hand.
import { beforeEach, expect, it } from 'vitest';
import { LAB, type Pcm, type RecordInput, type Recorder } from '../../supabase/functions/_shared/voice-lab/contract';
import { LabFault, type DeviceStore } from '../../admin/voice-lab/store';
import { startTake, type Why } from '../../admin/voice-lab/record/take';
import type { KeptRecording, Lab } from '../../admin/voice-lab/tab';
import { toWav } from '../../admin/voice-lab/wav';

const NO = { voiceIsolation: null, noiseSuppression: true, autoGainControl: null, echoCancellation: null };
let rows: Map<string, KeptRecording>, pieces: Int16Array[], fail: ((n: number) => Error | null), input: RecordInput, open: boolean, now: number, made: Pcm[], over: [KeptRecording | null, Why][], tail: number;
const store = { put: async (_: string, r: KeptRecording) => { rows.set(r.id, structuredClone(r)); }, get: async (_: string, id: string) => rows.get(id) ?? null, remove: async (_: string, id: string) => { rows.delete(id); pieces = []; }, addPiece: async (_: string, n: number, s: Int16Array) => { const e = fail(n); if (e) throw e; pieces[n] = s; }, sound: async () => toWav(Int16Array.from(pieces.flatMap(p => [...p]))) } as unknown as DeviceStore;
const lab = { store } as unknown as Lab;
const say = (seconds: number) => { const p = { at: now, samples: new Int16Array(seconds * LAB.rate).fill(500) }; now += seconds; made.push(p); input.piece(p); };
const recorder: Recorder = { option: { id: 'raw' } as any, status: async () => ({ state: 'ready', why: '' }), run: async i => { input = i; open = true; now = 0; return { ok: true, recording: { asked: NO, on: NO, pause() {}, resume() {}, seconds: () => now, async stop() { if (open && tail) say(tail); open = false; return { seconds: now, missing: 0.5 }; }, cancel() { open = false; } } }; } };
const start = async (r: Recorder = recorder) => { const a = await startTake(lab, r, { over: (row, why) => over.push([row, why]) }); if (!a.ok) throw new Error(a.code); return a.take; };
const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise(r => setTimeout(r, 0)); };
beforeEach(() => { rows = new Map(); pieces = []; fail = () => null; open = false; made = []; over = []; tail = 0; });

it('is offered again after a crash: the row stands from the start and is not whole, each piece is written at once', async () => {
  const t = await start(); await settle(); expect(rows.get(t.id)).toMatchObject({ whole: false, recorder: 'raw' }); say(2); say(2); await settle(); expect(pieces).toHaveLength(2); expect(rows.get(t.id)!.whole).toBe(false); expect(rows.get(t.id)!.quality).toMatchObject({ on: NO });
});
it('Stop: the last piece too, then whole, with its quality', async () => {
  tail = 0.7; const t = await start(); say(2); const row = await t.stop(); expect(row).toMatchObject({ whole: true, quality: { seconds: 2.7, missing: 0.5, on: NO } }); expect(rows.get(t.id)).toEqual(row); expect(open).toBe(false); expect(over).toEqual([[row, 'stop']]); expect(await t.stop()).toEqual(row); expect(over).toHaveLength(1);
});
it('VL-A-07 a call or a pulled headset: what was said is kept, and the reason is told', async () => { tail = 0.4; const t = await start(); say(2); input.ended(); await settle(); expect(over).toHaveLength(1); expect(over[0][1]).toBe('ended'); expect(over[0][0]!.quality!.seconds).toBe(2.4); expect(rows.get(t.id)!.whole).toBe(true); });
it('VL-A-09 stops by itself at 3 minutes and keeps not a sample more', async () => { await start(); for (let i = 0; i < 89; i++) say(2); await settle(); expect(open).toBe(true); say(2.5); input.level(0.5); await settle(); await settle(); expect(open).toBe(false); expect(over[0][1]).toBe('limit'); expect(over[0][0]!.quality!.seconds).toBe(LAB.seconds); });
it('VL-A-10 the phone is full: it stops, says so, and what was saved stays', async () => {
  fail = n => (n >= 2 ? new LabFault('NO_ROOM') : null); await start(); say(2); say(2); say(2); await settle(); await settle(); expect(open).toBe(false); expect(over[0][1]).toBe('full'); expect(over[0][0]).toMatchObject({ whole: true, quality: { seconds: 4 } }); expect(pieces).toHaveLength(2);
});
it('a write that fails once is tried again: nothing is lost', async () => { let once = true; fail = n => (n === 1 && once ? ((once = false), new Error('line lost')) : null); const t = await start(); say(2); say(2); expect((await t.stop())!.quality!.seconds).toBe(4); });
it('nothing was said at all: no empty recording is kept', async () => { const t = await start(); expect(await t.stop()).toBeNull(); expect(rows.size).toBe(0); expect(over).toEqual([[null, 'stop']]); });
it('the microphone is refused: no row', async () => { expect(await startTake(lab, { ...recorder, run: async () => ({ ok: false, code: 'MIC_REFUSED' }) }, { over: () => {} })).toEqual({ ok: false, code: 'MIC_REFUSED' }); expect(rows.size).toBe(0); });
it('VL-A-14 left while the browser was still asking: the microphone is given back and nothing is kept', async () => {
  const c = new AbortController(), a = startTake(lab, { ...recorder, run: async (i, how) => { await Promise.resolve(); const r = await recorder.run(i, how); c.abort(); return r; } }, { over: () => {} }, c.signal); expect(await a).toEqual({ ok: false, code: 'STOPPED' }); expect(open).toBe(false); expect(rows.size).toBe(0);
});
