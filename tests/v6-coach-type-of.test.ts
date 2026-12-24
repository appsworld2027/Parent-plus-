// Which of the 13 coach types a coach is (V6-R-36): worked out from their own facts, never asked. The owner's correction in Settings stands.
import { describe, expect, it } from 'vitest';
import { coachTypeOf, growthSteps, type TypeFacts } from '../src/v6/growth/coachTypeOf';

const at = (day: number, from = '16:00', minutes = 60, batch = 'b1', place = 'Home') => ({ day, from, minutes, batch, place });
const facts = (over: Partial<TypeFacts> = {}): TypeFacts => ({ kind: 'independent', stage: 7, students: 8, week: [at(0), at(2), at(4)], ...over });
const many = (n: number, over: (i: number) => object) => Array.from({ length: n }, (_, i) => ({ ...at(i % 5), ...over(i) }));

describe('the type of a coach', () => {
  it('an ordinary week is an independent coach, whose words are V6’s own', () => { expect(coachTypeOf(facts())).toBe('independent'); expect(coachTypeOf(facts({ week: [] }))).toBe('independent'); });
  it('in somebody else’s academy the role decides, whatever the week', () => {
    for (const stage of [2, 7, 12] as const) for (const students of [0, 30]) { expect(coachTypeOf(facts({ kind: 'academy_coach', stage, students }))).toBe('invited'); expect(coachTypeOf(facts({ kind: 'academy_admin', stage, students }))).toBe('academy_admin'); }
  });
  it('what the owner corrected in Settings stands; only a break of weeks comes first', () => {
    for (const kind of ['home_tutor', 'part_time', 'academy_owner'] as const) { expect(coachTypeOf(facts({ kind, students: 0 }))).toBe(kind); expect(coachTypeOf(facts({ kind, week: many(30, i => ({ minutes: 60, batch: `b${i}`, place: `p${i}` })) }))).toBe(kind); expect(coachTypeOf(facts({ kind, stage: 12 }))).toBe('returning'); }
  });
  it('no students yet, several places, many classes, a full week, a few evenings or weekends', () => {
    expect(coachTypeOf(facts({ students: 0, stage: 3 }))).toBe('new_no_students');
    expect(coachTypeOf(facts({ week: [at(1), at(3, '16:00', 60, 'b1', 'Andheri')] }))).toBe('multi_location');
    expect(coachTypeOf(facts({ week: many(20, () => ({ minutes: 60 })) }))).toBe('full_time');
    expect(coachTypeOf(facts({ week: many(5, i => ({ batch: `b${i}` })) }))).toBe('multi_batch');
    expect(coachTypeOf(facts({ week: [at(5, '10:00'), at(6, '10:00')] }))).toBe('part_time'); expect(coachTypeOf(facts({ week: [at(0, '18:30'), at(2, '19:00')] }))).toBe('part_time');
  });
  it('a place nobody wrote is not a second place', () => expect(coachTypeOf(facts({ week: [at(1), at(3, '16:00', 60, 'b1', ''), at(5, '16:00', 60, 'b1', ' home ')] }))).toBe('independent'));
  it('never says assistant: someone who only takes attendance gets none of these words (P125, P267)', () => {
    const all = (['independent', 'home_tutor', 'part_time', 'academy_owner', 'academy_coach', 'academy_admin'] as const).flatMap(kind => [2, 7, 12].flatMap(stage => [0, 5].map(students => coachTypeOf(facts({ kind, stage: stage as 2, students }))))); expect(all).not.toContain('assistant');
  });
});
describe('steps to grow that fit the week (QA-DEF-13438)', () => {
  it('no weekend batch for a coach who teaches at the weekend, no and the other two stay', () => {
    expect(growthSteps(facts().week)).toEqual(['growth.weekend-batch', 'growth.skills-workshop', 'growth.trial-session']); expect(growthSteps([at(5)])).toEqual(['growth.skills-workshop', 'growth.trial-session']); expect(growthSteps([at(6)])).not.toContain('growth.weekend-batch');
  });
});
