import { describe, expect, it } from 'vitest';
import { TALK_QUESTIONS, draftFromAnswers } from '../../../../src/teachingpath/talk';
import { approvePath, emptyPath, parentView, saveDraft, validateStages } from '../../../../src/teachingpath/path';
const answers = ['We start by letting children touch the clay and roll balls.', 'Then they pinch pots and join two pieces.', 'Later each child plans and paints one piece of their own.', 'Jab bachcha khud bole "main banaunga" tab agle stage par jaate hain. Joins pieces so they stay.'];
describe('S-05 spoken answers to a draft path, hidden until approved', () => {
  it('asks exactly four questions', () => { expect(TALK_QUESTIONS).toHaveLength(4); });
  it('four answers give a valid draft that uses the coach\'s own words, including a Roman Hindi line', () => {
    const d = draftFromAnswers(answers); expect(validateStages(d.stages)).toBeNull(); expect(d.stages.length).toBe(3);
    expect(JSON.stringify(d.stages)).toContain('touch the clay'); expect(JSON.stringify(d.stages)).toContain('Jab bachcha khud bole'); expect(d.source).toMatch(/your (own )?words/i);
  });
  it('fewer than four answers, or any blank answer, is refused with the question that is missing', () => {
    expect(() => draftFromAnswers(answers.slice(0, 3))).toThrow(/all four/i); expect(() => draftFromAnswers([answers[0], '  ', answers[2], answers[3]])).toThrow(/question 2/i);
  });
  it('a long answer is cut to the line limit, never rejected', () => { const d = draftFromAnswers([ 'x '.repeat(200), ...answers.slice(1)]); expect(validateStages(d.stages)).toBeNull(); });
  it('a parent sees nothing until approval; an edit after approval makes a new version and keeps the old one for parents', () => {
    let p = saveDraft(emptyPath('b1'), draftFromAnswers(answers).stages, 'From your spoken answers'); expect(parentView(p)).toBeNull();
    p = approvePath(p, new Date('2026-12-05T10:00:00Z')); expect(parentView(p)?.version).toBe(1);
    const edited = draftFromAnswers(answers).stages.map(s => ({ ...s, name: s.name + ' (edited)' }));
    p = saveDraft(p, edited, 'Edited'); expect(parentView(p)?.version).toBe(1); p = approvePath(p, new Date('2026-12-06T10:00:00Z')); expect(parentView(p)?.version).toBe(2);
  });
  it('a promise in a spoken answer is not hidden: approval refuses it (S-06 guard)', () => {
    const d = draftFromAnswers([...answers.slice(0, 3), 'Every child will master clay by age 6.']);
    expect(() => approvePath(saveDraft(emptyPath('b1'), d.stages, 's'), new Date())).toThrow(/reads as a promise/);
  });
});
