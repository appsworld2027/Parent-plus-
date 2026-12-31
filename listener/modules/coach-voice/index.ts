// The coach's voice. Shape: listener/core/types.ts; the native part is in android/. Not on an iPhone yet: then `coachVoice` is undefined and the screens say so.
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CoachVoice, Voice } from '../../core/types';

type Native = {
  state: CoachVoice['state']; download(): Promise<void>; enrol(sentence: number): Promise<void>; leave(): Promise<void>; remove(): Promise<void>; mark(id: string, from: number[], to: number[]): Promise<Exclude<Voice, null>[]>;
  addListener(event: 'onDownload', f: (p: { part: number }) => void): { remove(): void };
};
const phone = requireOptionalNativeModule<Native>('ListenerCoachVoice');
const recorder = requireOptionalNativeModule<{ ask(): Promise<'granted' | 'refused' | 'blocked'> }>('ListenerRecorder');

/** Our own sentence. Expo puts "Call to function … has been rejected. → Caused by: " before it. */
const plain = (e: unknown): string | null => (e instanceof Error && e.message.split('Caused by: ').at(-1)!.trim()) || null;

/** Goes up when the page is left: the phone may still be asking for the microphone. */
let left = 0;

export const coachVoice: CoachVoice | undefined = phone ? {
  state: () => phone.state(),
  async enrol(sentence) {
    const mine = left;
    try { if ((await recorder?.ask()) !== 'granted') return { ok: false, why: 'The microphone is not allowed for this app.' }; if (mine !== left) return { ok: false, why: null }; await phone.enrol(sentence); return { ok: true, why: null }; } catch (e) { return { ok: false, why: plain(e) }; }
  },
  async leave() { left++; await phone.leave(); },
  remove: () => phone.remove(),
  async download(onProgress) { const s = phone.addListener('onDownload', p => onProgress(p.part)); try { await phone.download(); } catch (e) { throw new Error(plain(e) ?? 'It could not be got.'); } finally { s.remove(); } },
  async mark(id, stretches) {
    const marks = await phone.mark(id, stretches.map(s => s.from), stretches.map(s => s.to)); if (marks.length !== stretches.length) throw new Error('Not every stretch was answered.');
    return Object.fromEntries(stretches.map((s, i) => [s.id, marks[i]]));
  },
} : undefined;
