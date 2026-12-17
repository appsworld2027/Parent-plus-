// Growth Engine (module 25) illustrative simulator, requirements 7.01–7.07. Hypothetical gross only; no demand forecast.
// Fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { compareFees, currentSetup, formatINR, SIM_FOOTER, SIM_LIMITS, simulate } from '../../src/possibilities';
import { ananya, batch, neha, NOW, TZ } from './fixtures';

describe('7.01 inputs and recomputation', () => {
  it('accepts batches 1–20, learners 1–40, fee ₹0–₹50,000 and clamps anything outside, saying which', () => {
    expect(SIM_LIMITS).toEqual({ batches: [1, 20], studentsPerBatch: [1, 40], feePerMonth: [0, 50000], weeklyMinutesPerBatch: [0, 10080] });
    const r = simulate({ batches: 25, studentsPerBatch: 0, feePerMonth: 60000 });
    expect([r.batches, r.studentsPerBatch, r.feePerMonth]).toEqual([20, 1, 50000]);
    expect(r.adjusted).toEqual(['batches', 'studentsPerBatch', 'feePerMonth']);
    expect(simulate({ batches: 2.6, studentsPerBatch: 10, feePerMonth: 1500.4 })).toMatchObject({ batches: 3, feePerMonth: 1500, adjusted: ['batches', 'feePerMonth'] });
  });
  it('outputs recompute when any input changes', () => {
    const a = simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500 });
    const b = simulate({ batches: 3, studentsPerBatch: 11, feePerMonth: 1500 });
    expect(b.monthly).not.toBe(a.monthly);
  });
  it('non-numbers fail closed to the lower limit', () => {
    expect(simulate({ batches: Number.NaN, studentsPerBatch: 10, feePerMonth: 1500 }).batches).toBe(1);
  });
});

describe('7.02 and 7.04 enrolments and gross', () => {
  it('potential enrolments = batches × learners; monthly = enrolments × fee; annual = × 12', () => {
    const r = simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500 });
    expect(r.enrolments).toBe(30);
    expect(r.monthly).toBe(45000);
    expect(r.annual).toBe(540000);
    expect(r.label).toBe('illustrative');
  });
  it('7.04 Indian digit grouping', () => {
    expect(formatINR(45000)).toBe('₹45,000');
    expect(formatINR(540000)).toBe('₹5,40,000');
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(999)).toBe('₹999');
    expect(formatINR(12345678)).toBe('₹1,23,45,678');
    expect(formatINR(-1500)).toBe('-₹1,500');
  });
  it('7.04 rounds to the nearest rupee and never prints NaN or Infinity (QA #448)', () => {
    expect(formatINR(1499.6)).toBe('₹1,500');
    expect(formatINR(Number.NaN)).toBe('₹—');
    expect(formatINR(Number.POSITIVE_INFINITY)).toBe('₹—');
    expect(formatINR(-0.4)).toBe('₹0');                                  // QA #448: no '-₹0'
  });
});

describe('7.03 fee scenarios', () => {
  it('up to three fees side by side for the same batches and learners', () => {
    const base = { batches: 3, studentsPerBatch: 10, feePerMonth: 1500 };
    expect(compareFees(base, [1500, 2000, 1200])).toEqual({ ignored: 0, rows: [
      { fee: 1500, monthly: 45000, annual: 540000, adjusted: false },
      { fee: 2000, monthly: 60000, annual: 720000, adjusted: false },
      { fee: 1200, monthly: 36000, annual: 432000, adjusted: false },
    ] });
  });
  it('7.03 names what it changed: fees beyond three are counted as ignored, out-of-range fees are marked adjusted (QA #448)', () => {
    const base = { batches: 3, studentsPerBatch: 10, feePerMonth: 1500 };
    const four = compareFees(base, [1, 2, 3, 4]);
    expect(four.rows).toHaveLength(3);
    expect(four.ignored).toBe(1);
    expect(compareFees(base, [99999]).rows[0]).toMatchObject({ fee: 50000, adjusted: true });
  });
});

describe('7.05 gross per scheduled hour', () => {
  it('monthly gross ÷ monthly scheduled hours (weekly minutes × 52 ÷ 12)', () => {
    // 3 batches × 180 min a week = 9 h a week = 39 h a month; ₹45,000 ÷ 39 = ₹1,154.
    const r = simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 180 });
    expect(r.monthlyHours).toBe(39);
    expect(r.perHour).toBe(1154);
  });
  it('monthly hours are rounded to one decimal (QA #448)', () => {
    // 1 batch × 50 min a week = 3.611… h a month → 3.6; ₹15,000 ÷ 3.6 = ₹4,167.
    const r = simulate({ batches: 1, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 50 });
    expect(r.monthlyHours).toBe(3.6);
    expect(r.perHour).toBe(4154); // ₹15,000 ÷ 3.611… h: divided on unrounded hours (P137 on #475)
  });
  it('per hour divides by unrounded hours and rounds only for display, matching the prototype (P137 on #475)', () => {
    expect(simulate({ batches: 7, studentsPerBatch: 13, feePerMonth: 2350, weeklyMinutesPerBatch: 45 })).toMatchObject({ monthlyHours: 22.8, perHour: 9400 });
    expect(simulate({ batches: 1, studentsPerBatch: 10, feePerMonth: 5000, weeklyMinutesPerBatch: 1 }).perHour).toBe(692308);
  });
  it('weekly minutes per batch are capped at one week (10,080) and named when clamped (QA #448)', () => {
    const r = simulate({ batches: 1, studentsPerBatch: 1, feePerMonth: 100, weeklyMinutesPerBatch: 1e12 });
    expect(r.monthlyHours).toBe(728);
    expect(r.adjusted).toEqual(['weeklyMinutesPerBatch']);
  });
  it('is hidden (null) when hours are 0 or unknown', () => {
    expect(simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500 }).perHour).toBeNull();
    expect(simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 0 }).perHour).toBeNull();
  });
});

describe('7.06 add one batch', () => {
  it('shows the monthly difference of one more batch', () => {
    expect(simulate({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500 }).plusOneBatch).toBe(15000);
  });
  it('is not offered at the 20-batch limit', () => {
    expect(simulate({ batches: 20, studentsPerBatch: 10, feePerMonth: 1500 }).plusOneBatch).toBeNull();
  });
});

describe('7.07 current setup pre-fill', () => {
  it('batches and weekly minutes come from real data; learners and fee are labelled assumptions when unknown', () => {
    const s = currentSetup({ schedule: { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ } });
    expect(s.assumptions).toEqual({ batches: 3, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 180 });
    expect(s.source).toEqual({ batches: 'your data', studentsPerBatch: 'assumption', feePerMonth: 'assumption', weeklyMinutesPerBatch: 'your data' });
    expect(s.note).toBe('Batches and class time come from your schedule. Learners per batch and fee are assumptions you can change.');
  });
  it('uses real learner counts and batch fees when they exist', () => {
    const batches = [{ ...batch('n1', 'Jolly Phonics A'), monthly_fee_paise: 180000 }, { ...batch('n2', 'Jolly Phonics B'), monthly_fee_paise: 220000 }];
    const s = currentSetup({ schedule: { batches, sessions: neha.sessions, now: NOW, timezone: TZ }, learnersByBatch: { n1: 8, n2: 11 } });
    expect(s.assumptions).toMatchObject({ batches: 2, studentsPerBatch: 10, feePerMonth: 2000 });
    expect(s.source).toMatchObject({ studentsPerBatch: 'your data', feePerMonth: 'your data' });
    expect(s.note).toBe('Batches, class time, learners per batch and fee come from your own records.');
  });
  it('a coach with no batches starts from one assumed batch with no class time', () => {
    const s = currentSetup({ schedule: { batches: [], sessions: [], now: NOW, timezone: TZ } });
    expect(s.assumptions).toEqual({ batches: 1, studentsPerBatch: 10, feePerMonth: 1500, weeklyMinutesPerBatch: 0 });
    expect(s.source.batches).toBe('assumption');
    expect(simulate(s.assumptions).perHour).toBeNull();
  });
});

describe('footer', () => {
  it('always says it is a scenario calculation, not real income', () => {
    expect(SIM_FOOTER).toBe('Scenario calculation only. Not actual enrolments, income or profit.');
    expect(simulate({ batches: 1, studentsPerBatch: 1, feePerMonth: 0 }).footer).toBe(SIM_FOOTER);
  });
});
