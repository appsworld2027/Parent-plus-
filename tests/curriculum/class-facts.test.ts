// What a class is about and how old its children are: worked out, never asked (P125's ruling, 23 Dec 2026). Fictional data only.
import { describe, expect, it } from 'vitest';
import { agesOfClass, classifyExpertise, subjectOfClass, youngestInName } from '../../src/curriculum';

describe('the subject of a class', () => {
  it.each([
    ['the confirmed course wins', { confirmed: 'chess', className: 'Football U12', subjects: ['drawing'] }, 'chess', 'confirmed'],
    ['then the class name', { className: 'Cricket juniors', subjects: ['drawing'] }, 'cricket', 'class name'],
    ['a name that fits the coach’s own subject means that one', { className: 'Sketching Juniors', subjects: ['sketching'] }, 'sketching', 'class name'],
    ['and the neighbour only when it is not the coach’s', { className: 'Sketching Juniors', subjects: ['maths'] }, 'drawing', 'class name'],
    ['a name that says nothing: the main subject', { className: 'Monday batch', subjects: ['yoga', 'dance'] }, 'yoga', 'main subject'],
    ['an unknown confirmed course is not believed', { confirmed: 'parkour', className: 'Evening', subjects: ['music'] }, 'music', 'main subject'],
    ['nothing known', { subjects: [] }, 'general', 'nothing'],
    ['table tennis is not tennis, even for a tennis coach', { className: 'Table tennis club', subjects: ['tennis'] }, 'general', 'class name'],
  ])('%s', (_, facts, code, by) => { expect(subjectOfClass(facts)).toMatchObject({ code, by }); });
  it('brings the specialisation the name speaks of', () => { expect(subjectOfClass({ className: 'Kathak beginners', subjects: ['dance'] }).specialisation).toBe('kathak'); });
  it('table tennis is nobody’s keyword (asked by P289)', () => { expect(classifyExpertise('Table tennis club').code).toBe('general'); });
});

describe('the ages of a class', () => {
  it.each([
    ['Football Under 7', 4], ['U12 cricket', 9], ['U-10', 7], ['Under 14s', 11], ['8 and under', 5], ['Drawing 3-5 yrs, Mon 5 pm', 3], ['Ages 6–8', 6], ['Age: 9', 9], ['9 to 12 years', 9], ['13+ dance', 13], ['Toddlers', 3], ['Tiny tots', 3], ['LKG phonics', 3], ['Grade 4 maths', 9], ['Teens yoga', 13], ['Class 1', 6], ['5th standard maths', 10], ['10+2 maths', 16], ['Kids 4-10', 4], ['Drawing 5-8', 5], ['नर्सरी', 3], ['Drawing 4-6 pm', null],
    ['Drawing 5-6 pm', null], ['Batch 2', null], ['Mon 5 pm', null], ['Evening batch', null], ['Class of 2026', null], ['Tottenham fans', null], ['', null],
  ])('"%s" → %s', (name, youngest) => { expect(youngestInName(name)).toBe(youngest); });
  it('the name first, then the children when all ages are known, else not known', () => {
    expect(agesOfClass({ className: 'Under 7' })).toBe('3-5'); expect(agesOfClass({ className: 'Batch 1', studentAges: [7, 11] })).toBe('6-8'); expect(agesOfClass({ className: 'Batch 1', studentAges: [7, null] })).toBeUndefined(); expect(agesOfClass({ className: 'Batch 1', studentAges: [] })).toBeUndefined(); expect(agesOfClass({})).toBeUndefined();
  });
  it('a child younger than the name says decides; a child of 2 counts with the youngest', () => { expect(agesOfClass({ className: 'Ages 9-12', studentAges: [4, null] })).toBe('3-5'); expect(agesOfClass({ className: 'Under 3' })).toBe('3-5'); expect(agesOfClass({ className: 'Ages 9-12', studentAges: [2, 10] })).toBe('3-5'); });
});
