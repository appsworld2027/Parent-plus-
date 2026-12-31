// What the screens do with the parts and the files of a class (CONTRACT.md, "Files of one class"). No React here.
// A class that was deleted stays deleted: work that is still running for it writes nothing any more.
import type { AiId, ClassInfo, EngineId, Gate, Hearing, Rating, Recorder, Report, Summarise, Summary, Transcript } from '../core/types.ts';
import { heard, makeReport, type Phone } from '../report/index.ts';
import { AI_IDS } from '../report/words.ts';

export type Parts = { recorder: Recorder; hearing: Hearing; gate: Gate; summarise: Summarise };
export type Kept = { info: ClassInfo | null; transcript: Transcript | null; summaries: Summary[]; ratings: Rating[]; /** Seconds from the first to the last sound. */ end: number };
export type Listed = { id: string; info: ClassInfo | null; end: number; /** It is being recorded now: it can be neither opened nor deleted. */ running: boolean };

function parsed<T>(text: string | null, right: (v: any) => boolean): T | null { if (!text) return null; try { const v: unknown = JSON.parse(text); return v && right(v) ? (v as T) : null; } catch { return null; } }
/** Hearing again: how far it came, its gaps and who ran, without the words, which stand in words-<engine>.jsonl. The engine's own notes stay as they were. */
const againFile = (engine: EngineId) => `again-${engine}.json`;
const summaryFile = (engine: EngineId, ai: AiId) => `summary-${engine}-${ai}.json`;
export const newId = (d = new Date()) => `c-${d.toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6})(\d{3})$/, '$1-$2-$3')}`;

/** Seconds of the class under these stretches; what lies over each other counts once. */
function under(all: { from: number; to: number }[], end: number): number { let sum = 0, at = 0; for (const x of [...all].sort((a, b) => a.from - b.from)) { const to = Math.min(x.to, end); sum += Math.max(0, to - Math.max(x.from, at)); at = Math.max(at, to); } return sum; }
/** Does the new result cover at least as much of the class? Both must hold: as much was listened to (a second of difference is only rounding), and as much of it has words. */
export function coversAsMuch(next: Transcript, old: Transcript, end: number): boolean {
  const heardOf = (t: Transcript) => under([t], end) - under(t.gaps.map(g => ({ from: Math.max(g.from, t.from), to: Math.min(g.to, t.to) })), end), wordsOf = (t: Transcript) => under(t.utterances.filter(u => u.words.length), end);
  return heardOf(next) >= heardOf(old) - 1 && wordsOf(next) >= wordsOf(old) && (next.utterances.some(u => u.words.length) || !old.utterances.some(u => u.words.length));
}

export function deskOf({ recorder, hearing, gate, summarise }: Parts, phone: Phone, now: () => number = Date.now) {
  const gone = new Set<string>(), writing = new Map<string, Promise<Summary>>(), ended = new Map<string, number>(), queue = new Map<string, Promise<unknown>>(), starting = new Set<string>(), begun = new Map<string, Promise<unknown>>();
  async function write(id: string, name: string, text: string): Promise<void> { if (gone.has(id)) return; await recorder.write(id, name, text); if (gone.has(id)) await recorder.remove(id); }
  /** One change of a class's small files after the other, so that a slow older one never wins. */
  function inTurn<T>(id: string, work: () => Promise<T>): Promise<T> { const next = (queue.get(id) ?? Promise.resolve()).then(work, work); queue.set(id, next.catch(() => undefined)); return next; }
  const infoOf = async (id: string) => parsed<ClassInfo>(await recorder.read(id, 'class.json'), v => typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.children) && Array.isArray(v.skills));
  const ratingsOf = async (id: string) => parsed<Rating[]>(await recorder.read(id, 'ratings.json'), Array.isArray) ?? [];
  const summariesOf = async (id: string, info: ClassInfo | null) => !info ? [] : (await Promise.all(AI_IDS.map(async ai => parsed<Summary>(await recorder.read(id, summaryFile(info.engine, ai)), v => Array.isArray(v.lines) && Array.isArray(v.sent) && Array.isArray(v.nothingHeard))))).filter(x => x !== null);
  async function wordsOf(id: string, info: ClassInfo | null): Promise<Transcript | null> {
    if (!info) return null; const [t, text] = await Promise.all([hearing.transcript(id, info.engine), recorder.read(id, againFile(info.engine))]), again = parsed<Transcript>(text, v => Array.isArray(v.gaps));
    return again ? { ...again, utterances: t?.utterances ?? [] } : t;
  }
  /** The class that is recorded now, or is just being started. */
  async function running(): Promise<string[]> { const now = await recorder.status(); return [...starting, ...(now.classId && (now.state === 'recording' || now.state === 'silenced') ? [now.classId] : [])]; }

  async function report(id: string, readyAfter?: number): Promise<Report> {
    const info = await infoOf(id), [pieces, meters, transcript, summaries, ratings, before] = await Promise.all([recorder.pieces(id), recorder.meters(id), wordsOf(id, info).catch(() => null), summariesOf(id, info), ratingsOf(id), recorder.read(id, 'report.json')]);
    const made = makeReport(id, { info, pieces, meters, transcript, summaries, ratings, summaryReadyAfter: parsed<Report>(before, v => typeof v.summaryReadyAfter === 'number')?.summaryReadyAfter ?? readyAfter ?? null, phone });
    await write(id, 'report.json', JSON.stringify(made)); return made;
  }
  return {
    async list(): Promise<Listed[]> { const on = await running().catch(() => [...starting]), all = await Promise.all((await recorder.classes()).filter(id => !gone.has(id)).map(async id => ({ id, info: await infoOf(id).catch(() => null), end: await recorder.pieces(id).then(p => heard(p).end, () => 0), running: on.includes(id) }))); return all.sort((a, b) => (b.info?.startedAt ?? b.id).localeCompare(a.info?.startedAt ?? a.id)); },
    infoOf,
    async open(id: string): Promise<Kept> { const info = await infoOf(id), [transcript, summaries, ratings, pieces] = await Promise.all([wordsOf(id, info), summariesOf(id, info), ratingsOf(id), recorder.pieces(id)]); return { info, transcript, summaries, ratings, end: heard(pieces).end }; },
    /** The class is on the phone before the first sound, so a kill in the first second leaves no class without a name. It comes back as soon as the recorder runs; whether the engine hears is told later in `hears`. */
    async begin(info: ClassInfo): Promise<{ hears: Promise<boolean> }> {
      starting.add(info.id);
      try { await write(info.id, 'class.json', JSON.stringify(info)); await recorder.start(info.id); } catch (e) { gone.add(info.id); await recorder.remove(info.id).catch(() => undefined); throw e; } finally { starting.delete(info.id); }
      const hears = hearing.live(info.id, info.engine, info.children, info.language).then(() => true, () => false); begun.set(info.id, hears); return { hears }; // the recording never waits for an engine
    },
    /** The recording ended by itself or by a tap: from here on counts the time until the summary is there. */
    ended(id: string) { if (!ended.has(id)) ended.set(id, now()); },
    async stop(id: string): Promise<void> { await recorder.stop(); this.ended(id); },
    /** The engine hears the rest. An engine that is still starting begins first: a stop before that would do nothing, and it would then go on by itself. */
    async finish(id: string): Promise<void> { await begun.get(id); await hearing.stopLive().catch(() => undefined); begun.delete(id); },
    /** Writes the summary with one AI and keeps it. Asked twice while it runs, it runs once. */
    summary(info: ClassInfo, words: Transcript, ai: AiId): Promise<Summary> {
      const key = `${info.id} ${ai}`, running = writing.get(key); if (running) return running;
      const work = (async () => {
        const made: Summary = { ...(await summarise(info, words, ai, gate)), engine: info.engine, ai }, since = ended.get(info.id), ready = since === undefined ? undefined : Math.round((now() - since) / 1000);
        await inTurn(info.id, async () => { const old = await ratingsOf(info.id), left = old.filter(r => r.line === null || r.engine !== info.engine || r.ai !== ai); await write(info.id, summaryFile(info.engine, ai), JSON.stringify(made)); if (left.length !== old.length) await write(info.id, 'ratings.json', JSON.stringify(left)); await report(info.id, ready).catch(() => undefined); });
        return made;
      })().finally(() => writing.delete(key)); writing.set(key, work); return work;
    },
    rate: (id: string, ratings: Rating[]) => inTurn(id, () => write(id, 'ratings.json', JSON.stringify(ratings))),
    report: (id: string) => inTurn(id, () => report(id)),
    /** The same engine on what was recorded. The words that are there stay when the new ones cover less of the class (`kept`): lost words do not come back. */
    async hearAgain(info: ClassInfo, end: number): Promise<{ words: Transcript; kept: boolean }> {
      const run = await hearing.run(info.id, info.engine, 0, end, info.children, info.language), mark = `a${now().toString(36)}`;
      const t: Transcript = { ...run, utterances: run.utterances.map(u => ({ ...u, id: `${mark}-${u.id}` })) }; // names of their own, so that a summary of the old words never points at new ones
      return inTurn(info.id, async () => {
        const old = await wordsOf(info.id, info); if (old && !coversAsMuch(t, old, end)) return { words: old, kept: true };
        await write(info.id, `words-${info.engine}.jsonl`, t.utterances.map(u => `${JSON.stringify(u)}\n`).join('')); await write(info.id, againFile(info.engine), JSON.stringify({ ...t, utterances: [] })); return { words: t, kept: false };
      });
    },
    /** Never the class that is being recorded; when the recorder does not say what it does, nothing is deleted. */
    async remove(id: string): Promise<void> { if ((await running()).includes(id)) throw new Error('RUNNING'); gone.add(id); try { await recorder.remove(id); } catch (e) { gone.delete(id); throw e; } },
    async removeAll(): Promise<void> { if ((await running()).length) throw new Error('RUNNING'); const all = [...new Set([...(await recorder.classes()), ...[...writing.keys()].map(k => k.split(' ')[0])])]; for (const id of all) gone.add(id); try { await recorder.removeAll(); } catch (e) { for (const id of all) gone.delete(id); throw e; } },
  };
}
export type Desk = ReturnType<typeof deskOf>;
