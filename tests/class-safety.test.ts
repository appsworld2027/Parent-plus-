import { describe, expect, it } from 'vitest';
import { safetyLines } from '../src/safety/lines';
const kids = [{ id: 'a', name: 'Aarav' }, { id: 'b', name: 'Bela' }, { id: 'c', name: 'Chirag' }];
describe('class safety card rules (slice A)', () => {
  it('SC-01 lists only children in this class who have a note, in roster order', () => {
    expect(safetyLines(kids, [{ student_id: 'c', note: 'Asthma' }, { student_id: 'a', note: 'Peanut allergy' }, { student_id: 'z', note: 'Not in class' }])).toEqual([{ name: 'Aarav', note: 'Peanut allergy' }, { name: 'Chirag', note: 'Asthma' }]);
  });
  it('SC-02 blank notes and no notes show nothing', () => { expect(safetyLines(kids, [{ student_id: 'a', note: '  ' }])).toEqual([]); expect(safetyLines(kids, [])).toEqual([]); });
});
