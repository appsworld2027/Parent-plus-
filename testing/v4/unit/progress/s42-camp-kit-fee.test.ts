import { describe, expect, it } from 'vitest';
import { createWorkshop, enrol, invoiceLines, cancelWorkshop, totalDue, type Workshop } from '../../../../src/workshops/model';
const base = (over: Partial<Workshop> = {}) => createWorkshop({ id: 'w1', title: 'Summer clay camp', startsOn: '2026-12-20', endsOn: '2026-12-24', capacity: 10, feePaise: 200000, kitFeePaise: 30000, ...over });
describe('S-42 camp with kit fee as separate lines; cancel notifies', () => {
  it('capacity, fee and kit appear as separate invoice lines', () => {
    const w = enrol(base(), { childId: 'c1', kit: true }); const lines = invoiceLines(w, 'c1');
    expect(lines).toEqual([{ label: 'Summer clay camp: fee', paise: 200000 }, { label: 'Summer clay camp: kit', paise: 30000 }]); expect(totalDue(lines)).toBe(230000);
  });
  it('kit is optional: no kit means no kit line', () => { const w = enrol(base(), { childId: 'c1', kit: false }); expect(invoiceLines(w, 'c1')).toHaveLength(1); });
  it('a workshop with no kit fee never shows a kit line even if asked for', () => { const w = enrol(base({ kitFeePaise: 0 }), { childId: 'c1', kit: true }); expect(invoiceLines(w, 'c1')).toHaveLength(1); });
  it('capacity 10: the 11th is refused, a duplicate child is refused', () => {
    let w = base(); for (let i = 0; i < 10; i++) w = enrol(w, { childId: 'c' + i, kit: false });
    expect(() => enrol(w, { childId: 'c11', kit: false })).toThrow(/full/i); expect(() => enrol(base(), { childId: 'x', kit: false }) && enrol(enrol(base(), { childId: 'x', kit: false }), { childId: 'x', kit: false })).toThrow(/already/i);
  });
  it('bad input: negative or fractional fees, zero capacity, end before start', () => {
    expect(() => base({ feePaise: -1 })).toThrow(); expect(() => base({ kitFeePaise: 1.5 })).toThrow(); expect(() => base({ capacity: 0 })).toThrow(); expect(() => base({ endsOn: '2026-12-01' })).toThrow();
  });
  it('cancel notifies each enrolled family in app only, no automatic refund, content-free record', () => {
    let w = enrol(enrol(base(), { childId: 'c1', kit: true }), { childId: 'c2', kit: false });
    const r = cancelWorkshop(w, 'coach1', '2026-12-10T09:00:00Z'); expect(r.workshop.status).toBe('cancelled');
    expect(r.notices.map(n => n.childId).sort()).toEqual(['c1', 'c2']); expect(r.notices.every(n => n.kind === 'announcement' && n.state === 'sent')).toBe(true);
    expect(JSON.stringify(r.notices)).not.toMatch(/clay|camp|kit|refund/i); expect(r.refunds).toEqual([{ childId: 'c1', paise: 230000, status: 'review' }, { childId: 'c2', paise: 200000, status: 'review' }]);
    expect(() => enrol(r.workshop, { childId: 'c3', kit: false })).toThrow(/cancelled/i); expect(() => cancelWorkshop(r.workshop, 'coach1', '2026-12-11T09:00:00Z')).toThrow(/already/i);
  });
});
