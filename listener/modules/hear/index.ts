// Hearing on the phone. Shape: listener/core/types.ts. The native part is in android/ and ios/; here the doubtful words are marked, by the rule of the Voice lab.
import { requireNativeModule, requireOptionalNativeModule } from 'expo-modules-core';
import { isMarked, mark } from '../../../admin/voice-lab/doubt/doubts.ts';
import type { Ability, EngineId, Hearing, Language, Transcript, Utterance, Word } from '../../core/types';

/** loud: seconds of the class that were never quiet; the iPhone gives none. */
type Raw = Utterance & { loud?: number[] };
type Heard = { classId: string; engine: EngineId; utterance: Raw; final: boolean };
type Part = { engine: EngineId; part: number | null };
type Native = {
  abilities(): Promise<Ability[]>; download(engine: EngineId): Promise<Ability>; live(id: string, engine: EngineId, names: string[], language: Language): Promise<void>; stopLive(): Promise<void>;
  run(id: string, engine: EngineId, from: number, to: number, names: string[], language: Language): Promise<Transcript>; cancel(): Promise<void>; transcript(id: string, engine: EngineId): Promise<Transcript | null>;
  addListener(event: 'onUtterance', f: (h: Heard) => void): { remove(): void }; addListener(event: 'onDownload', f: (p: Part) => void): { remove(): void };
};
const phone = requireNativeModule<Native>('ListenerHear');
const files = requireOptionalNativeModule<{ read(id: string, name: string): Promise<string | null> }>('ListenerRecorder');

/** The children of a class: given at its start, or, after a new start of the app, read from its class.json. */
const known = new Map<string, string[]>(), asked = new Map<string, Promise<string[]>>();
function namesOf(id: string): Promise<string[]> {
  const have = known.get(id), running = asked.get(id); if (have) return Promise.resolve(have); if (running) return running;
  const read = (async () => { try { const c: unknown = JSON.parse((await files?.read(id, 'class.json')) ?? '{}').children; return Array.isArray(c) ? c.filter((n): n is string => typeof n === 'string') : []; } catch { return []; } })()
    .then(names => { asked.delete(id); if (names.length && !known.has(id)) known.set(id, names); return known.get(id) ?? names; });
  asked.set(id, read); return read;
}

/** Step 3 of 5, the usual one. An engine's own low score only adds a mark, so it is believed of every engine; it never makes a word sure. Each utterance by itself: the same marks while it is heard and when it is read again. */
function marked(u: Raw, engine: EngineId, names: string[]): Raw {
  if (!u.words.length) return u;
  const quality = { seconds: 0, missing: 0, tooQuiet: 0, tooLoud: 0, noise: 0, speech: 0, loudAt: u.loud ?? [], asked: PLAIN, on: PLAIN };
  const marks = mark({ engine, text: '', pieces: [], words: u.words.map(w => ({ text: w.text, from: w.from, to: w.to, timed: 'engine' as const, score: w.score })), ms: 0, firstMs: null, lagMs: null }, [], quality, names, 3, true);
  return { ...u, words: u.words.map((w, i): Word => ({ ...w, doubtful: isMarked(marks[i]) })) };
}
const PLAIN = { voiceIsolation: null, noiseSuppression: null, autoGainControl: null, echoCancellation: null };
const whole = (t: Transcript, names: string[]): Transcript => ({ ...t, utterances: t.utterances.map(u => marked(u, t.engine, names)) });

/** Our own sentence. Expo puts "Call to function … has been rejected. → Caused by: " before it. */
const plain = (e: unknown): string => (e instanceof Error ? e.message.split('Caused by: ').at(-1)!.trim() : '');

export const hearing: Hearing = {
  abilities: () => phone.abilities(),
  async download(engine, onProgress) { const s = phone.addListener('onDownload', p => { if (p.engine === engine) onProgress(p.part); }); try { return await phone.download(engine); } finally { s.remove(); } },
  live(id, engine, names, language) { known.set(id, names); return phone.live(id, engine, names, language).catch((e: unknown) => { throw new Error(plain(e)); }); },
  stopLive: () => phone.stopLive(),
  async run(id, engine, from, to, names, language) { return whole(await phone.run(id, engine, from, to, names, language), names); },
  cancel: () => phone.cancel(),
  async transcript(id, engine) { const t = await phone.transcript(id, engine); return t && whole(t, await namesOf(id)); },
  onUtterance(f) {
    let on = true;
    const give = (h: Heard, names: string[]) => { if (on) f(h.classId, h.engine, marked(h.utterance, h.engine, names), h.final); };
    const s = phone.addListener('onUtterance', h => { const names = known.get(h.classId); if (names) give(h, names); else void namesOf(h.classId).then(n => give(h, n)); });
    return () => { on = false; s.remove(); };
  },
};
