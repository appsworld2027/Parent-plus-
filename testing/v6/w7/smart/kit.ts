// P296: helpers of the matrix. The app's own functions, asked with made-up rows; nothing here decides what is right (that is expected.ts).
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadPackResult, type AgeBand, type ExpertisePack } from '../../../../src/curriculum';
import { classFacts, type ClassFacts, type FactRows } from '../../../../src/v6/classes/picked';
export const OUT = process.env.SMART_OUT ?? 'testing/results/2026-12-24/Q296-v6-smart/evidence/';
export const save = (name: string, text: string) => { mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + name, text); };
const cell = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""').replace(/\s+/g, ' ').slice(0, 900)}"`;
export const csv = (name: string, rows: Record<string, unknown>[]) => save(name, rows.length ? `${Object.keys(rows[0]).join(',')}\n${rows.map(r => Object.values(r).map(cell).join(',')).join('\n')}\n` : 'no findings\n');
export const pack = async (code: string) => { const r = await loadPackResult(code); return { pack: r.pack as ExpertisePack, fell: r.fellBack }; };
export const TZ = 'Asia/Kolkata';
const PER: Record<number, number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4] };
/** Classes of one group from Monday 5 Oct 2026: `weeks` weeks with 1, 2 or 3 classes at 4 PM in India. The course was confirmed on the first morning. */
export function sessionsOf(perWeek: number, weeks: number, minutes = 60, batch = 'b1') {
  const out: { id: string; batch_id: string; starts_at: string; ends_at: string; week: number }[] = [];
  for (let w = 0; w < weeks; w++) for (const d of PER[perWeek]) { const a = Date.UTC(2026, 9, 5 + w * 7 + d, 10, 30); out.push({ id: `${batch}-${w}-${d}`, batch_id: batch, starts_at: new Date(a).toISOString(), ends_at: new Date(a + minutes * 60000).toISOString(), week: w + 1 }); }
  return out;
}
export const STARTED = '2026-10-05T03:00:00.000Z';
/** A class group with an age the coach said (or not) and kit answers (or not). */
export function rowsOf(o: { name?: string; band?: AgeBand | null; have?: string[]; lacks?: string[]; sessions: FactRows['sessions']; started?: string | null; batch?: string }): FactRows {
  const id = o.batch ?? 'b1';
  return { timezone: TZ, batches: [{ id, name: o.name ?? 'Batch A' }], students: [], enrolments: [], sessions: o.sessions, ages: o.band ? { [id]: o.band } : {}, asks: true, ...(o.started === null ? {} : { started: { [id]: o.started ?? STARTED } }),
    kit: [...(o.have ?? []).map(item => ({ batch_id: id, item, have: true })), ...(o.lacks ?? []).map(item => ({ batch_id: id, item, have: false }))] };
}
export const factsOf = (rows: FactRows, code: string, s: FactRows['sessions'][number]): ClassFacts => classFacts(rows, [code], s);
