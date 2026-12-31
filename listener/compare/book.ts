// All results of the comparison, in compare.json in the folder of the class; deleted with the class. Nothing of it leaves by itself.
import { cell } from '../../admin/voice-lab/runs.ts';
import { measure } from '../../admin/voice-lab/hear/score.ts';
import type { Ability, ClassInfo, CompareRow, EngineId, Recorder, Transcript } from '../core/types';
import { NAME } from './engines';
import { doubts, textOf } from './marks';
import { clock, same, type Span } from './piece';
import type { Outcome } from './run';

export type Result = { row: CompareRow; transcript: Transcript | null };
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

/** Puts new results on the page of this piece and works out every number of the page again. */
export function keep(b: Book, info: Pick<ClassInfo, 'id' | 'children'>, s: Span, outcomes: readonly Outcome[], truth: string, about: readonly Ability[]): Book {
  const old = pageOf(b, s), results = [...(old?.results ?? [])];
  for (const o of outcomes) {
    const at = results.findIndex(r => r.row.engine === o.engine), a = about.find(x => x.id === o.engine), t = o.ok ? o.transcript : null;
    const row: CompareRow = { classId: info.id, from: s.from, to: s.to, engine: o.engine, ok: o.ok, why: o.ok ? null : o.why, stays: t?.stays ?? a?.stays ?? 'unknown', cost: a?.cost ?? 'free', ms: t?.ms ?? null, doubtful: null, wrongPercent: null, namesRight: null, namesSaid: null, winner: o.ok && at >= 0 && results[at].row.winner };
    if (at >= 0) results[at] = { row, transcript: t }; else results.push({ row, transcript: t });
  }
  const unsure = doubts(results.flatMap(r => r.transcript ?? []));
  const page: KeptPiece = { from: s.from, to: s.to, truth, results: results.map(r => ({ ...r, row: { ...r.row, doubtful: r.transcript ? unsure.get(r.row.engine)!.filter(Boolean).length : null, ...measured(truth, r.transcript, info.children) } })) };
  return { v: 1, pieces: old ? b.pieces.map(p => (p === old ? page : p)) : [...b.pieces, page] };
}
export function winner(b: Book, s: Span, engine: EngineId): Book {
  const page = pageOf(b, s), one = page?.results.find(r => r.row.engine === engine); if (!page || !one?.row.ok) return b; const on = !one.row.winner;
  return { v: 1, pieces: b.pieces.map(p => (p === page ? { ...p, results: p.results.map(r => ({ ...r, row: { ...r.row, winner: on && r === one } })) } : p)) };
}

export async function load(recorder: Recorder, classId: string): Promise<Book> {
  try { const b = JSON.parse(await recorder.read(classId, FILE) ?? 'null') as Book | null; return b?.v === 1 && Array.isArray(b.pieces) && b.pieces.every(p => Array.isArray(p?.results) && p.results.every(r => r?.row)) ? b : openBook(); } catch { return openBook(); }
}
export const rowsOf = (b: Book): CompareRow[] => b.pieces.flatMap(p => p.results.map(r => r.row));
export async function rowsOfAll(recorder: Recorder): Promise<CompareRow[]> { const ids = await recorder.classes().catch((): string[] => []); return (await Promise.all(ids.map(async id => rowsOf(await load(recorder, id))))).flat(); }

export const STAYS: Record<Ability['stays'], string> = { phone: 'Stays on the phone', leaves: 'Leaves the phone', unknown: 'Not known if it stays' }, COST: Record<Ability['cost'], string> = { free: 'Free', paid: 'Paid' };
/** For a spreadsheet: numbers only. No sound, no word that was heard, no name. */
export function csv(rows: readonly CompareRow[]): string {
  const head = ['Class', 'From', 'To', 'Engine', 'Result', 'Where', 'Cost', 'Seconds taken', 'Doubtful words', 'Wrong words %', 'Names right', 'Names said', 'Winner'];
  return '\ufeff' + [head, ...rows.map(r => [r.classId, clock(r.from), clock(r.to), NAME[r.engine], r.ok ? 'Done' : r.why, STAYS[r.stays], COST[r.cost], r.ms === null ? '' : (r.ms / 1000).toFixed(1), r.doubtful, r.wrongPercent, r.namesRight, r.namesSaid, r.winner ? 'yes' : ''])].map(r => r.map(cell).join(',') + '\r\n').join('');
}
