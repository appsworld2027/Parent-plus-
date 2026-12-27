// QA-DEF-13540, V6-R-26, AGENTS.md A8: an ordinary question goes through although a child is called Will or May. The database answers the same: names-question-db.test.ts. Fictional names only.
import { describe, expect, it } from 'vitest';
import { mayNameAChild, namesAChild, namesIn, type ChildName } from '../src/shared/childNames';
import { CAN_AND_DO, OPENERS, ORDINARY_OPENINGS, STILL_A_CHILD } from './names-question-cases';
const NAMES = [...OPENERS, 'Rohan Roy'], here: ChildName[] = NAMES, left: ChildName[] = NAMES.map(name => ({ name, left: true })), long: ChildName[] = ['Will Roy', 'May Lobo', { name: 'Will Rao', left: true }];
describe('Will and May at the start of a sentence', () => {
  it.each(ORDINARY_OPENINGS)('ordinary: %s', text => { for (const names of [here, left, long]) { expect(namesIn(text, names)).toEqual({ certain: false, ask: [] }); expect(namesAChild(text, names)).toBe(false); expect(namesIn(text, names, 'Mira')).toEqual({ certain: false, ask: [] }); } });
  it.each(STILL_A_CHILD)('still a child: %s', text => { for (const names of [here, left]) { expect(namesIn(text, names).certain).toBe(true); expect(namesAChild(text, names)).toBe(true); expect(namesIn(text, names, 'Mira').certain).toBe(true); } });
  it('Can and Do stay names, as before', () => { for (const text of CAN_AND_DO) for (const left of [true, false]) expect(namesIn(text, [{ name: 'Can', left }, { name: 'Do', left }]).certain, text).toBe(true); });
  it('any other child in such a question is still found', () => { for (const text of ['Will Rohan bring crayons?', 'Will you bring Rohan?', 'May we start with Rohan?', 'Will you help rohan?']) expect(mayNameAChild(text, ['Rohan']), text).toBe(true); });
  it('the word shown to the coach is the one that names the child', () => { expect(namesIn('Will you bring crayons? May sang well', ['Will', 'May']).word).toBe('May'); });
});
