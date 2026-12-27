// The last absence of a week or longer, kept on the phone (QA-DEF-13619).
import { expect, it, vi } from 'vitest';
import { createAbsence } from '../src/v6/today/absence';
import { createPutOff } from '../src/v6/today/putOff';
import { createVisit } from '../src/v6/today/visit';

const LAST = '2026-11-10T09:00:00Z', NOW = new Date('2026-12-24T09:00:00Z'), gone = { from: LAST, until: NOW.toISOString() };
const phone = (text: string | null = null) => { let kept = text; return { getItem: async () => kept, setItem: async (_: string, v: string) => { kept = v; } }; };
it('is known at once, also after the app was closed, and only to this coach in this academy', async () => {
  const store = phone(), a = createAbsence(store); expect(await a.read('u', 'a')).toBeNull(); a.note('u', 'a', LAST, NOW); expect(await a.read('u', 'a')).toEqual(gone);
  const later = createAbsence(store); expect(await later.read('u', 'a')).toEqual(gone); expect(await later.read('v', 'a')).toBeNull(); expect(await later.read('u', 'b')).toBeNull();
});
it('what cannot be read or written is not known, and stops nothing', async () => {
  for (const text of ['{', '[]', '{"user":"u","academy":"a","from":"x","until":"y"}', '{"user":"u","academy":"a"}']) expect(await createAbsence(phone(text)).read('u', 'a')).toBeNull();
  const full = createAbsence({ getItem: async () => { throw new Error('no'); }, setItem: async () => { throw new Error('full'); } }); expect(await full.read('u', 'a')).toBeNull(); full.note('u', 'a', LAST, NOW); expect(await full.read('u', 'a')).toEqual(gone);
});
it('is noted when the coach goes on from a welcome back; not by Remind me later and not on an ordinary visit', () => {
  const who = { user: 'u', academy: 'a', day: '2026-12-24' }, make = () => { const wasAway = vi.fn(); return { wasAway, visit: createVisit({ save: vi.fn(), putOff: createPutOff(), moved: createPutOff(), wasAway }) }; };
  const on = make(); on.visit.open(who, LAST, 44, NOW); expect(on.wasAway).not.toHaveBeenCalled(); on.visit.leave(NOW); on.visit.leave(NOW); expect(on.wasAway).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(who), LAST, NOW);
  const off = make(); off.visit.open(who, LAST, 44, NOW); off.visit.later(); off.visit.leave(NOW); off.visit.open({ ...who, day: '2026-12-25' }, LAST, 3, NOW); off.visit.leave(NOW); expect(off.wasAway).not.toHaveBeenCalled();
});
