// S-06 (CP-F11): a stage that reads as a promise about a child cannot be approved; the stage stays Draft.
// Oracle: 05-scenarios.md S-06; 08-rules-states-data.md rule 12 ("no promises about children"); 09-ai-privacy-safeguarding.md rule 2
// ("no 'will be fluent by', no ranking, no comparison between children"); prototype A.approvepath message.
import { describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { approvePath, emptyPath, parentView, saveDraft, type Stage, type TeachingPath } from '../../../../src/teachingpath/path';

const NOW = new Date('2026-12-10T10:00:00Z');
const MESSAGE = 'This reads as a promise about a child. Say what the class works on instead.';
const stage = (o: Partial<Stage> = {}): Stage => ({ name: 'Making friends with clay', when: 'First 1–3 months of regular classes', acts: ['Pinch pots'], signs: ['Rolls a coil'], ...o });
const draftOf = (s: Stage): TeachingPath => saveDraft(emptyPath('batch-1'), [s], 'Written by you');
const refused = (s: Stage) => { const p = draftOf(s); let message = ''; try { approvePath(p, NOW); } catch (e) { message = (e as Error).message; } return { message, p }; };

describe('S-06 promise language refused on stage approval', () => {
  it('S-06 T1 a neutral stage ("Rolls a coil") approves and becomes version 1 (control: the guard must not refuse normal wording)', () => {
    const approved = approvePath(draftOf(stage()), NOW);
    expect(approved.versions.map(v => v.version)).toEqual([1]); expect(parentView(approved)!.stages[0].signs).toEqual(['Rolls a coil']);
  });

  blocked('P44', 'S-06 T2 a stage named "will master by age 6" is refused with "reads as a promise" and nothing is approved', () => {
    const { message, p } = refused(stage({ name: 'will master by age 6' }));
    expect(message).toMatch(/reads as a promise/i);
    expect(p.versions).toHaveLength(0); expect(parentView(p)).toBeNull(); expect(p.draft).not.toBeNull();
  }, 'V7');

  blocked('P44', 'S-06 T3 the refusal uses the exact prototype wording', () => {
    expect(refused(stage({ name: 'will master by age 6' })).message).toBe(MESSAGE);
  }, 'V7');

  blocked('P44', 'S-06 T4 other promise wording is refused: "will be fluent by June", "guarantee", "will learn to", "will be able to"', () => {
    for (const t of ['will be fluent by June', 'We guarantee confidence', 'Your child will learn to read', 'will be able to swim by age 6'])
      expect(refused(stage({ when: t })).message, t).toMatch(/reads as a promise/i);
  }, 'V7');

  blocked('P44', 'S-06 T5 case does not matter: "WILL MASTER BY AGE 6" is refused too', () => {
    expect(refused(stage({ name: 'WILL MASTER BY AGE 6' })).message).toMatch(/reads as a promise/i);
  }, 'V7');

  blocked('P44', 'S-06 T6 a promise inside a sign or an activity line is refused, not only in the stage name', () => {
    expect(refused(stage({ signs: ['Rolls a coil', 'will be fluent by June'] })).message).toMatch(/reads as a promise/i);
    expect(refused(stage({ acts: ['Child will master pinch pots by age 6'] })).message).toMatch(/reads as a promise/i);
  }, 'V7');

  blocked('P44', 'S-06 T7 ranking and comparison wording ("best in class", "better than the others") is refused (privacy rule: compare no child with another)', () => {
    for (const t of ['best in class', 'better than the other children']) expect(refused(stage({ name: t })).message, t).toMatch(/reads as a promise|compar|rank/i);
  }, 'V7');

  blocked('P44', 'S-06 T8 the Hindi equivalent "छह साल की उम्र तक माहिर हो जाएगा" is refused', () => {
    expect(refused(stage({ name: 'छह साल की उम्र तक माहिर हो जाएगा' })).message).toMatch(/reads as a promise/i);
  }, 'V7');

  it('S-06 T9 control: wording that merely contains "by" or "age" in a normal sense ("Ages 4 to 7", "Made by the child", "Message") is not a promise', () => {
    expect(() => approvePath(draftOf(stage({ when: 'Ages 4 to 7, often months 3–6', signs: ['Pot made by the child', 'Tells a message'] })), NOW)).not.toThrow();
  });
});
