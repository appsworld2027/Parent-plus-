// A chosen sound made ready for the words service: it takes 5 MB and 190 seconds at a time, a file from the phone may be 50 MB (10-V6.6-CHANGES 6.4). A larger one is made small on this phone, in parts. Nothing is sent from here.
import { LIMITS } from '../../contracts/reviewAi';

/** One channel, 16,000 values a second: enough for speech. 150 seconds of it are 4.8 MB. */
const RATE = 16_000, PART_SECONDS = 150, HEAD = 44;
export const FILE_BYTES = 50 * 1024 * 1024;
export type SoundPart = { /** Where it begins, in seconds. */ at: number; sound: Blob };

export function wav(values: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(HEAD + values.length * 2)), word = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  word(0, 'RIFF'); view.setUint32(4, 36 + values.length * 2, true); word(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); word(36, 'data'); view.setUint32(40, values.length * 2, true);
  for (let i = 0; i < values.length; i++) view.setInt16(HEAD + i * 2, Math.max(-1, Math.min(1, values[i])) * 0x7fff, true);
  return new Blob([view.buffer as ArrayBuffer], { type: 'audio/wav' });
}
/** Cuts of at most 150 seconds. */
export const cuts = (values: Float32Array): SoundPart[] => { const step = RATE * PART_SECONDS, out: SoundPart[] = []; for (let i = 0; i < values.length; i += step) out.push({ at: i / RATE, sound: wav(values.subarray(i, i + step)) }); return out; };
/** The sound as one channel of 16,000 values a second. */
async function readSound(sound: Blob): Promise<Float32Array> {
  const g = globalThis as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext }, Context = g.OfflineAudioContext ?? g.webkitOfflineAudioContext; if (!Context) throw new Error('No reader');
  const all = await new Context(1, 1, RATE).decodeAudioData(await sound.arrayBuffer()), room = new Context(1, Math.max(1, Math.ceil(all.duration * RATE)), RATE), from = room.createBufferSource(); from.buffer = all; from.connect(room.destination); from.start();
  return (await room.startRendering()).getChannelData(0);
}
/** Small enough: as it is. Larger: in parts. Throws with the code of the contract when it cannot be read here. */
export async function partsOf(sound: Blob, read: (s: Blob) => Promise<Float32Array> = readSound): Promise<SoundPart[]> {
  if (sound.size <= LIMITS.audioBytes) return [{ at: 0, sound }]; if (sound.size > FILE_BYTES) throw Object.assign(new Error('Too large'), { code: 'TOO_LARGE' });
  try { return cuts(await read(sound)); } catch { throw Object.assign(new Error('Too large'), { code: 'TOO_LARGE' }); }
}
