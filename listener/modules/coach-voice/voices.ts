// The marks stand beside the words, in voices-<engine>.json, and are put in when the words are read (docs/product/class-listener/CONTRACT.md, decision 25). They remove nothing, and no summary sees them.
import type { CoachVoice, EngineId, Hearing, Recorder, Summarise, Transcript, Voice } from '../../core/types';

type Mark = Exclude<Voice, null>;
type Marks = Record<string, Mark>;
/** So many stretches are measured before they are written down: what a closed app loses is small. */
const AT_ONCE = 25;
const isMark = (v: unknown): v is Mark => v === 'coach' || v === 'unsure' || v === 'other';

/** The same hearing, with the marks in every transcript that is read. The words never wait for them: what has no mark yet is measured afterwards and is there the next time. */
export function withVoices(hearing: Hearing, recorder: Pick<Recorder, 'read' | 'write' | 'status'>, voice: CoachVoice): Hearing {
  const at = new Set<string>(), name = (engine: EngineId) => `voices-${engine}.json`;
  async function kept(id: string, engine: EngineId, sample: string): Promise<Marks> {
    try { const f = JSON.parse((await recorder.read(id, name(engine))) ?? '{}') as { sample?: unknown; voices?: unknown }; return f.sample === sample && f.voices && typeof f.voices === 'object' ? Object.fromEntries(Object.entries(f.voices).filter((e): e is [string, Mark] => isMark(e[1]))) : {}; } catch { return {}; }
  }
  /** Nothing is measured while a class is recorded, nor with a sample that is gone. */
  async function may(sample: string): Promise<boolean> { const [r, v] = await Promise.all([recorder.status(), voice.state()]); return r.state !== 'recording' && r.state !== 'silenced' && v.ready && v.sample === sample; }
  async function measure(t: Transcript, sample: string, marks: Marks): Promise<void> {
    const key = `${t.classId} ${t.engine}`, left = t.utterances.filter(u => !(u.id in marks)); if (!left.length || at.has(key)) return; at.add(key);
    try {
      for (let n = 0; n < left.length && (await may(sample)); n += AT_ONCE) {
        const more = await voice.mark!(t.classId, left.slice(n, n + AT_ONCE).map(({ id, from, to }) => ({ id, from, to })));
        if ((await voice.state()).sample !== sample) return;
        marks = { ...marks, ...more }; await recorder.write(t.classId, name(t.engine), JSON.stringify({ sample, voices: marks }));
      }
    } catch { /* the words are there without marks; the next reading tries again */ } finally { at.delete(key); }
  }
  // The rest of `hearing` stays exactly what it is, also a stand-in that is a Proxy.
  return Object.create(hearing, { transcript: { enumerable: true, value: async (id: string, engine: EngineId): Promise<Transcript | null> => {
    const t = await hearing.transcript(id, engine); if (!t?.utterances.length) return t;
    try {
      const { enrolled, sample } = await voice.state(); if (!enrolled || !sample) return t;
      const marks = await kept(id, engine, sample); void measure(t, sample, marks);
      return { ...t, utterances: t.utterances.map(u => ({ ...u, voice: Object.hasOwn(marks, u.id) ? marks[u.id] : null })) };
    } catch { return t; }
  } } }) as Hearing;
}

/** A wrong mark must not cost a line: the summary gets the words as if nothing had been marked. */
export const withoutVoices = (summarise: Summarise): Summarise => (info, words, ai, gate) => summarise(info, { ...words, utterances: words.utterances.map(u => ({ ...u, voice: null })) }, ai, gate);
