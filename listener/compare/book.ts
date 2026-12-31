// All results of the comparison, in compare.json in the folder of the class; deleted with the class. Nothing of it leaves by itself.
import { cell } from '../../admin/voice-lab/runs.ts';
import { measure } from '../../admin/voice-lab/hear/score.ts';
import type { Ability, ClassInfo, CompareRow, EngineId, Recorder, Transcript } from '../core/types';
import { NAME } from './engines';
import { doubts, textOf } from './marks';
import { clock, same, type Span } from './piece';
import type { Outcome } from './run';

/** `doubtful`: one for each word, so that opening the page again works nothing out. */
export type Result = { row: CompareRow; transcript: Transcript | null; doubtful?: boolean[]; /** Why the last try failed, when an earlier one is still shown. */ failed?: string };
export type KeptPiece = Span & { /** What was really said, as typed; empty: not typed. */ truth: string; results: Result[] };
export type Book = { v: 1; pieces: KeptPiece[] };
export const FILE = 'compare.json';
export const openBook = (): Book => ({ v: 1, pieces: [] });
export const pageOf = (b: Book, s: Span): KeptPiece | null => b.pieces.find(p => same(p, s)) ?? null;

export type Numbers = Pick<CompareRow, 'wrongPercent' | 'namesRight' | 'namesSaid'>;
/** Null is "not known" and is never shown as 0. */
export function measured(truth: string, t: Transcript | null, names: readonly string[]): Numbers {
  const m = t && measure(truth, textOf(t), names); return { wrongPercent: m?.percent ?? null, namesRight: m?.names?.right ?? null, namesSaid: m?.names?.said ?? null };
}

const unheard = (t: Transcript | null) => (t?.gaps ?? []).reduce((n, g) => n + Math.max(0, g.to - g.from), 0);

/** Puts new results on the page of this piece and works out every number of the page again. */
export function keep(b: Book, info: Pick<ClassInfo, 'id' | 'children'>, s: Span, outcomes: readonly Outcome[], truth: string, about: readonly Ability[]): Book {
  const old = pageOf(b, s), results = [...(old?.results ?? [])];
  for (const o of outcomes) {
    const at = results.findIndex(r => r.row.engine === o.engine), a = about.find(x => x.id === o.engine), t = o.ok ? o.transcript : null;
    // A try that fails (no connection, the limit of the day) never takes away what an earlier one heard.
    if (!o.ok && at >= 0 && results[at].row.ok) { results[at] = { ...results[at], failed: o.why }; continue; }
    // Nor does one that left more of the piece unheard; half a second is rounding.
    if (t && at >= 0 && results[at].row.ok && unheard(t) > unheard(results[at].transcript) + 0.5) { results[at] = { ...results[at], failed: `It did not hear ${Math.round(unheard(t))} seconds of the piece. ${t.gaps[0].why}` }; continue; }
    const row: CompareRow = { classId: info.id, from: s.from, to: s.to, engine: o.engine, ok: o.ok, why: o.ok ? null : o.why, stays: t?.stays ?? a?.stays ?? 'unknown', cost: a?.cost ?? 'free', ms: t?.ms ?? null, doubtful: null, wrongPercent: null, namesRight: null, namesSaid: null, /** Picked for its words, so other words are not the winner. */ winner: !!t && at >= 0 && results[at].row.winner && !!results[at].transcript && textOf(results[at].transcript) === textOf(t) };
    if (at >= 0) results[at] = { row, transcript: t }; else results.push({ row, transcript: t });
  }
  const unsure = doubts(results.flatMap(r => r.transcript ?? []), info.children);
  const page: KeptPiece = { from: s.from, to: s.to, truth, results: results.map(r => ({ ...r, ...(r.transcript && { doubtful: unsure.get(r.row.engine)! }), row: { ...r.row, doubtful: r.transcript ? unsure.get(r.row.engine)!.filter(Boolean).length : null, ...measured(truth, r.transcript, info.children) } })) };
  return { v: 1, pieces: old ? b.pieces.map(p => (p === old ? page : p)) : [...b.pieces, page] };
}
export function winner(b: Book, s: Span, engine: EngineId): Book {
  const page = pageOf(b, s), one = page?.results.find(r => r.row.engine === engine); if (!page || !one?.row.ok) return b; const on = !one.row.winner;
  return { v: 1, pieces: b.pieces.map(p => (p === page ? { ...p, results: p.results.map(r => ({ ...r, row: { ...r.row, winner: on && r === one } })) } : p)) };
}

function bookIn(text: string | null): Book { try { const b = JSON.parse(text ?? 'null') as Book | null; return b?.v === 1 && Array.isArray(b.pieces) && b.pieces.every(p => Array.isArray(p?.results) && p.results.every(r => r?.row)) ? b : openBook(); } catch { return openBook(); } }
export const load = (recorder: Recorder, classId: string): Promise<Book> => recorder.read(classId, FILE).then(bookIn, openBook);

/** The books that are open now. A run goes on when its screen is closed, so the newest book lives here and not in the screen. */
const shelves = new WeakMap<Recorder, Map<string, { book: Book | null; turn: Promise<unknown> }>>();
function shelf(recorder: Recorder, classId: string) { let all = shelves.get(recorder); if (!all) shelves.set(recorder, (all = new Map())); let one = all.get(classId); if (!one) all.set(classId, (one = { book: null, turn: Promise.resolve() })); return one; }
/** Fails when the file cannot be read just now: an empty book in its place would be written over the full one. */
export async function open(recorder: Recorder, classId: string): Promise<Book> { const s = shelf(recorder, classId); return s.book ?? (s.book = bookIn(await recorder.read(classId, FILE))); }
/** One change after the other. `kept` false: only in memory, because the phone could not write it or the class was deleted; a deleted class does not come back. */
export function change(recorder: Recorder, classId: string, f: (b: Book) => Book | Promise<Book>): Promise<{ book: Book; kept: boolean }> {
  const s = shelf(recorder, classId), there = async () => await recorder.read(classId, 'class.json') !== null;
  const work = async () => {
    const book = await f(await open(recorder, classId)); s.book = book;
    try { if (!await there()) return { book, kept: false }; await recorder.write(classId, FILE, JSON.stringify(book)); if (await there()) return { book, kept: true }; await recorder.remove(classId); } catch { /* said on the screen */ }
    return { book, kept: false };
  };
  const next = s.turn.then(work, work); s.turn = next.catch(() => undefined); return next;
}
export const rowsOf = (b: Book): CompareRow[] => b.pieces.flatMap(p => p.results.map(r => r.row));
export async function rowsOfAll(recorder: Recorder): Promise<CompareRow[]> { const ids = await recorder.classes().catch((): string[] => []); return (await Promise.all(ids.map(async id => rowsOf(await load(recorder, id))))).flat(); }

export const STAYS: Record<Ability['stays'], string> = { phone: 'Stays on the phone', leaves: 'Leaves the phone', unknown: 'Not known if it stays' }, COST: Record<Ability['cost'], string> = { free: 'Free', paid: 'Paid' };
/** For a spreadsheet: numbers only. No sound, no word that was heard, no name. */
export function csv(rows: readonly CompareRow[]): string {
  const head = ['Class', 'From', 'To', 'Engine', 'Result', 'Where', 'Cost', 'Seconds taken', 'Doubtful words', 'Wrong words %', 'Names right', 'Names said', 'Winner'];
  return '\ufeff' + [head, ...rows.map(r => [r.classId, clock(r.from), clock(r.to), NAME[r.engine], r.ok ? 'Done' : r.why, STAYS[r.stays], COST[r.cost], r.ms === null ? '' : (r.ms / 1000).toFixed(1), r.doubtful, r.wrongPercent, r.namesRight, r.namesSaid, r.winner ? 'yes' : ''])].map(r => r.map(cell).join(',') + '\r\n').join('');
}
