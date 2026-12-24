// DEF-B5: a child card must never carry another child's name, and promise wording is flagged (CC-14..20).
import { describe, expect, it } from 'vitest';
import { flagged, mentionsOtherChild, monthlyReport } from '../src/reports/monthlyReport';
const tz = 'Asia/Kolkata';
const att = [3, 10].map(d => ({ status: 'present', starts_at: `2026-11-${String(d).padStart(2, '0')}T12:00:00Z` }));
const n = (d: number, note: string) => ({ recorded_at: `2026-11-${String(d).padStart(2, '0')}T08:00:00Z`, note });
const others = ['Fictional Tara Rao', 'Arjun'];
const rep = (notes: ReturnType<typeof n>[], next?: string) => monthlyReport('A', 'Fictional Ria Shah', '2026-11', tz, att, notes, next, others);
describe('child card another-child name check', () => {
  it('CC-14 mentionsOtherChild matches a first or full name as a whole word, any case, never the child itself', () => {
    expect(mentionsOtherChild('Played with tara today', others, 'Fictional Ria Shah')).toBe(true);
    expect(mentionsOtherChild('Shared clay with ARJUN.', others, 'Fictional Ria Shah')).toBe(true);
    // Was free until 24 Dec 2026. This card cannot ask the coach, so a word that begins with a name counts as one, as in the database (P125 on QA-DEF-13580, 05-DECISIONS.md section 18).
    expect(mentionsOtherChild('Arjunan was absent', others, 'Fictional Ria Shah')).toBe(true); expect(mentionsOtherChild('We rolled coils', others, 'Fictional Ria Shah')).toBe(false);
    expect(mentionsOtherChild('Ria rolled a coil', others, 'Fictional Ria Shah')).toBe(false);
    expect(mentionsOtherChild('Tara', ['Tara'], 'Tara Rao')).toBe(false);
  });
  it('CC-15 a note naming another child is left out of the family text and counted', () => {
    const r = rep([n(5, 'Helped Tara with the glaze'), n(6, 'Rolled a coil')]);
    expect(r.text).not.toContain('Tara'); expect(r.text).toContain('Rolled a coil'); expect(r.namedNotes).toBe(1);
  });
  it('CC-16 a Next line naming another child is blocked', () => {
    const r = rep([n(6, 'Rolled a coil')], 'Pair with Arjun on pinch pots'); expect(r.text).not.toContain('Arjun'); expect(r.nextBlocked).toMatch(/another child/i);
  });
  it('CC-17 no other names given: nothing changes (empty roster)', () => {
    const r = monthlyReport('A', 'Ria', '2026-11', tz, att, [n(5, 'Helped Tara')], undefined, []); expect(r.namedNotes).toBe(0); expect(r.text).toContain('Helped Tara');
  });
  it('CC-18 when every note names another child, the month is thin but still honest', () => {
    const r = rep([n(5, 'With Tara today')]); expect(r.notes).toEqual([]); expect(r.namedNotes).toBe(1); expect(r.text).not.toContain('Tara');
  });
});
describe('child card promise wording', () => {
  for (const t of ['She will master wheel throwing', 'We guarantee a finished piece', 'Promise to be ready by age 8', 'Fluent in 3 months', 'will be able to perform'])
    it(`CC-19 flags "${t}"`, () => expect(flagged(t)).toBe(true));
  for (const t of ['Often months 3-6', 'Tried the wheel for the first time', 'Practising coils this month'])
    it(`CC-20 keeps "${t}"`, () => expect(flagged(t)).toBe(false));
});
