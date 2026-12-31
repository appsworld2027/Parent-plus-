// What the screens do with the parts and the files of a class (CONTRACT.md, "Files of one class"). No React here.
// A class that was deleted stays deleted: work that is still running for it writes nothing any more.
import type { Ability, AiId, ClassInfo, EngineId, Gate, Hearing, Rating, Recorder, Report, Summarise, Summary, Transcript, Utterance } from '../core/types.ts';
import { heard, makeReport, type Phone } from '../report/index.ts';
import { AI_IDS } from '../report/words.ts';
import { fresh, stillMissed, unheardOf } from './fill.ts';

export type Parts = { recorder: Recorder; hearing: Hearing; gate: Gate; summarise: Summarise };
export type Kept = { info: ClassInfo | null; transcript: Transcript | null; summaries: Summary[]; ratings: Rating[]; /** Seconds from the first to the last sound. */ end: number; /** Seconds recorded with sound that no engine finished hearing. */ unheard: number; /** Summaries made before words were added. */ older: AiId[] };
/** Does the engine hear the class? If not, why, in its own words. */
export type Hears = true | { why: string | null };
export type Listed = { id: string; info: ClassInfo | null; end: number; /** It is being recorded now: it can be neither opened nor deleted. */ running: boolean };

function parsed<T>(text: string | null, right: (v: any) => boolean): T | null { if (!text) return null; try { const v: unknown = JSON.parse(text); return v && right(v) ? (v as T) : null; } catch { return null; } }
/** Hearing again: how far it came, its gaps and who ran, without the words, which stand in words-<engine>.jsonl. The engine's own notes stay as they were. */
type Again = Transcript & { older: AiId[] };
const againFile = (engine: EngineId) => `again-${engine}.json`;
const summaryFile = (engine: EngineId, ai: AiId) => `summary-${engine}-${ai}.json`;
/** Why an engine whose sound does not surely stay on the phone hears nothing (CONTRACT.md, decision 21). */
const silent = (stays?: Ability['stays']) => stays === 'leaves' ? 'With this engine the sound would leave the phone, so it hears nothing.' : 'Nobody can say whether the sound stays on the phone with this engine, so it hears nothing.';
export const newId = (d = new Date()) => `c-${d.toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6})(\d{3})$/, '$1-$2-$3')}`;

export function deskOf({ recorder, hearing, gate, summarise }: Parts, phone: Phone, now: () => number = Date.now) {
  const gone = new Set<string>(), writing = new Map<string, Promise<Summary>>(), ended = new Map<string, number>(), queue = new Map<string, Promise<unknown>>(), starting = new Set<string>(), begun = new Map<string, Promise<unknown>>(), tried = new Map<string, ClassInfo>();
  let hearsNow: string | null = null; // the class whose engine was started last; null: none since the app was opened
  async function write(id: string, name: string, text: string): Promise<void> { if (gone.has(id)) return; await recorder.write(id, name, text); if (gone.has(id)) await recorder.remove(id); }
  /** One change of a class's small files after the other, so that a slow older one never wins. */
  function inTurn<T>(id: string, work: () => Promise<T>): Promise<T> { const next = (queue.get(id) ?? Promise.resolve()).then(work, work); queue.set(id, next.catch(() => undefined)); return next; }
  const infoOf = async (id: string) => parsed<ClassInfo>(await recorder.read(id, 'class.json'), v => typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.children) && Array.isArray(v.skills));
  const ratingsOf = async (id: string) => parsed<Rating[]>(await recorder.read(id, 'ratings.json'), Array.isArray) ?? [];
  const summariesOf = async (id: string, info: ClassInfo | null) => !info ? [] : (await Promise.all(AI_IDS.map(async ai => parsed<Summary>(await recorder.read(id, summaryFile(info.engine, ai)), v => Array.isArray(v.lines) && Array.isArray(v.sent) && Array.isArray(v.nothingHeard))))).filter(x => x !== null);
  const againOf = async (id: string, engine: EngineId) => parsed<Again>(await recorder.read(id, againFile(engine)), v => Array.isArray(v.gaps) && Array.isArray(v.older));
  async function wordsOf(id: string, info: ClassInfo | null): Promise<Transcript | null> {
    if (!info) return null; const [t, again] = await Promise.all([hearing.transcript(id, info.engine), againOf(id, info.engine)]); if (!again) return t;
    const { older: _, ...about } = again; return { ...about, utterances: t?.utterances ?? [] };
  }
  const records = async () => { const now = await recorder.status(); return now.classId && (now.state === 'recording' || now.state === 'silenced') ? now.classId : null; };
  function hear(info: ClassInfo): Promise<Hears> { hearsNow = info.id; const hears = hearing.live(info.id, info.engine, info.children, info.language).then(() => true as const, (e: unknown) => ({ why: (e instanceof Error && e.message) || null })); begun.set(info.id, hears); return hears; } // the recording never waits for an engine
  /** The class that is recorded now, or is just being started. */
  async function running(): Promise<string[]> { const id = await records(); return [...starting, ...(id ? [id] : [])]; }

  async function report(id: string, readyAfter?: number): Promise<Report> {
    const info = await infoOf(id), [pieces, meters, transcript, summaries, ratings, before] = await Promise.all([recorder.pieces(id), recorder.meters(id), wordsOf(id, info).catch(() => null), summariesOf(id, info), ratingsOf(id), recorder.read(id, 'report.json')]);
    const made = makeReport(id, { info, pieces, meters, transcript, summaries, ratings, summaryReadyAfter: parsed<Report>(before, v => typeof v.summaryReadyAfter === 'number')?.summaryReadyAfter ?? readyAfter ?? null, phone });
    await write(id, 'report.json', JSON.stringify(made)); return made;
  }
  /** Were words added since this summary began to be written? Then it is one from before them. */
  async function dated(info: ClassInfo, used: Transcript, ai: AiId): Promise<void> {
    const again = await againOf(info.id, info.engine); if (!again) return; const had = new Set(used.utterances.map(u => u.id)), now = await wordsOf(info.id, info), old = !!now?.utterances.some(u => !had.has(u.id));
    if (old !== again.older.includes(ai)) await write(info.id, againFile(info.engine), JSON.stringify({ ...again, older: old ? [...again.older, ai] : again.older.filter(x => x !== ai) }));
  }
  return {
    async list(): Promise<Listed[]> { const on = await running().catch(() => [...starting]), all = await Promise.all((await recorder.classes()).filter(id => !gone.has(id)).map(async id => ({ id, info: await infoOf(id).catch(() => null), end: await recorder.pieces(id).then(p => heard(p).end, () => 0), running: on.includes(id) }))); return all.sort((a, b) => (b.info?.startedAt ?? b.id).localeCompare(a.info?.startedAt ?? a.id)); },
    infoOf,
    async open(id: string): Promise<Kept> { const info = await infoOf(id), [transcript, summaries, ratings, pieces, again] = await Promise.all([wordsOf(id, info), summariesOf(id, info), ratingsOf(id), recorder.pieces(id), info ? againOf(id, info.engine) : null]), end = heard(pieces).end; return { info, transcript, summaries, ratings, end, unheard: unheardOf(transcript, pieces, end), older: again?.older ?? [] }; },
    /** The class is on the phone before the first sound, so a kill in the first second leaves no class without a name. It comes back as soon as the recorder runs; whether the engine hears is told later in `hears`. */
    async begin(info: ClassInfo): Promise<{ hears: Promise<Hears> }> {
      starting.add(info.id);
      try { await write(info.id, 'class.json', JSON.stringify(info)); await recorder.start(info.id).catch(async e => { if ((await records().catch(() => null)) !== info.id) throw e; }); } catch (e) { tried.set(info.id, info); gone.add(info.id); await recorder.remove(info.id).catch(() => undefined); throw e; } finally { starting.delete(info.id); }
      return { hears: hear(info) };
    },
    /** A class whose start gave up, but which the recorder records after all: it is a class again. null: no such class. */
    async late(id: string): Promise<{ info: ClassInfo; hears: Promise<Hears> } | null> { const info = tried.get(id); if (!info) return null; tried.delete(id); gone.delete(id); await recorder.write(id, 'class.json', JSON.stringify(info)).catch(() => undefined); return { info, hears: hear(info) }; },
    /** The recording ended by itself or by a tap: from here on counts the time until the summary is there. */
    ended(id: string) { if (!ended.has(id)) ended.set(id, now()); },
    async stop(id: string): Promise<void> { await recorder.stop(); this.ended(id); },
    /** The engine hears the rest. An engine that is still starting begins first: a stop before that would do nothing, and it would then go on by itself. The engine of a later class is left alone. */
    async finish(id: string): Promise<void> { await begun.get(id); begun.delete(id); if (hearsNow === null ? ![null, id].includes(await records().catch(() => null)) : hearsNow !== id) return; await hearing.stopLive().catch(() => undefined); },
    /** Writes the summary with one AI and keeps it. Asked twice while it runs, it runs once. */
    summary(info: ClassInfo, words: Transcript, ai: AiId): Promise<Summary> {
      const key = `${info.id} ${ai}`, running = writing.get(key); if (running) return running;
      const work = (async () => {
        // What left once is told for as long as the class is here, also when the same AI writes again. Read first: when that fails, nothing more is sent.
        const before = (await summariesOf(info.id, info)).find(x => x.ai === ai)?.sent.filter(x => x.bytesOut > 0) ?? [], next = await summarise(info, words, ai, gate);
        const made: Summary = { ...next, sent: [...before, ...next.sent], engine: info.engine, ai }, since = ended.get(info.id), ready = since === undefined ? undefined : Math.round((now() - since) / 1000);
        await inTurn(info.id, async () => { const old = await ratingsOf(info.id), left = old.filter(r => r.line === null || r.engine !== info.engine || r.ai !== ai); await write(info.id, summaryFile(info.engine, ai), JSON.stringify(made)); if (left.length !== old.length) await write(info.id, 'ratings.json', JSON.stringify(left)); await dated(info, words, ai); await report(info.id, ready).catch(() => undefined); });
        return made;
      })().finally(() => writing.delete(key)); writing.set(key, work); return work;
    },
    rate: (id: string, ratings: Rating[]) => inTurn(id, () => write(id, 'ratings.json', JSON.stringify(ratings))),
    report: (id: string) => inTurn(id, () => report(id)),
    /** The same engine on what was recorded. It only fills (fill.ts): every line that is in the file stays there as it is, new ones come between them. `why`: it heard nothing, for this reason. The engine that still hears this class ends first, as it writes the same file; `wanted`: is it still asked for after that wait? */
    async hearAgain(info: ClassInfo, end: number, wanted: () => boolean = () => true): Promise<{ added: number; why: string | null }> {
      const { id, engine } = info, can = (await hearing.abilities().catch(() => [])).find(a => a.id === engine); if (can?.stays !== 'phone') return { added: 0, why: can?.why || silent(can?.stays) };
      await this.finish(id); if (!wanted()) return { added: 0, why: null };
      const next = await hearing.run(id, engine, 0, end, info.children, info.language), file = `words-${engine}.jsonl`;
      return inTurn(id, async () => {
        const [old, before, text, made] = await Promise.all([wordsOf(id, info), againOf(id, engine), recorder.read(id, file), summariesOf(id, info)]);
        const lines = (text ?? '').split('\n').flatMap(line => { const u = parsed<Utterance>(line, v => typeof v.from === 'number' && Array.isArray(v.words)); return u ? [{ u, line }] : []; }), there = new Set(lines.map(l => l.u.id)); for (const u of old?.utterances ?? []) if (!there.has(u.id)) lines.push({ u, line: JSON.stringify(u) });
        const add = fresh(lines.map(l => l.u), next.utterances, `a${now().toString(36)}`), added = add.reduce((n, u) => n + u.words.length, 0);
        // First the mark, then the words: a stop between the two may call a summary older than it is, never newer. What is unheard stays as it was until the words are there.
        if (add.length && made.some(x => !before?.older.includes(x.ai))) await write(id, againFile(engine), JSON.stringify({ ...(old ?? { ...next, from: 0, to: 0, ms: 0, gaps: [] }), utterances: [], older: made.map(x => x.ai) } satisfies Again));
        if (add.length || text === null) await write(id, file, [...lines, ...add.map(u => ({ u, line: JSON.stringify(u) }))].sort((a, b) => a.u.from - b.u.from).map(l => `${l.line}\n`).join(''));
        const again: Again = { ...next, from: 0, to: Math.max(next.to, old?.to ?? 0), ms: next.ms + (old?.ms ?? 0), stays: old && old.stays !== 'phone' ? old.stays : next.stays, utterances: [], gaps: stillMissed(old, next, end), older: add.length ? made.map(x => x.ai) : before?.older ?? [] };
        await write(id, againFile(engine), JSON.stringify(again)); return { added, why: null };
      });
    },
    /** Never the class that is being recorded; when the recorder does not say what it does, nothing is deleted. */
    async remove(id: string): Promise<void> { if ((await running()).includes(id)) throw new Error('RUNNING'); gone.add(id); try { await recorder.remove(id); } catch (e) { gone.delete(id); throw e; } },
    async removeAll(): Promise<void> { if ((await running()).length) throw new Error('RUNNING'); const all = [...new Set([...(await recorder.classes()), ...[...writing.keys()].map(k => k.split(' ')[0])])]; for (const id of all) gone.add(id); try { await recorder.removeAll(); } catch (e) { for (const id of all) gone.delete(id); throw e; } },
  };
}
export type Desk = ReturnType<typeof deskOf>;
