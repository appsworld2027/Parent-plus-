// When Today notes that the coach was here. A welcome back is noted only once they went on from it: "Remind me later" then needs no request, so it keeps its word without a connection too (V6-STG-12, QA-DEF-13579).
import { expect, it, vi } from 'vitest';
import { createPutOff } from '../src/v6/today/putOff';
import { createVisit } from '../src/v6/today/visit';

const who = { user: 'u', academy: 'a', day: '2026-12-24' }, LAST = '2026-11-10T09:00:00Z', NOW = new Date('2026-12-24T09:00:00Z');
const make = () => { const save = vi.fn(), shared = { putOff: createPutOff(), moved: createPutOff() }; return { save, shared, today: () => createVisit({ save, ...shared }) }; };
it('an ordinary visit is noted at once; so is the first ever', () => { for (const [last, away] of [[LAST, 6], [LAST, 0], [null, null]] as const) { const m = make(); expect(m.today().open(who, last, away, NOW)).toBe(last); expect(m.save).toHaveBeenCalledExactlyOnceWith(NOW); } });
it.each([7, 40])('after %d days away nothing is noted while the welcome back stands', away => { const m = make(); expect(m.today().open(who, LAST, away, NOW)).toBe(LAST); expect(m.save).not.toHaveBeenCalled(); });
it('"Remind me later" sends nothing at all: not today again, and at the next opening or the next day it is back', () => {
  const m = make(), t = m.today(); t.open(who, LAST, 40, NOW); t.later(); t.leave(NOW); expect(m.save).not.toHaveBeenCalled();
  expect(m.today().open(who, LAST, 40, NOW)).toBeNull(); expect(m.save).not.toHaveBeenCalled();
  expect(m.today().open({ ...who, day: '2026-12-25' }, LAST, 41, NOW)).toBe(LAST); expect(make().today().open(who, LAST, 40, NOW)).toBe(LAST);
});
it('any other way on notes the visit, and Today is the usual one, also when the note is slow or lost: it is sent again', () => {
  const m = make(), t = m.today(); t.open(who, LAST, 40, NOW); t.leave(NOW); t.leave(NOW); expect(m.save).toHaveBeenCalledTimes(1);
  expect(m.today().open(who, LAST, 40, NOW)).toBeNull(); expect(m.save).toHaveBeenCalledTimes(2);
});
it('another coach or academy on this phone is not concerned', () => { const m = make(), t = m.today(); t.open(who, LAST, 40, NOW); t.later(); expect(m.today().open({ ...who, user: 'v' }, LAST, 40, NOW)).toBe(LAST); expect(m.today().open({ ...who, academy: 'b' }, LAST, 40, NOW)).toBe(LAST); });
it('leaving without a welcome back, or putting off what is not there, does nothing', () => { const m = make(), t = m.today(); t.later(); t.leave(NOW); t.open(who, LAST, 2, NOW); t.later(); t.leave(NOW); expect(m.save).toHaveBeenCalledTimes(1); expect(m.shared.putOff.has('u', 'a', who.day)).toBe(false); });
