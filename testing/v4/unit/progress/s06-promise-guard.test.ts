import { describe, expect, it } from 'vitest';
import { approvePath, emptyPath, saveDraft, parentView, promiseIn, type Stage } from '../../../../src/teachingpath/path';
const stage = (over: Partial<Stage>): Stage => ({ name: 'Rolls a coil', when: 'Often months 1-3', acts: ['Roll and press'], signs: ['Touches clay'], ...over });
const tryApprove = (s: Stage) => approvePath(saveDraft(emptyPath('b1'), [s], 'Written by you'), new Date('2026-12-05T10:00:00Z'));
describe('S-06 promise language refused on stage approval', () => {
  it.each(['will master by age 6', 'will be fluent by June', 'best in class', 'WILL MASTER clay', 'Guaranteed to read', 'छह साल तक पक्का सीख जाएगा', 'Jab tak 6 saal ka hoga, zaroor seekh jayega'])('refuses stage name %s', (t) => {
    expect(() => tryApprove(stage({ name: t }))).toThrow(/reads as a promise/);
  });
  it('refuses a promise inside a sign or an activity line, and says where', () => {
    expect(() => tryApprove(stage({ signs: ['Will master joining by age 6'] }))).toThrow(/Stage 1.*reads as a promise/);
    expect(() => tryApprove(stage({ acts: ['Child will be fluent by June'] }))).toThrow(/reads as a promise/);
  });
  it('refused stage stays a draft and parents see nothing', () => {
    const p = saveDraft(emptyPath('b1'), [stage({ name: 'will master by age 6' })], 's');
    expect(() => approvePath(p, new Date())).toThrow(); expect(p.draft).not.toBeNull(); expect(p.versions).toHaveLength(0); expect(parentView(p)).toBeNull();
  });
  it('neutral wording approves', () => {
    const p = tryApprove(stage({})); expect(p.versions).toHaveLength(1); expect(promiseIn(['Rolls a coil', 'Joins pieces so they stay'])).toBeNull();
  });
  it('the guard cannot be bypassed by a direct call (promiseIn is the same check approvePath uses)', () => {
    expect(promiseIn(['will master by age 6'])).toBe('will master by age 6');
  });
});
