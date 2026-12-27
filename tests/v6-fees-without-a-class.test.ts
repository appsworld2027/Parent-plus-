// QA-DEF-13391: Fees lists every child of the coach, also one who is in no class or owes nothing this month. Fictional data only.
import { describe, expect, it } from 'vitest';
import type { FeeContext } from '../src/fees/model';
import { feeOverview, withoutFee } from '../src/fees/summary';

const kid = (id: string, name: string, archived_at: string | null = null) => ({ id, name, archived_at }), TODAY = '2026-12-23';
const inClass = (id: string, student_id: string, over = {}) => ({ id, student_id, batch_id: 'b1', starts_on: '2026-01-05', ends_on: null, ...over });
const context = (students: unknown[], enrolments: unknown[] = [], batches: unknown[] = [{ id: 'b1', name: 'Beginners', monthly_fee_paise: 200000, archived_at: null }]) => ({ students, enrolments, batches }) as unknown as FeeContext;
const others = (c: FeeContext) => withoutFee(c, feeOverview(c, [], '2026-12', TODAY).rows, TODAY);

describe('children without a fee row', () => {
  it('names each child in no class, by name, and never one who has a row', () => {
    expect(others(context([kid('k1', 'Zubin'), kid('k2', 'Tara'), kid('k3', 'Aarav')], [inClass('e3', 'k3')]))).toEqual([{ id: 'k2', name: 'Tara', inClass: false }, { id: 'k1', name: 'Zubin', inClass: false }]);
  });
  it('a child whose class starts later is in a class; one who left, or whose class is archived, is not', () => {
    const c = context([kid('k1', 'Tara'), kid('k2', 'Uma'), kid('k3', 'Zubin')], [inClass('e1', 'k1', { starts_on: '2027-01-05' }), inClass('e2', 'k2', { ends_on: '2026-10-31' }), inClass('e3', 'k3', { batch_id: 'b2' })],
      [{ id: 'b1', name: 'Beginners', monthly_fee_paise: 200000, archived_at: null }, { id: 'b2', name: 'Old', monthly_fee_paise: 200000, archived_at: '2026-06-30T00:00:00Z' }]);
    expect(others(c).map(k => [k.name, k.inClass])).toEqual([['Tara', true], ['Uma', false], ['Zubin', false]]);
  });
  it('an archived child is not listed, and nobody means an empty list', () => { expect(others(context([kid('k1', 'Tara', '2026-06-30T00:00:00Z')]))).toEqual([]); expect(others(context([]))).toEqual([]); });
});
