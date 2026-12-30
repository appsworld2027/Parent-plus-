// One recording from Start to the store. Each piece is written as soon as it comes, so a reload or a crash loses only the piece that was open. Whatever ends it, what was said is kept.
import { LAB, type Pcm, type RecordInput, type Recorder, type Recording, type Result } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { LabFault, type DeviceStore } from '../store.ts';
import type { KeptRecording, Lab } from '../tab.ts';
import { newId } from '../ui.ts';
import { samplesOf } from '../wav.ts';
import { qualityOf } from './quality.ts';

/** stop: asked for. limit: 3 minutes. ended: a call or a pulled headset. full: no room on the phone. left: the tab was left or somebody signed out. */
export type Why = 'stop' | 'limit' | 'ended' | 'full' | 'left';
export type Take = Pick<Recording, 'asked' | 'on'> & { id: string; pause(): void; resume(): void; seconds(): number; /** Null: nothing was said, so nothing is kept. Again: the same answer. */ stop(why?: Why): Promise<KeptRecording | null> };
export type OnTake = { level?(loud: number): void; /** Sound about every 0.1 s, for an engine that listens live. */ hear?(p: Pcm): void; /** Once, whatever ended it. */ over(row: KeptRecording | null, why: Why): void };
/** What our own recorders take besides RecordInput. */
export type TakeInput = RecordInput & { hear?(p: Pcm): void };
const MOST = LAB.seconds * LAB.rate;
export const lockOf = (id: string) => `voice-lab-${id}`;

export async function startTake(lab: Lab, recorder: Recorder, on: OnTake, signal: AbortSignal = new AbortController().signal): Promise<Result<{ take: Take }>> {
  const store = lab.store as DeviceStore, id = newId(); let count = 0, n = 0, full = false, ending: Promise<KeptRecording | null> | null = null, row!: KeptRecording, begun!: () => void, release!: () => void;
  // The row first, then its pieces, one after the other.
  let chain: Promise<void> = new Promise<void>(r => { begun = r; }).then(() => store.put('recordings', row)).catch(e => { if (!(e instanceof LabFault)) console.error(e); full = true; void stop('full'); });
  const write = (at: number, samples: Int16Array) => { chain = chain.then(async () => {
    if (full) return;
    // A line that broke once is tried again; a full phone is not.
    for (let again = true; ; again = false) try { await store.addPiece(id, at, samples); return; } catch (e) { if (again && !(e instanceof LabFault)) continue; full = true; void stop('full'); return; }
  }); };
  const input: TakeInput = {
    piece(p) { const room = MOST - count, s = p.samples.length > room ? p.samples.slice(0, Math.max(0, room)) : p.samples; if (s.length && !full) { count += s.length; write(n++, s); } if (count >= MOST) void stop('limit'); },
    level(l) { on.level?.(l); if (made.ok && made.recording.seconds() >= LAB.seconds) void stop('limit'); }, ended() { void stop('ended'); }, hear: on.hear && (p => on.hear!(p)),
  };
  let made: Awaited<ReturnType<Recorder['run']>> = { ok: false, code: 'STOPPED' }; made = await recorder.run(input, { signal }); if (!made.ok) return made;
  const rec = made.recording; if (signal.aborted) { rec.cancel(); return { ok: false, code: 'STOPPED' }; }
  const quality = (samples: Int16Array, missing: number) => qualityOf(samples, { missing, asked: rec.asked, on: rec.on });
  row = { id, at: new Date().toISOString(), recorder: recorder.option.id, whole: false, quality: quality(new Int16Array(0), 0) };
  // Held while it runs: another open page then does not offer it as a recording that was cut off.
  const free = new Promise<void>(done => { release = done; }); try { void navigator.locks?.request(lockOf(id), () => free).catch(() => undefined); } catch { /* an older browser */ }
  begun();
  function stop(why: Why = 'stop'): Promise<KeptRecording | null> {
    return ending ??= (async () => {
      await Promise.resolve(); const end = await rec.stop(); for (let last: unknown; last !== chain;) { last = chain; await chain; }
      let out: KeptRecording | null = null;
      try { const samples = samplesOf(await store.sound(id)); if (samples.length) { out = { ...row, whole: true, quality: quality(samples, end.missing) }; await store.put('recordings', out); } else await store.remove('recordings', id); }
      catch (e) { console.error(e); /* the row stays "not whole" and is offered again */ }
      release(); on.over(out, full ? 'full' : why); return out;
    })();
  }
  return { ok: true, take: { id, asked: rec.asked, on: rec.on, pause: () => rec.pause(), resume: () => rec.resume(), seconds: () => Math.min(LAB.seconds, rec.seconds()), stop } };
}
