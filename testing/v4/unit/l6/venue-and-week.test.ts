// V6 lane L6: S-36 hall rental ends soon, S-16 private lesson clash / venue travel. Expectations from scenario specs, not from the builder.
import { describe, expect, it } from 'vitest';
import { rentalWarning } from '../../../../src/provider/venueWarnings';
// G6 F4 (P118): BR-07 targets what My Week really uses (src/today/myWeek.ts -> src/classes/weekClash.ts), not the retired copy in venueWarnings.
import { weekWarningTexts, type WeekEvent } from '../../../../src/classes/weekClash';
const today = '2026-12-05'; const plus = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
describe('S-36 hall rental ends within 45 days warns', () => {
  it('S-36 +44 and +45 days warn, +46 does not', () => { expect(rentalWarning(plus(44), today).level).toBe('soon'); expect(rentalWarning(plus(45), today).level).toBe('soon'); expect(rentalWarning(plus(46), today).level).toBe('none'); expect(rentalWarning(plus(46), today).text).toBe(''); });
  it('S-36 today and tomorrow have their own wording', () => { expect(rentalWarning(today, today).text).toMatch(/ends today/); expect(rentalWarning(plus(1), today).text).toMatch(/in 1 day\b/); });
  it('S-36 a past end date says the rental has ended', () => { expect(rentalWarning(plus(-1), today)).toMatchObject({ level: 'ended' }); expect(rentalWarning(plus(-9), today).text).toMatch(/9 days ago/); });
  it('S-36 no end date, blank or malformed gives no warning and no crash', () => { for (const v of [null, undefined, '', 'soon', '2026-13']) expect(rentalWarning(v as string, today).level).toBe('none'); expect(rentalWarning(plus(3), 'bad').level).toBe('none'); });
  it('S-36 two venues are judged on their own end dates', () => { expect([plus(10), plus(90)].map(d => rentalWarning(d, today).level)).toEqual(['soon', 'none']); });
});
const ev = (id: string, o: Partial<WeekEvent>): WeekEvent => ({ id, academy: 'Fictional Studio', venue: 'Hall A', startsAt: '2026-12-05T11:30:00Z', endsAt: '2026-12-05T12:30:00Z', kind: 'batch', ...o });
const after = (gap: number, o: Partial<WeekEvent> = {}) => ev('c', { venue: 'Hall B', startsAt: new Date(Date.parse('2026-12-05T12:30:00Z') + gap * 60_000).toISOString(), endsAt: new Date(Date.parse('2026-12-05T12:30:00Z') + (gap + 60) * 60_000).toISOString(), ...o });
const SAFE = /^(Clash: overlaps [^.]+\.|Only \d+ minutes to reach the next place\.)$/;
describe('S-16 private lesson clash and venue travel (My Week source: weekClash)', () => {
  it('S-16 a private lesson inside a Saturday batch is a clash on both items', () => {
    const w = weekWarningTexts([ev('b', {}), ev('p', { kind: 'private', academy: 'Private', venue: 'Home', startsAt: '2026-12-05T12:00:00Z', endsAt: '2026-12-05T13:00:00Z' })]);
    expect([...w.keys()].sort()).toEqual(['b', 'p']); expect(w.get('p')).toBe('Clash: overlaps Hall A.'); expect(w.get('b')).toBe('Clash: overlaps Home.');
  });
  it('S-16 two venues 20 minutes apart warn; exactly 30 does not; 29 does', () => {
    const at = (gap: number) => weekWarningTexts([ev('a', {}), after(gap)]);
    expect(at(20).get('c')).toBe('Only 20 minutes to reach the next place.'); expect(at(20).has('a')).toBe(false);
    expect(at(29).size).toBe(1); expect(at(30).size).toBe(0); expect(at(45).size).toBe(0);
  });
  it('S-16 the same venue never warns, whatever the gap', () => {
    expect(weekWarningTexts([ev('a', {}), after(5, { venue: ' hall a ' })]).size).toBe(0);
  });
  it('S-16 all-day and cancelled events are ignored; an unknown venue invents no warning', () => {
    expect(weekWarningTexts([ev('a', {}), ev('x', { allDay: true }), ev('y', { cancelled: true })]).size).toBe(0);
    expect(weekWarningTexts([ev('a', {}), after(5, { venue: '' })]).size).toBe(0);
  });
  it('S-16 the warning text never carries a child, fee or note: place names and minutes only', () => {
    const w = weekWarningTexts([ev('a', { academy: 'Studio One' }), ev('p', { academy: 'Private', kind: 'private', venue: 'Home', startsAt: '2026-12-05T12:00:00Z', endsAt: '2026-12-05T13:00:00Z' }), after(10, { id: 'z', startsAt: '2026-12-05T13:10:00Z', endsAt: '2026-12-05T14:00:00Z' })]);
    expect(w.size).toBeGreaterThan(0); for (const t of w.values()) expect(t).toMatch(SAFE);
  });
  it('S-16 events far apart or in a different order are handled; bad times are skipped', () => {
    expect(weekWarningTexts([ev('late', { startsAt: '2026-12-09T11:00:00Z', endsAt: '2026-12-09T12:00:00Z' }), ev('a', {}), ev('bad', { startsAt: 'x', endsAt: 'y' })]).size).toBe(0);
    expect(weekWarningTexts([after(20), ev('a', {})]).get('c')).toBe('Only 20 minutes to reach the next place.');
  });
});
