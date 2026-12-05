import { describe, expect, it } from 'vitest';
import { monthlyReport } from '../../../../src/reports/monthlyReport';
import { approveCard, cardStatus, draftCard, parentCardText, type CardFacts } from '../../../../src/reports/childCard';
const tz = 'Asia/Kolkata', now = new Date('2026-12-05T10:00:00Z');
const facts = (over: Partial<CardFacts> = {}): CardFacts => ({ marks: [], notes: [{ recorded_at: '2026-11-12T08:00:00Z', note: 'Rolled a coil and joined two pieces.' }], others: [], ...over });
const make = (f: CardFacts, next?: string) => draftCard(monthlyReport('Fictional Academy', 'Asha', '2026-11', tz, f.marks, f.notes, next, f.others), f, '2026-11', 'asha');
describe('S-27 monthly card: thin month, approval withdrawn on change', () => {
  it('a thin month says little was noted and implies nothing (no label, rank, promise)', () => {
    const c = make(facts()); expect(c.report.thin).toBe(true); expect(c.report.text).toMatch(/not much was recorded/i);
    expect(c.report.text).not.toMatch(/behind|ahead|delay|weak|struggl|concern|worry|diagnos/i);
  });
  it('zero observations: nothing to approve', () => { const c = make(facts({ notes: [] })); expect(c.report.empty).toBe(true); expect(() => approveCard(c, facts({ notes: [] }), now)).toThrow(/nothing to approve/i); });
  it('parent sees the card only after approval', () => {
    const f = facts(), c = make(f); expect(cardStatus(c, f)).toBe('draft'); expect(parentCardText(c, f)).toBeNull();
    const a = approveCard(c, f, now); expect(cardStatus(a, f)).toBe('approved'); expect(parentCardText(a, f)).toBe(c.report.text);
  });
  it('one more attendance edit after approval withdraws it; parent sees nothing until a recheck', () => {
    const f = facts(), a = approveCard(make(f), f, now);
    const changed = facts({ marks: [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }] });
    expect(cardStatus(a, changed)).toBe('withdrawn'); expect(parentCardText(a, changed)).toBeNull();
    expect(() => approveCard(a, changed, now)).toThrow(/recheck/i);
    const again = approveCard(make(changed), changed, now, { rechecked: true }); expect(cardStatus(again, changed)).toBe('approved');
  });
  it('an edited note also withdraws; the same records in a different order do not', () => {
    const f = facts({ marks: [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }, { status: 'late', starts_at: '2026-11-10T12:00:00Z' }] }), a = approveCard(make(f), f, now);
    expect(cardStatus(a, { ...f, marks: [...f.marks].reverse() })).toBe('approved');
    expect(cardStatus(a, { ...f, notes: [{ ...f.notes[0], note: 'Edited.' }] })).toBe('withdrawn');
  });
  it('promise wording in a note or the next line refuses approval', () => {
    const f = facts({ notes: [{ recorded_at: '2026-11-12T08:00:00Z', note: 'She will master pinch pots by age 6.' }] });
    expect(() => approveCard(make(f), f, now)).toThrow(/reads as a promise/);
  });
});
