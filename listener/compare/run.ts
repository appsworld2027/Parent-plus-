// The same piece through every engine. Those on the phone one after the other, because two at once would slow each other down; those in the cloud together.
import { say } from '../gate/words';
import type { EngineId, Gate, Hearing, Language, Tap, Transcript } from '../core/types';

export type Outcome = { engine: EngineId; ok: true; transcript: Transcript } | { engine: EngineId; ok: false; why: string };
/** An engine that never answers may not hold up the next one: two minutes to load, and four times the length of the piece. */
const limitMs = (seconds: number) => (120 + 4 * seconds) * 1000;
const CANCEL_MS = 5_000;
const after = (ms: number) => { let t: ReturnType<typeof setTimeout>; return { over: new Promise<'late'>(ok => { t = setTimeout(() => ok('late'), ms); }), clear: () => clearTimeout(t) }; };

/** The engine of the phone reports its own failure as an answer with gaps. Without a single word that is no answer. */
function outcomeOf(engine: EngineId, t: Transcript): Outcome { return t.gaps?.length && !t.utterances.some(u => u.words.length) ? { engine, ok: false, why: t.gaps[0].why || 'It failed on this phone.' } : { engine, ok: true, transcript: t }; }

type PhoneRun = { hearing: Hearing; classId: string; from: number; to: number; engines: readonly EngineId[]; names: string[]; language: Language; on(o: Outcome): void; started?(engine: EngineId): void; signal?: AbortSignal };
export async function runPhone(r: PhoneRun): Promise<void> {
  let stop = () => {}; const stopped = new Promise<'stopped'>(ok => { stop = () => ok('stopped'); }); r.signal?.addEventListener('abort', stop);
  try {
    for (const engine of r.engines) {
      if (r.signal?.aborted) return; r.started?.(engine); const clock = after(limitMs(r.to - r.from));
      const end = await Promise.race([Promise.resolve().then(() => r.hearing.run(r.classId, engine, r.from, r.to, r.names, r.language)).catch(() => 'failed' as const), clock.over, stopped]); clock.clear();
      if (end === 'late' || end === 'stopped') { const wait = after(CANCEL_MS); await Promise.race([r.hearing.cancel().catch(() => undefined), wait.over]); wait.clear(); }
      r.on(typeof end === 'object' && end && Array.isArray(end.utterances) ? outcomeOf(engine, end) : { engine, ok: false, why: end === 'late' ? 'It took too long and was stopped.' : end === 'stopped' ? 'You stopped this run.' : 'It failed on this phone.' });
    }
  } finally { r.signal?.removeEventListener('abort', stop); }
}

/** `tap` comes from the button and names the engines. */
export async function runCloud({ gate, tap, language, on }: { gate: Gate; tap: Tap; language: Language; on(o: Outcome): void }): Promise<void> {
  await Promise.all(tap.engines.map(async engine => {
    const a = await gate.sound(tap, engine, language).catch(() => ({ ok: false as const, code: 'PROVIDER' }));
    on('ok' in a ? { engine, ok: false, why: say(a.code) } : { engine, ok: true, transcript: a });
  }));
}
