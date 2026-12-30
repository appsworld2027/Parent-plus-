// "Use a sound file": the file is read on the phone and becomes a recording like any other. Nothing of it is cut silently.
import { LAB, type LabError } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { LabFault, type DeviceStore } from '../store.ts';
import type { KeptRecording } from '../tab.ts';
import { newId } from '../ui.ts';
import { NOT_SAID } from './kind.ts';
import { qualityOf } from './quality.ts';
import { Resampler, toInts } from './resample.ts';

/** As recorder of a row that came from a file. */ export const FILE = 'file';
/** An hour of sound would fill the memory when it is opened: larger ones are not tried. Where the length is not known, less. */
const MOST = 200_000_000, UNKNOWN = 30_000_000, /** Silence an MP3 or M4A adds at its ends. */ PADDING = 0.1;

/** The length the browser's player reads from the head of the file; null: it does not say. */
const lengthOf = (file: Blob) => new Promise<number | null>(done => {
  const a = document.createElement('audio'), url = URL.createObjectURL(file), end = (n: number | null) => { clearTimeout(late); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(url); done(n); }, late = setTimeout(() => end(null), 5000);
  a.preload = 'metadata'; a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? a.duration : null); a.onerror = () => end(null); a.src = url;
});
async function decode(bytes: ArrayBuffer): Promise<AudioBuffer> {
  // Straight to 16 kHz where the browser can; older ones only open a file at a rate they know.
  try { return await new OfflineAudioContext(1, 1, LAB.rate).decodeAudioData(bytes.slice(0)); } catch { return new OfflineAudioContext(1, 1, 44_100).decodeAudioData(bytes); }
}
export async function samplesOfFile(file: Blob): Promise<{ ok: true; samples: Int16Array } | { ok: false; code: LabError }> {
  if (!file.size) return { ok: false, code: 'NOT_SOUND' }; const long = await lengthOf(file); if ((long !== null && long > LAB.seconds + PADDING) || file.size > (long === null ? UNKNOWN : MOST)) return { ok: false, code: 'TOO_LONG' };
  let b: AudioBuffer; try { b = await decode(await file.arrayBuffer()); } catch { return { ok: false, code: 'NOT_SOUND' }; }
  if (!b.length) return { ok: false, code: 'NOT_SOUND' }; if (b.duration > LAB.seconds + PADDING) return { ok: false, code: 'TOO_LONG' };
  const mono = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) mono[i] += x[i] / b.numberOfChannels; }
  let out = mono; if (b.sampleRate !== LAB.rate) { const r = new Resampler(b.sampleRate), first = r.push(mono), rest = r.flush(); out = new Float32Array(first.length + rest.length); out.set(first); out.set(rest, first.length); }
  return { ok: true, samples: toInts(out.subarray(0, LAB.seconds * LAB.rate)) };
}
/** Puts finished sound on the device. When there is no room, nothing of it stays. */
export async function keepSamples(store: DeviceStore, samples: Int16Array, recorder = FILE): Promise<{ ok: true; row: KeptRecording } | { ok: false; code: LabError }> {
  const row: KeptRecording = { id: newId(), at: new Date().toISOString(), recorder, whole: false, quality: null }, size = LAB.pieceSeconds * LAB.rate;
  try { await store.put('recordings', row); for (let n = 0; n * size < samples.length; n++) await store.addPiece(row.id, n, samples.slice(n * size, (n + 1) * size)); const whole = { ...row, whole: true, quality: qualityOf(samples, { missing: 0, asked: NOT_SAID, on: NOT_SAID }) }; await store.put('recordings', whole); return { ok: true, row: whole }; }
  catch (e) { await store.remove('recordings', row.id).catch(() => undefined); if (e instanceof LabFault) return { ok: false, code: e.code }; throw e; }
}
