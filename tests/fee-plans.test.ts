import { describe, expect, it } from 'vitest';
import { planAmount, type FeePlan } from '../src/fees/plans';
const r = (n: number) => n * 100;
describe('flexible fee plans (FP-01..05)', () => {
  it('FP-01 monthly plan', () => expect(planAmount({ kind: 'monthly', rupees: '1500' }, {})).toEqual({ ok: true, paise: r(1500) }));
  it('FP-02 per class counts only non-cancelled classes', () =>
    expect(planAmount({ kind: 'perClass', rupees: '200' }, { classesInMonth: 9 })).toEqual({ ok: true, paise: r(1800) }));
  it('FP-02 review: per class with 0 classes is refused, not proposed as zero', () => expect(planAmount({ kind: 'perClass', rupees: '200' }, { classesInMonth: 0 }).ok).toBe(false));
  it('FP-02 per class needs the class count', () => expect(planAmount({ kind: 'perClass', rupees: '200' }, {}).ok).toBe(false));
  it('FP-03 term: remainder goes to the first month so the sum is exact', () => {
    const plan: FeePlan = { kind: 'term', rupees: '1000', months: 3 };
    const parts = [0, 1, 2].map(i => (planAmount(plan, { monthIndex: i }) as { paise: number }).paise);
    expect(parts).toEqual([33400, 33300, 33300]); expect(parts.reduce((a, b) => a + b)).toBe(r(1000));
  });
  it('FP-03 term month outside the term is refused', () => expect(planAmount({ kind: 'term', rupees: '1000', months: 3 }, { monthIndex: 3 }).ok).toBe(false));
  it('FP-04 sibling discount applies from the second child only', () => {
    const plan: FeePlan = { kind: 'monthly', rupees: '1500', siblingPercent: 10 };
    expect(planAmount(plan, { siblingNumber: 1 })).toEqual({ ok: true, paise: r(1500) });
    expect(planAmount(plan, { siblingNumber: 2 })).toEqual({ ok: true, paise: r(1350) });
  });
  it.each(['', '0', '-5', 'abc', '1e3', '1000001', '12.345'])('FP-05 rejects amount %j', amount =>
    expect(planAmount({ kind: 'monthly', rupees: amount }, {}).ok).toBe(false));
  it.each([-1, 51, 10.5, Number.NaN])('FP-05 rejects sibling discount %s', siblingPercent =>
    expect(planAmount({ kind: 'monthly', rupees: '1500', siblingPercent }, { siblingNumber: 2 }).ok).toBe(false));
  it('FP-05 a failure carries a plain message', () => { const x = planAmount({ kind: 'monthly', rupees: '-5' }, {}); expect(x.ok === false && x.message).toMatch(/amount/i); });
});
