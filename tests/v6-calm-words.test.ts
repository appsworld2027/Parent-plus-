// The home tutor reads no business language (QA-DEF-13437), and the coach without students is shown the way to the first one (QA-DEF-13436). Both are words of the library, in V6's own places.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createLibrary } from '../src/library';
import { COACH_TYPE_IDS, coachTypeErrors, type CoachTypeEntry } from '../src/curriculum';
import { nextStep } from '../src/v6/coachType';
import { calmly, CALM } from '../src/v6/growth/calm';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }), entry = (type: string) => JSON.parse(readFileSync(`src/library/data/coach-types/${type}.en.json`, 'utf8')) as CoachTypeEntry;
describe('Growth of a home tutor', () => {
  it('no line speaks of business, marketing or expansion', () => { for (const key of Object.keys(CALM) as (keyof typeof CALM)[]) { const own = lib.text(calmly('home_tutor', key)); expect(own, key).not.toMatch(/business|market|expan|simulat|revenue/i); expect(own).not.toBe(lib.text(key)); } });
  it('everyone else, and a coach whose type is not known, reads V6’s words', () => { for (const type of [...COACH_TYPE_IDS.filter(x => x !== 'home_tutor'), null]) for (const key of Object.keys(CALM) as (keyof typeof CALM)[]) expect(calmly(type, key)).toBe(key); });
  it('a picture before the words stays the same', () => { for (const [key, own] of Object.entries(CALM)) expect(lib.text(own).match(/^\P{L}+/u)?.[0] ?? '').toBe(lib.text(key as keyof typeof CALM).match(/^\P{L}+/u)?.[0] ?? ''); });
});
describe('a new coach with a class and a course, and no students', () => {
  const can = { owns: true, grows: true, hasClasses: true, session: 's1' };
  it('the next step opens their page, to show families, and says when to add the children', () => {
    const e = entry('new_no_students'), step = nextStep(e, 6, can)!; expect(coachTypeErrors(e)).toEqual([]); expect(step.to).toBe('page'); expect(`${step.title} ${step.text}`).toMatch(/first student/i); expect(step.text).toMatch(/share/i); expect(step.text).toMatch(/add/i);
  });
  it('nobody else’s step changes', () => { for (const type of ['independent', 'home_tutor', 'part_time']) expect(nextStep(entry(type), 6, can)?.to, type).toBe('addstudents'); });
});
