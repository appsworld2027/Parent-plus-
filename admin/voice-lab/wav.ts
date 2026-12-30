// Plain samples and the WAV file round them: 16 bit, LAB.rate, one channel.
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract.ts';
export function toWav(samples: Int16Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + samples.length * 2), v = new DataView(out.buffer), word = (at: number, t: string) => { for (let i = 0; i < t.length; i++) out[at + i] = t.charCodeAt(i); };
  word(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, LAB.rate, true); v.setUint32(28, LAB.rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, samples[i], true); return out;
}
/** The samples of a WAV made by toWav. */
export const samplesOf = (wav: Uint8Array): Int16Array => new Int16Array(wav.slice(44, 44 + ((wav.length - 44) & ~1)).buffer);
