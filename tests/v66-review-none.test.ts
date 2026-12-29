// P366, finding 2: why the class review has no class to open. "Add a class first" only to a coach without one; a class that has not begun has nothing to review (V6.6-CHG-51).
import { describe, expect, it } from 'vitest';
import { whyNone } from '../src/v6/review/none';

const owner = { manages: true, teaches: true }, coach = { manages: false, teaches: true }, admin = { manages: false, teaches: false };
const live = { archived_at: null }, gone = { archived_at: '2026-12-01T00:00:00Z' };
describe('no class to review', () => {
  it('a coach without a class adds one', () => { expect(whyNone([], false, owner)).toEqual({ title: 'rev.no-class', write: false }); expect(whyNone([gone], false, owner).title).toBe('rev.no-class'); });
  it('who may not add one is told who does', () => { expect(whyNone([], false, coach).title).toBe('a_assigned.none-yet'); expect(whyNone([], false, admin).title).toBe('a_assigned.owner-adds'); });
  it('a class is there and none has begun: said so, and writing is offered', () => { expect(whyNone([live], false, owner)).toEqual({ title: 'rev.none-begun', line: 'rev.once-started', write: true }); expect(whyNone([live], false, coach).write).toBe(true); });
  it('a class that was asked for and is gone is not "none yet"', () => { expect(whyNone([live], true, owner)).toEqual({ title: 'class.not-here', line: 'class.not-here-message', write: false }); });
});
