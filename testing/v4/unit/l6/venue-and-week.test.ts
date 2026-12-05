// V6 lane L6: S-36 hall rental ends soon, S-16 private lesson clash / venue travel. Expectations from scenario specs, not from the builder.
import { describe, expect, it } from 'vitest';
import { rentalWarning, weekWarnings, type WeekEvent } from '../../../../src/provider/venueWarnings';
const today = '2026-12-05'; const plus = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
describe('S-36 hall rental ends within 45 days warns', () => {
  it('S-36 +44 and +45 days warn, +46 does not', () => { expect(rentalWarning(plus(44), today).level).toBe('soon'); expect(rentalWarning(plus(45), today).level).toBe('soon'); expect(rentalWarning(plus(46), today).level).toBe('none'); expect(rentalWarning(plus(46), today).text).toBe(''); });
  it('S-36 today and tomorrow have their own wording', () => { expect(rentalWarning(today, today).text).toMatch(/ends today/); expect(rentalWarning(plus(1), today).text).toMatch(/in 1 day\b/); });
  it('S-36 a past end date says the rental has ended', () => { expect(rentalWarning(plus(-1), today)).toMatchObject({ level: 'ended' }); expect(rentalWarning(plus(-9), today).text).toMatch(/9 days ago/); });
  it('S-36 no end date, blank or malformed gives no warning and no crash', () => { for (const v of [null, undefined, '', 'soon', '2026-13']) expect(rentalWarning(v as string, today).level).toBe('none'); expect(rentalWarning(plus(3), 'bad').level).toBe('none'); });
  it('S-36 two venues are judged on their own end dates', () => { expect([plus(10), plus(90)].map(d => rentalWarning(d, today).level)).toEqual(['soon', 'none']); });
});
const ev = (id: string, o: Partial<WeekEvent>): WeekEvent => ({ id, academy: 'Fictional Studio', venue: 'Hall A', startsAt: '2026-12-05T11:30:00Z', endsAt: '2026-12-05T12:30:00Z', kind: 'batch', ...o });
describe('S-16 private lesson clash and venue travel', () => {
  it('S-16 a private lesson inside a Saturday batch is a clash', () => { const w = weekWarnings([ev('b', {}), ev('p', { kind: 'private', startsAt: '2026-12-05T12:00:00Z', endsAt: '2026-12-05T13:00:00Z' })]); expect(w).toHaveLength(1); expect(w[0]).toMatchObject({ kind: 'clash', ids: ['b', 'p'] }); });
  it('S-16 two venues 20 minutes apart warn; exactly 30 does not; 29 does', () => {
    const at = (gap: number) => weekWarnings([ev('a', {}), ev('c', { venue: 'Hall B', startsAt: new Date(Date.parse('2026-12-05T12:30:00Z') + gap * 60_000).toISOString(), endsAt: new Date(Date.parse('2026-12-05T12:30:00Z') + (gap + 60) * 60_000).toISOString() })]);
    expect(at(20)).toMatchObject([{ kind: 'travel' }]); expect(at(29)).toHaveLength(1); expect(at(30)).toHaveLength(0); expect(at(45)).toHaveLength(0);
  });
  it('S-16 a known longer travel time raises the bar; the same venue never warns', () => {
    const e = [ev('a', {}), ev('c', { venue: 'Hall B', startsAt: '2026-12-05T13:15:00Z', endsAt: '2026-12-05T14:00:00Z' })];
    expect(weekWarnings(e)).toHaveLength(0); expect(weekWarnings(e, () => 50)).toHaveLength(1);
    expect(weekWarnings([ev('a', {}), ev('c', { startsAt: '2026-12-05T12:35:00Z', endsAt: '2026-12-05T13:00:00Z' })])).toHaveLength(0);
  });
  it('S-16 all-day and cancelled events are ignored; an unknown venue invents no warning', () => {
    expect(weekWarnings([ev('a', {}), ev('x', { allDay: true }), ev('y', { cancelled: true })])).toHaveLength(0);
    expect(weekWarnings([ev('a', {}), ev('c', { venue: '', startsAt: '2026-12-05T12:35:00Z', endsAt: '2026-12-05T13:00:00Z' })])).toHaveLength(0);
  });
  it('S-16 the warning text never carries a child or note: academy label, time, venue only', () => {
    const w = weekWarnings([ev('a', { academy: 'Studio One' }), ev('p', { academy: 'Studio Two', kind: 'private', startsAt: '2026-12-05T12:00:00Z', endsAt: '2026-12-05T13:00:00Z' })], () => null, 'Asia/Kolkata');
    expect(w[0].text).toBe('Clash at 17:30: Studio One and Studio Two overlap.');
  });
  it('S-16 events far apart or in a different order are handled; bad times are skipped', () => {
    expect(weekWarnings([ev('late', { startsAt: '2026-12-09T11:00:00Z', endsAt: '2026-12-09T12:00:00Z' }), ev('a', {}), ev('bad', { startsAt: 'x', endsAt: 'y' })])).toHaveLength(0);
  });
});
