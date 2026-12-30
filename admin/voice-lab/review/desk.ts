// The transcript on the desk: the tabs Review and Doubtful words work on the same words, and every change is kept on the device at once.
// What stands here counts more than what the store answers: the store may be slow, full, or hold an older row.
import { sounds, wordsOf } from '../../../supabase/functions/review-words/ears.ts';
import type { Marked, Option, Quality, Transcript } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { groups, mark, STEPS, type Group, type Strictness } from '../doubt/doubts.ts';
import type { KeptTranscript, Lab } from '../tab.ts';
import { changedWords, open, textOf, type Sheet, type Step } from './corrections.ts';

/** Kept beside `corrected`: the steps for undo, whom a line is about, and how the doubtful words were looked at. */
export type Work = { steps: readonly Step[]; /** Line by its number, child by the name. */ lines: Record<number, string>; /** Engine. */ second: string | null; strictness: Strictness };
export type Row = KeptTranscript & { work?: Work };
type Good = Row & { result: { ok: true } & Transcript };
type Entry = { row: Good; sheet: Sheet; work: Omit<Work, 'steps'>; /** Raised with each change; `saved` follows. */ version: number; saved: number; failed: boolean; busy: Promise<void> | null };
export interface Desk {
  row(): Good | null; sheet(): Sheet | null; act(change: (s: Sheet) => Sheet): void; lines(): Record<number, string>; give(line: number, child: string | null): void;
  strictness(): Strictness; set(part: Partial<Pick<Work, 'second' | 'strictness'>>): void; /** Final runs of other engines on this recording, the newest of each: the second listener of the tab Live transcript first, the rest always in the same order. */ others(): Good[]; second(): Good | null; /** Why it is that one: taken in this tab, chosen in the tab Live transcript, or the first in that order. */ why(): 'here' | 'live' | 'order'; trusted(): boolean; /** Tells which engines there are. */ know(options: readonly Option[]): void; nameOf(engine: string): string;
  /** For each word of the engine. */ marks(): Marked[]; /** The doubtful words still to be settled; `at` counts the words as they stand now. */ open(): Group[];
  saving(): 'saved' | 'saving' | 'failed'; retry(): void; on(then: () => void): void; /** When all that was begun is done. */ ready(): Promise<void>;
}
const isGood = (r: KeptTranscript | null): r is Good => !!r && r.result.ok, desks = new WeakMap<Lab, Desk>();

export function deskOf(lab: Lab): Desk { const known = desks.get(lab); if (known) return known; const made = desk(lab); desks.set(lab, made); return made; }
function desk(lab: Lab): Desk {
  const entries = new Map<string, Entry>(), told: (() => void)[] = [], options = new Map<string, Option>(); let now: Entry | null = null, others: Good[] = [], quality: Quality | null = null, looking = 0, look: Promise<void> = Promise.resolve();
  const tell = () => told.forEach(f => f());
  const entryOf = (row: Good): Entry => {
    const had = entries.get(row.id); if (had) { had.row = row; return had; }
    const w = row.work, made: Entry = { row, sheet: open(row.result.words, w?.steps, row.corrected), work: { lines: { ...w?.lines }, second: w?.second ?? null, strictness: STEPS.find(s => s === w?.strictness) ?? 3 }, version: 0, saved: 0, failed: false, busy: null };
    entries.set(row.id, made); return made;
  };
  /** Other runs and the sound's quality, read again whenever the store has changed. */
  async function read(entry: Entry | null, turn: number) {
    if (!entry) { others = []; quality = null; return; }
    try {
      const [all, recording] = await Promise.all([lab.store.all('transcripts'), lab.store.get('recordings', entry.row.recording)]); if (turn !== looking) return;
      const seen = new Set([entry.row.engine, entry.row.result.engine]); others = []; quality = recording?.quality ?? null;
      for (const r of [...all].sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))) if (isGood(r) && !r.live && r.recording === entry.row.recording && !seen.has(r.engine)) { seen.add(r.engine); others.push(r); }
      others.sort((a, b) => (a.engine < b.engine ? -1 : 1)); // Never by who finished last: the marks would change from run to run.
    } catch { if (turn === looking) { others = []; quality = null; } /* Then nobody checks: no word is sure. */ }
  }
  function refresh() {
    const row = lab.transcript(), was = now; now = isGood(row) ? entryOf(row) : null; if (now !== was) { others = []; quality = null; }
    const turn = ++looking; look = read(now, turn).then(() => { if (turn === looking) tell(); }); tell();
  }
  async function save(e: Entry) {
    while (e.saved < e.version) {
      const version = e.version, { sheet, work } = e, text = textOf(sheet.now);
      try {
        // Read again first: the typed truth and the rating belong to other tabs.
        const row = await lab.store.get('transcripts', e.row.id); if (!row) { entries.delete(e.row.id); if (now === e) now = null; tell(); return; }
        const kept: Row = { ...row, corrected: text === textOf(open(sheet.first).now) ? null : text, changed: changedWords(sheet), marked: now === e ? marks() : row.marked, work: { ...work, steps: sheet.steps } };
        await lab.store.put('transcripts', kept); if (isGood(kept)) e.row = kept; e.saved = version; e.failed = false;
      } catch { e.failed = true; lab.say('Your last change is not saved on this phone yet. It still stands here: make room, then press “Save again”.'); break; }
    }
    tell();
  }
  function changed(e: Entry) { e.version++; start(e); tell(); }
  function start(e: Entry) { e.busy ??= Promise.resolve().then(() => save(e)).finally(() => { e.busy = null; if (!e.failed && e.saved < e.version && entries.has(e.row.id)) start(e); tell(); }); }
  const chosenFirst = () => { const first = others.find(o => o.engine === lab.choice().second); return first ? [first, ...others.filter(o => o !== first)] : others; };
  const second = () => others.find(o => o.engine === now?.work.second) ?? chosenFirst()[0] ?? null, trusted = () => !!now && !!options.get(now.row.engine)?.scoreTrusted;
  const why = () => { const s = second()?.engine; return s && s === now?.work.second ? 'here' : s && s === lab.choice().second ? 'live' : 'order'; };
  /** The other's words already stand here because a person put them beside ours: taking them again would double them. */
  const stands = (g: Group): boolean => { const want = wordsOf(g.other ?? '').map(sounds), pieces = now!.sheet.now, more = want.length - g.count; if (more < 1) return false; for (let from = Math.max(0, g.at - more); from <= g.at; from++) { const there = pieces.slice(from, from + want.length); if (there.length === want.length && there.every((p, i) => (from + i >= g.at && from + i < g.at + g.count) || p.first === null) && there.map(p => wordsOf(p.word.text).map(sounds).join(' ')).join(' ') === want.join(' ')) return true; } return false; };
  const marks = (): Marked[] => { if (!now) return []; const s = second(); return mark({ ...now.row.result, engine: now.row.engine }, s ? [{ ...s.result, engine: s.engine }] : [], quality, lab.inputs().names, now.work.strictness, trusted()); };
  lab.changed(refresh); refresh();
  return {
    row: () => now?.row ?? null, sheet: () => now?.sheet ?? null, lines: () => now?.work.lines ?? {}, strictness: () => now?.work.strictness ?? 3, others: chosenFirst, second, why, trusted, marks,
    act(change) { if (!now) return; const next = change(now.sheet); if (next === now.sheet) return; now.sheet = next; changed(now); },
    give(line, child) { if (!now) return; const lines = { ...now.work.lines }; if (child === null) delete lines[line]; else lines[line] = child; now.work = { ...now.work, lines }; changed(now); },
    set(part) { if (!now) return; now.work = { ...now.work, ...part }; changed(now); },
    know(list) { list.forEach(o => options.set(o.id, o)); tell(); }, nameOf: engine => options.get(engine)?.name ?? engine,
    open() { if (!now) return []; const all = marks(), { accepted } = now.sheet; return groups(now.sheet.now.map(p => (p.first !== null && !accepted.has(p.first) ? all[p.first] : { ...p.word, state: 'sure', reasons: [], other: null, name: null }))).flatMap(g => { if (!stands(g)) return [g]; const reasons = g.reasons.filter(r => r !== 'HEARD_DIFFERENTLY'); return reasons.length ? [{ ...g, other: null, reasons }] : []; }); },
    saving: () => (!now || (now.saved === now.version && !now.failed) ? 'saved' : now.failed && !now.busy ? 'failed' : 'saving'), retry() { if (now) { now.failed = false; start(now); tell(); } }, on(then) { told.push(then); },
    async ready() { for (;;) { const busy = [...entries.values()].flatMap(e => e.busy ?? []), l = look; await Promise.all([l, ...busy]); if (l === look && ![...entries.values()].some(e => e.busy)) return; } },
  };
}
