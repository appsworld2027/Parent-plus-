// What the screens do with the parts and the files of a class (CONTRACT.md, "Files of one class"). No React here.
// A class that was deleted stays deleted: work that is still running for it writes nothing any more.
import type { AiId, ClassInfo, EngineId, Gate, Hearing, Rating, Recorder, Report, Summarise, Summary, Transcript } from '../core/types.ts';
import { heard, makeReport, type Phone } from '../report/index.ts';
import { AI_IDS } from '../report/words.ts';

export type Parts = { recorder: Recorder; hearing: Hearing; gate: Gate; summarise: Summarise };
export type Kept = { info: ClassInfo | null; transcript: Transcript | null; summaries: Summary[]; ratings: Rating[]; /** Seconds from the first to the last sound. */ end: number };
export type Listed = { id: string; info: ClassInfo | null; end: number };

function parsed<T>(text: string | null, right: (v: any) => boolean): T | null { if (!text) return null; try { const v: unknown = JSON.parse(text); return v && right(v) ? (v as T) : null; } catch { return null; } }
const summaryFile = (engine: EngineId, ai: AiId) => `summary-${engine}-${ai}.json`;
export const newId = (d = new Date()) => `c-${d.toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6}).*$/, '$1-$2')}`;

export function deskOf({ recorder, hearing, gate, summarise }: Parts, phone: Phone, now: () => number = Date.now) {
  const gone = new Set<string>(), writing = new Map<string, Promise<Summary>>(), ended = new Map<string, number>(), queue = new Map<string, Promise<unknown>>();
  async function write(id: string, name: string, text: string): Promise<void> { if (gone.has(id)) return; await recorder.write(id, name, text); if (gone.has(id)) await recorder.remove(id); }
  /** One change of a class's small files after the other, so that a slow older one never wins. */
  function inTurn<T>(id: string, work: () => Promise<T>): Promise<T> { const next = (queue.get(id) ?? Promise.resolve()).then(work, work); queue.set(id, next.catch(() => undefined)); return next; }
  const infoOf = async (id: string) => parsed<ClassInfo>(await recorder.read(id, 'class.json'), v => typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.children) && Array.isArray(v.skills));
  const ratingsOf = async (id: string) => parsed<Rating[]>(await recorder.read(id, 'ratings.json'), Array.isArray) ?? [];
  const summariesOf = async (id: string, info: ClassInfo | null) => !info ? [] : (await Promise.all(AI_IDS.map(async ai => parsed<Summary>(await recorder.read(id, summaryFile(info.engine, ai)), v => Array.isArray(v.lines) && Array.isArray(v.sent) && Array.isArray(v.nothingHeard))))).filter(x => x !== null);
  const wordsOf = async (id: string, info: ClassInfo | null) => (info ? hearing.transcript(id, info.engine) : null);

  async function report(id: string, readyAfter?: number): Promise<Report> {
    const info = await infoOf(id), [pieces, meters, transcript, summaries, ratings, before] = await Promise.all([recorder.pieces(id), recorder.meters(id), wordsOf(id, info).catch(() => null), summariesOf(id, info), ratingsOf(id), recorder.read(id, 'report.json')]);
    const made = makeReport(id, { info, pieces, meters, transcript, summaries, ratings, summaryReadyAfter: parsed<Report>(before, v => typeof v.summaryReadyAfter === 'number')?.summaryReadyAfter ?? readyAfter ?? null, phone });
    await write(id, 'report.json', JSON.stringify(made)); return made;
  }
  return {
    async list(): Promise<Listed[]> { const all = await Promise.all((await recorder.classes()).filter(id => !gone.has(id)).map(async id => ({ id, info: await infoOf(id).catch(() => null), end: await recorder.pieces(id).then(p => heard(p).end, () => 0) }))); return all.sort((a, b) => (b.info?.startedAt ?? b.id).localeCompare(a.info?.startedAt ?? a.id)); },
    infoOf,
    async open(id: string): Promise<Kept> { const info = await infoOf(id), [transcript, summaries, ratings, pieces] = await Promise.all([wordsOf(id, info), summariesOf(id, info), ratingsOf(id), recorder.pieces(id)]); return { info, transcript, summaries, ratings, end: heard(pieces).end }; },
    /** The class is on the phone before the first sound, so a kill in the first second leaves no class without a name. */
    async begin(info: ClassInfo): Promise<{ hears: boolean }> {
      try { await write(info.id, 'class.json', JSON.stringify(info)); await recorder.start(info.id); } catch (e) { gone.add(info.id); await recorder.remove(info.id).catch(() => undefined); throw e; }
      return hearing.live(info.id, info.engine, info.children, info.language).then(() => ({ hears: true }), () => ({ hears: false })); // the recording never waits for an engine
    },
    /** The recording ended by itself or by a tap: from here on counts the time until the summary is there. */
    ended(id: string) { if (!ended.has(id)) ended.set(id, now()); },
    async stop(id: string): Promise<void> { await recorder.stop(); this.ended(id); await hearing.stopLive().catch(() => undefined); },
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
    /** When the words are missing: the same engine on what was recorded. */
    async hearAgain(info: ClassInfo, end: number): Promise<Transcript> { const t = await hearing.run(info.id, info.engine, 0, end, info.children, info.language); await write(info.id, `words-${info.engine}.jsonl`, t.utterances.map(u => `${JSON.stringify(u)}\n`).join('')); return t; },
    async remove(id: string): Promise<void> { gone.add(id); try { await recorder.remove(id); } catch (e) { gone.delete(id); throw e; } },
    async removeAll(): Promise<void> { const all = [...new Set([...(await recorder.classes()), ...[...writing.keys()].map(k => k.split(' ')[0])])]; for (const id of all) gone.add(id); try { await recorder.removeAll(); } catch (e) { for (const id of all) gone.delete(id); throw e; } },
  };
}
export type Desk = ReturnType<typeof deskOf>;
