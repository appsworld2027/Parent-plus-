// What the Results tab works out, without a page: the runs of each recording, the file for a spreadsheet, why a choice cannot be saved yet, and emptying the device.
import { DROPS, LAB_ERRORS, type Choice, type Dropped, type FeedbackLine, type LabError, type Option, type PromptVersion, type Status } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { measure, type Measure } from './hear/score.ts';
import type { KeptFeedback, KeptRecording, KeptTranscript, Rating } from './tab.ts';

type Base = Rating & { id: string; at: string; recorder: string; engine: string; /** Milliseconds; null: the run failed. */ ms: number | null; /** Why it failed, or empty. */ failed: string; /** Null: nobody typed what was really said. */ wrong: Measure | null };
export type Run = Base & ({ kind: 'transcript' | 'live'; row: KeptTranscript } | { kind: 'feedback'; row: KeptFeedback; /** The transcript it was made from. */ of: KeptTranscript });
export type Group = { recording: KeptRecording; runs: Run[] };
export const KIND: Record<Run['kind'], string> = { transcript: 'Transcript', live: 'Live words', feedback: 'AI feedback' };
export const RATING = { good: 'Good', ok: 'OK', bad: 'Bad' } as const;
const newest = (a: { at: string }, b: { at: string }) => b.at.localeCompare(a.at), failed = (r: { ok: true } | { ok: false; code: LabError }) => (r.ok ? '' : LAB_ERRORS[r.code].say);

/** Newest first. A recording that no run was made of is left out. */
export function groupsOf(recordings: readonly KeptRecording[], transcripts: readonly KeptTranscript[], feedback: readonly KeptFeedback[], names: readonly string[]): Group[] {
  return [...recordings].sort(newest).map(recording => {
    const own = transcripts.filter(t => t.recording === recording.id), runs: Run[] = [];
    for (const row of own) {
      const base = { id: row.id, at: row.at, recorder: recording.recorder, engine: row.engine, is: row.is, note: row.note, ms: row.result.ok ? row.result.ms : null, failed: failed(row.result) };
      runs.push({ ...base, kind: row.live ? 'live' : 'transcript', row, wrong: row.result.ok && row.truth ? measure(row.truth, row.result.text, names) : null });
    }
    for (const row of feedback) { const of = own.find(t => t.id === row.transcript); if (of) runs.push({ id: row.id, at: row.at, recorder: recording.recorder, engine: row.engine, is: row.is, note: row.note, ms: row.result.ok ? row.result.ms : null, failed: failed(row.result), wrong: null, kind: 'feedback', row, of }); }
    return { recording, runs: runs.sort(newest) };
  }).filter(g => g.runs.length);
}

/** One cell. A spreadsheet calculates what begins with = + - or @, also after a space or line end: a ' in front makes it plain text. */
export function cell(v: string | number | null | undefined): string { const t = String(v ?? ''); return `"${/^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/.test(t) ? "'" : ''}${t.replaceAll('"', '""')}"`; }
/** 2026-12-30 14:05, in the time of this device. */
const minute = (iso: string) => { const d = new Date(iso), two = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const PARTS: Record<Dropped['part'], string> = { coach: 'Coach version', parent: 'Parent version', children: 'Each child', next: 'Next step', unsure: 'Not sure about' };
/** All runs with all their words, never the sound. Begins with a byte order mark, so that Excel reads Hindi. */
export function csvOf(groups: readonly Group[], name: (id: string) => string): string {
  const head = ['Recorded', 'Recorder', 'What', 'Run at', 'Engine', 'Prompt', 'Seconds', 'Result', 'Wrong words %', 'Wrong words', 'Words said', 'Names right', 'Names said', 'Words I corrected', 'Rating', 'Note', 'Words heard', 'Really said', 'After my corrections', PARTS.coach, PARTS.parent, PARTS.children, PARTS.next, PARTS.unsure, 'Dropped lines'];
  const rows = groups.flatMap(g => g.runs.map(r => {
    const t = r.kind === 'feedback' ? null : r.row, f = r.kind === 'feedback' ? r.row : null, said = (l: FeedbackLine) => `${l.child === null ? '' : `${f!.input.inputs.names[l.child] ?? 'A child'}: `}${l.text}`, lines = (part: Dropped['part']) => (f?.result.ok ? f.result[part].map(said).join('\n') : ''),
      dropped = f?.result.ok ? f.result.dropped.map(d => `${d.text || '(empty line)'} (${PARTS[d.part]}: ${DROPS[d.why]})`).join('\n') : '';
    return [minute(g.recording.at), name(r.recorder), KIND[r.kind], minute(r.at), name(r.engine), f?.prompt.name, r.ms === null ? '' : (r.ms / 1000).toFixed(1), r.failed || 'Done', r.wrong?.percent, r.wrong?.wrong, r.wrong?.words, r.wrong?.names?.right, r.wrong?.names?.said, t && t.corrected !== null ? t.changed : '', r.is ? RATING[r.is] : '', r.note, t?.result.ok ? t.result.text : '', t?.truth, t?.corrected, lines('coach'), lines('parent'), lines('children'), lines('next'), lines('unsure'), dropped];
  }));
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(',') + '\r\n').join('');
}

/** The text of an edited prompt that has no name yet: it can be tried, never chosen. */
export const EDITED = Symbol('edited');
export type Draft = Omit<Partial<Choice>, 'prompt'> & { prompt?: string | null | typeof EDITED };
export type Ready = { option: Option; status: Status };
/** What can be chosen now. `cloud`: why the services could not be asked, or empty. `prompts` null: not known. */
export type Known = Record<'recorders' | 'transcribers' | 'feedback', Ready[]> & { prompts: PromptVersion[] | null; cloud: string };
/** Everything that stands in the way of saving, in words; empty: it can be saved. */
export function whyNot(d: Draft, k: Known): string[] {
  const out: string[] = [], look = (id: string | null | undefined, list: Ready[], none: string) => {
    if (!id) { if (none) out.push(none); return; } const o = list.find(x => x.option.id === id);
    if (!o) out.push(k.cloud ? `“${id}” could not be checked. ${k.cloud}` : `“${id}” is not offered here any more. Choose another one.`); else if (o.status.state !== 'ready') out.push(`${o.option.name} is not ready. ${o.status.why}`.trim());
  };
  look(d.recorder, k.recorders, 'Choose a recorder.'); look(d.transcriber, k.transcribers, 'Choose a transcript engine.');
  if (d.second && d.second === d.transcriber) out.push('The second listener must be another engine than the first.'); else look(d.second, k.transcribers, ''); look(d.feedback, k.feedback, 'Choose an AI.');
  if (d.prompt === EDITED) out.push('Save this prompt under a name first, in the tab AI feedback.'); else if (d.prompt && !k.prompts) out.push('The prompt versions could not be checked. Press “Look again”.'); else if (d.prompt && !k.prompts!.some(p => p.id === d.prompt)) out.push('This prompt version is no longer there. Choose another one.');
  return out;
}

const OURS = 'voice-lab-';
type Device = { clear(): Promise<void>; /** Null: this browser has none. */ caches: Pick<CacheStorage, 'keys' | 'delete'> | null; keep: Pick<Storage, 'length' | 'key' | 'removeItem'>; /** What the page holds in its memory. */ forget(): void };
/** Takes away all the lab keeps on the device. Gives the parts that could not be deleted; one that fails never stops the others. */
export async function emptyDevice(d: Device): Promise<string[]> {
  const left: string[] = [], part = async (name: string, run: () => unknown) => { try { await run(); } catch { left.push(name); } };
  await part('the recordings and results', () => d.clear());
  await part('the downloaded models', async () => { if (!d.caches) return; const mine = (await d.caches.keys()).filter(k => k.startsWith(OURS)), done = await Promise.all(mine.map(k => d.caches!.delete(k))); if (done.includes(false)) throw new Error('kept'); });
  await part('my inputs', () => { d.forget(); for (const k of Array.from({ length: d.keep.length }, (_, i) => d.keep.key(i))) if (k?.startsWith(OURS)) d.keep.removeItem(k); });
  return left;
}
