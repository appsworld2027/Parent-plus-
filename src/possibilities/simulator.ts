// Requirements 7.01–7.07: an illustrative scenario calculator. Hypothetical gross only; no demand forecast, never
// "income" or "profit" (footer always shown). Pure: same input → same output.
import { coachingGlance, type ScheduleInput } from '../insights';
import type { CurrentSetup, FeeComparison, SimInput, SimKey, SimResult } from './types';

// Weekly minutes per batch are capped at one week (QA #448: 1e12 minutes once gave 216 billion hours).
export const SIM_LIMITS: Record<SimKey, [number, number]> = { batches: [1, 20], studentsPerBatch: [1, 40], feePerMonth: [0, 50000], weeklyMinutesPerBatch: [0, 10080] };
export const SIM_FOOTER = 'Scenario calculation only. Not actual enrolments, income or profit.';
export const SIM_DEFAULTS = { studentsPerBatch: 10, feePerMonth: 1500 } as const; // prototype defaults, labelled assumptions
const KEYS: ('batches' | 'studentsPerBatch' | 'feePerMonth')[] = ['batches', 'studentsPerBatch', 'feePerMonth'];  // required inputs; weekly minutes is optional (absent = 0 h)
const MAX_FEES = 3;

// 7.01: whole numbers inside the limits; anything else is clamped and named in `adjusted` (fail closed to the lower limit).
function clamp(key: SimKey, v: number): number {
  const [lo, hi] = SIM_LIMITS[key];
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo;
}

export function simulate(input: SimInput): SimResult {
  const adjusted: SimKey[] = [];
  const [batches, studentsPerBatch, feePerMonth] = KEYS.map(k => { const v = clamp(k, input[k]); if (v !== input[k]) adjusted.push(k); return v; });
  const enrolments = batches * studentsPerBatch;                                       // 7.02
  const monthly = enrolments * feePerMonth, annual = monthly * 12;                      // 7.04
  let weekly = 0;
  if (input.weeklyMinutesPerBatch !== undefined) { weekly = clamp('weeklyMinutesPerBatch', input.weeklyMinutesPerBatch); if (weekly !== input.weeklyMinutesPerBatch) adjusted.push('weeklyMinutesPerBatch'); }
  const hours = ((batches * weekly) / 60) * 52 / 12, monthlyHours = Math.round(hours * 10) / 10; // 7.05: display rounds; maths does not
  return {
    batches, studentsPerBatch, feePerMonth, adjusted, enrolments, monthly, annual, monthlyHours,
    perHour: hours > 0 ? Math.round(monthly / hours) : null,
    plusOneBatch: batches < SIM_LIMITS.batches[1] ? studentsPerBatch * feePerMonth : null, // 7.06
    label: 'illustrative', footer: SIM_FOOTER,
  };
}

// 7.03: up to three fee values side by side. Says what it changed: `ignored` counts fees beyond three, `adjusted` marks a
// fee clamped to the 7.01 limits (QA #448).
export function compareFees(input: SimInput, fees: number[]): FeeComparison {
  const rows = fees.slice(0, MAX_FEES).map(fee => {
    const r = simulate({ ...input, feePerMonth: fee });
    return { fee: r.feePerMonth, monthly: r.monthly, annual: r.annual, adjusted: r.adjusted.includes('feePerMonth') };
  });
  return { rows, ignored: Math.max(0, fees.length - MAX_FEES) };
}

// 7.04: Indian digit grouping (₹45,000; ₹5,40,000), whole rupees.
// A value that is not a finite number shows a dash, never "NaN" or "Infinity" (QA #448).
export function formatINR(n: number): string {
  if (!Number.isFinite(n)) return '₹—';
  const digits = String(Math.round(Math.abs(n))), sign = n < 0 && digits !== '0' ? '-' : '';
  const last3 = digits.slice(-3), rest = digits.slice(0, -3);
  return `${sign}₹${rest ? `${rest.replace(/\B(?=(\d{2})+$)/g, ',')},${last3}` : last3}`;
}

// 7.07: batches and class time from the real schedule; learners and fee from real records when they exist, else
// labelled assumptions. `learnersByBatch` is the coach's own active-enrolment count per batch (owner-only data).
export function currentSetup(input: { schedule: ScheduleInput; learnersByBatch?: Record<string, number> }): CurrentSetup {
  const active = input.schedule.batches.filter(b => !b.archived_at);
  const glance = coachingGlance(input.schedule);
  const counts = active.map(b => input.learnersByBatch?.[b.id] ?? 0).filter(n => n > 0);
  const fees = active.map(b => b.monthly_fee_paise).filter(p => p > 0).map(p => p / 100);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const source: CurrentSetup['source'] = {
    batches: active.length ? 'your data' : 'assumption',
    studentsPerBatch: counts.length ? 'your data' : 'assumption',
    feePerMonth: fees.length ? 'your data' : 'assumption',
    weeklyMinutesPerBatch: active.length && glance.weeklyHours > 0 ? 'your data' : 'assumption',
  };
  const assumptions = {
    batches: clamp('batches', active.length || 1),
    studentsPerBatch: counts.length ? clamp('studentsPerBatch', avg(counts)) : SIM_DEFAULTS.studentsPerBatch,
    feePerMonth: fees.length ? clamp('feePerMonth', avg(fees)) : SIM_DEFAULTS.feePerMonth,
    weeklyMinutesPerBatch: active.length ? Math.round((glance.weeklyHours * 60) / active.length) : 0,
  };
  const mine = (['studentsPerBatch', 'feePerMonth'] as const).filter(k => source[k] === 'your data');
  const note = !active.length ? 'No batches yet. One batch, learners per batch and fee are assumptions you can change.'
    : mine.length === 2 ? 'Batches, class time, learners per batch and fee come from your own records.'
    : mine.length === 0 ? 'Batches and class time come from your schedule. Learners per batch and fee are assumptions you can change.'
    : mine[0] === 'feePerMonth' ? 'Batches, class time and fee come from your own records. Learners per batch is an assumption you can change.'
    : 'Batches, class time and learners per batch come from your own records. Fee is an assumption you can change.';
  return { assumptions, source, note };
}
