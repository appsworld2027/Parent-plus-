// QA-DEF-2604: the cross-academy flag is separate from a clash with my own private slot; `clash` keeps its old meaning (either).
import { describe, expect, it } from 'vitest';
import { buildWeek as build2604 } from '../src/today/myWeek';
describe('QA-DEF-2604 crossAcademy flag', () => {
  const one = { id: 'a1', name: 'Fictional Academy', timezone: 'Asia/Kolkata', batches: { b1: 'Fictional Clay' }, error: false,
    sessions: [{ id: 's1', batch_id: 'b1', starts_at: '2099-01-05T10:30:00Z', ends_at: '2099-01-05T11:30:00Z', room: 'Room 1', status: 'scheduled' as const, attendance_revision: 0 }] };
  it('own-slot overlap: clash true, crossAcademy false on both items', () => {
    const items = build2604([one], '2099-01-05', [{ id: 'p1', date: '2099-01-05', start: '16:30', end: '17:00', place: 'Fictional home visit' }]).days[0].items;
    expect(items.map(i => [i.id, i.clash, !!i.crossAcademy])).toEqual([['s1', true, false], ['p1', true, false]]);
  });
  it('two academies overlapping: crossAcademy true', () => {
    const two = { ...one, id: 'a2', name: 'Fictional Other', sessions: [{ ...one.sessions[0], id: 's2' }] };
    expect(build2604([one, two], '2099-01-05').days[0].items.every(i => i.clash && i.crossAcademy)).toBe(true);
  });
});
