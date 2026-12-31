// The press of "Send this piece". Only SendPiece.tsx calls `pressed` (a test looks), and only the gate calls `use`.
// The sound hangs on the press: without one the gate has no way to reach a single byte of it.
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { EngineId, Recorder, Tap } from '../core/types';

export const CLOUD_EARS = ['cloudflare-whisper', 'groq-whisper', 'sarvam-saaras'] as const satisfies readonly EngineId[];
export type CloudEar = (typeof CLOUD_EARS)[number];
export const isCloudEar = (e: EngineId): e is CloudEar => (CLOUD_EARS as readonly EngineId[]).includes(e);
/** Longest piece an engine takes, in seconds. */
export const mostSeconds = (e: EngineId): number => (e === 'sarvam-saaras' ? 30 : LAB.seconds);
/** A press is good this long; all services are asked at once, so none has to wait for another. */
export const FRESH_MS = 60_000;

export type Press = { recorder: Pick<Recorder, 'cut' | 'bytes'>; classId: string; from: number; to: number; engines: readonly EngineId[] };
type Held = { at: number; left: Set<EngineId>; sound(): Promise<Uint8Array> };
const held = new WeakMap<object, Held>();

/** Null: such a piece cannot be sent. */
export function pressed({ recorder, classId, from, to, engines }: Press): Tap | null {
  if (!(Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from && to - from <= LAB.seconds) || !engines.length || !engines.every(isCloudEar)) return null;
  const tap: Tap = Object.freeze({ classId, from, to, engines: Object.freeze([...engines]) }); let cut: Promise<Uint8Array> | null = null;
  // One cut for all engines, so all hear the same bytes.
  held.set(tap, { at: Date.now(), left: new Set(engines), sound: () => (cut ??= (async () => recorder.bytes(classId, await recorder.cut(classId, from, to)))()) });
  return tap;
}
/** Takes this engine off the press. Null: not a press, too old, or this engine was not named or has had its turn. */
export function use(tap: Tap, engine: EngineId): Held['sound'] | null {
  const h = tap && typeof tap === 'object' ? held.get(tap) : undefined, age = h ? Date.now() - h.at : 0;
  return h && age >= 0 && age <= FRESH_MS && h.left.delete(engine) ? h.sound : null;
}
