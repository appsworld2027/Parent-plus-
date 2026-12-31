// The press of "Send this piece". Only SendPiece.tsx calls `pressed` (a test looks), and only the gate calls `use`.
// The sound hangs on the press: without one the gate has no way to reach a single byte of it.
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { EngineId, Recorder, Tap } from '../core/types';
import { isCloudEar } from './ears';

/** A press is good this long; all services are asked at once, so none has to wait for another. */
export const FRESH_MS = 60_000;

/** The waits before the file of a piece is tried to be removed again. */
const AGAIN_MS = [0, 200, 800], TRY_MS = 2_000;
/** Fails when it takes longer: a removal that never answers may not hold up the sending. */
const inTime = (job: Promise<void>) => { let t: ReturnType<typeof setTimeout>; return Promise.race([job, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error('late')), TRY_MS); })]).finally(() => clearTimeout(t)); };

export type Press = { recorder: Pick<Recorder, 'cut' | 'bytes' | 'drop'>; classId: string; from: number; to: number; engines: readonly EngineId[]; /** The file of the piece could not be removed, also not when it was tried again. */ onLeft?(): void };
type Held = { at: number; left: Set<EngineId>; sound(): Promise<Uint8Array> };
const held = new WeakMap<object, Held>();

/** Null: such a piece cannot be sent. */
export function pressed({ recorder, classId, from, to, engines, onLeft }: Press): Tap | null {
  if (!(Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from && to - from <= LAB.seconds) || !engines.length || !engines.every(isCloudEar)) return null;
  const tap: Tap = Object.freeze({ classId, from, to, engines: Object.freeze([...engines]) }); let cut: Promise<Uint8Array> | null = null;
  // One cut for all engines, so all hear the same bytes. They wait in memory, so the file is done with as soon as it was read, whatever becomes of the sending.
  // The sending waits for the tries (a second, seven when the phone does not answer): a late one could take the file of the next press, which has the same name.
  const remove = async (name: string) => { for (const ms of AGAIN_MS) { if (ms) await new Promise(ok => { setTimeout(ok, ms); }); try { return await inTime(recorder.drop(classId, name)); } catch { /* the next try, or it is told */ } } onLeft?.(); };
  const read = async () => { const name = await recorder.cut(classId, from, to); try { return await recorder.bytes(classId, name); } finally { await remove(name); } };
  held.set(tap, { at: Date.now(), left: new Set(engines), sound: () => (cut ??= read()) });
  return tap;
}
/** Takes this engine off the press. Null: not a press, too old, or this engine was not named or has had its turn. */
export function use(tap: Tap, engine: EngineId): Held['sound'] | null {
  const h = tap && typeof tap === 'object' ? held.get(tap) : undefined, age = h ? Date.now() - h.at : 0;
  return h && age >= 0 && age <= FRESH_MS && h.left.delete(engine) ? h.sound : null;
}
