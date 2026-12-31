// The test report of one class (ORDER.md, section 5), made from the class's own files. What the phone does not give is null and left out, never shown as 0.
import type { AiId, ClassInfo, Meter, Piece, Rating, Report, Summary, Transcript } from '../core/types.ts';
import { AI_IDS, AIS, ENGINES, HEAT, size, span, STAYS } from './words.ts';

export type Phone = Pick<Report, 'phone' | 'system' | 'app'>;
export type Facts = { info: ClassInfo | null; pieces: Piece[]; meters: Meter[]; transcript: Transcript | null; /** One of each AI that was used. */ summaries: Summary[]; ratings: Rating[]; /** Seconds from the end of the class; null: not measured. */ summaryReadyAfter: number | null; phone: Phone };

/** Seconds with sound, and seconds without: another app had the microphone, or a stretch is not there. */
export function heard(pieces: Piece[]): { recorded: number; missing: number; end: number } {
  let recorded = 0, end = 0;
  for (const p of [...pieces].sort((a, b) => a.from - b.from)) { if (!p.silenced) recorded += Math.max(0, p.to - Math.max(p.from, end)); end = Math.max(end, p.to); }
  return { recorded, missing: end - recorded, end };
}
const LEVELS = ['none', 'light', 'moderate', 'severe', 'critical'] as const;
function battery(meters: Meter[]): number | null {
  if (meters.length < 2 || meters.some(m => m.charging || m.battery < 0)) return null; // percent; below 0: the phone does not say
  const all = [...meters].sort((a, b) => a.at - b.at); return Math.max(0, Math.round(all[0].battery - all.at(-1)!.battery));
}
const minutes = (seconds: number) => Math.round((seconds / 60) * 1000) / 1000;
export function makeReport(classId: string, f: Facts): Report {
  const time = heard(f.pieces), t = f.transcript, words = t?.utterances.flatMap(u => u.words) ?? [], /* 0 out: prepared, but it never left the phone. */ sent = f.summaries.flatMap(s => s.sent).filter(s => s.bytesOut > 0), heat = f.meters.filter(m => m.heat !== 'unknown').map(m => LEVELS.indexOf(m.heat as (typeof LEVELS)[number])), memory = f.meters.map(m => m.memoryMb).filter(m => m > 0);
  return {
    classId, ...f.phone, minutes: minutes(time.recorded), missing: minutes(time.missing), batteryUsed: battery(f.meters), heat: heat.length ? LEVELS[Math.max(...heat)] : 'unknown', memoryMb: memory.length ? Math.round(Math.max(...memory)) : null,
    summaryReadyAfter: f.summaryReadyAfter, engine: t ? (t.runsAs && t.runsAs !== t.engine ? `${ENGINES[t.engine]} (${t.runsAs})` : ENGINES[t.engine]) : '', ai: f.summaries.find(x => x.ai === f.info?.ai)?.ai ?? f.summaries[0]?.ai ?? null, stays: t?.stays ?? 'unknown', words: words.length, doubtful: words.some(w => w.score !== null || w.doubtful) ? words.filter(w => w.doubtful).length : null,
    requests: sent.length, bytes: sent.reduce((n, s) => n + s.bytesOut + s.bytesIn, 0), ratings: f.ratings,
  };
}
export type Row = { label: string; value: string };
/** The figures as the screen and the export say them. A figure that is not there has no row. */
export function rows(r: Report): Row[] {
  const out: Row[] = [], say = (label: string, value: string | null) => { if (value) out.push({ label, value }); }, of = (ai: AiId) => r.ratings.filter(x => x.ai === ai);
  say('Phone', r.phone); say('System', r.system); say('App', r.app);
  if (r.minutes || r.missing) { say('Time recorded', span(r.minutes * 60)); say('Time missing', r.missing * 60 < 0.5 ? 'None' : span(r.missing * 60)); }
  say('Battery used', r.batteryUsed === null ? null : `${r.batteryUsed} %`); say('Heat', r.heat === 'unknown' ? null : HEAT[r.heat]); say('Most memory used', r.memoryMb === null ? null : `${r.memoryMb} MB`);
  say('Summary ready after', r.summaryReadyAfter === null ? null : span(r.summaryReadyAfter));
  if (r.engine) { say('Engine', r.engine); say('Where the sound was', STAYS[r.stays]); say('Words', String(r.words)); say('Words marked doubtful', r.doubtful === null ? null : r.doubtful ? `${r.doubtful} (${Math.round((r.doubtful / r.words) * 100)} %)` : 'None'); }
  say('Summary written by', r.ai && AIS[r.ai]); say('AI requests', String(r.requests)); say('Size of the AI requests', r.requests ? size(r.bytes) : null);
  for (const ai of AI_IDS) { const mine = of(ai), n = (v: Rating['verdict']) => mine.filter(x => x.verdict === v).length; if (mine.length) say(`My rating of ${AIS[ai]}`, `${n('right')} right, ${n('wrong')} wrong, ${n('wrong-child')} wrong child, ${n('missing')} missing`); }
  return out;
}
/** Only figures: no sound, no word of the class, nothing the founder typed, because that may hold a name. */
export const exportText = (r: Report) => ['Class listener, test report', `Class number: ${r.classId}`, ...rows(r).map(x => `${x.label}: ${x.value}`), 'This report holds no sound, no words of the class and no names.'].join('\n');
