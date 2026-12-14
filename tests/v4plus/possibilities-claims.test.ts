// Honest-copy guard follow-ups from QA on #448 (P126, PRD P3/P4; requirements 6.02–6.09). Shared claim list in
// src/curriculum/claims.ts (L7's pack copy guard imports it too); copyClaimError backs numbers by unit, never by coincidence.
// Fictional data only.
import { describe, expect, it } from 'vitest';
import { claimError, getPack, PACKS } from '../../src/curriculum';
import { copyClaimError, freeWindows, opportunities, packCopyErrors } from '../../src/possibilities';
import { ananya, NOW, TZ } from './fixtures';

const windows = freeWindows({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
const drawing = getPack('drawing');

describe('claimError: counts of people and demand or sales claims (shared list)', () => {
  it.each([
    'Twelve parents keen', 'Thirteen families', 'Twelv families', 'XII families', 'Scores of parents', 'Hundreds of families',
    'A lot of parents', 'A few families', 'Numerous learners', 'Countless kids', 'Most parents', 'Dozens of children',
    'Join the waitlist', 'Waiting list open', 'Sold out last term', 'Fully booked', 'Parents love it', 'Bestseller course',
    'Top rated class', 'Limited seats', 'Fills fast', 'In high demand', 'Most popular programme', 'Families asked for this',
    'Parents want this', 'Popular with parents',
    // QA round 1 on #460
    'a handful of parents', 'every parent', 'all the families', 'half the parents', 'some parents', 'majority of parents',
    'a couple of families', 'heaps of kids', 'Children love it', 'kids adore it', 'Parents rave about it', 'Parents recommend it',
    'Trusted by parents', 'award-winning classes', 'certified best', 'best coach in town', 'last few seats', 'only two spots',
    'Only a few left', 'Almost full', 'Selling fast', 'book now', 'Enrol now', 'Last chance', 'Limited time', 'trending',
    'viral class', 'five-star sessions', '★★★★★', 'Popular demand', 'Huge demand', 'Proven results', 'xii families',
  ])('blocks "%s"', text => expect(claimError(text)).not.toBeNull());
  it.each([
    'Children want to move', 'Keen learners club', 'Popular games like tag', 'Parent-child painting session',
    'You teach drawing.', 'Goes well with gymnastics', 'A format that suits drawing', 'Individual portfolio guidance',
  ])('allows honest wording "%s"', text => expect(claimError(text)).toBeNull());
});

describe('copyClaimError: numbers are backed only by a fact with the same unit', () => {
  it('a window time never backs a count, a programme length never backs a count', () => {
    expect(copyClaimError('Saturday club for 20 children', ['07:00', '20:00'])).not.toBeNull();
    expect(copyClaimError('12-week course for 12 families', ['12-week'])).not.toBeNull();
    expect(copyClaimError('Saturday 07:00–20:00 is free in Coach Plus.', ['07:00', '20:00'])).toBeNull();
    expect(copyClaimError('2-week programme', ['2-week'])).toBeNull();
    expect(copyClaimError('₹11500 a month', ['₹1500'])).not.toBeNull();     // no substring match
    expect(copyClaimError('30 minutes · Warm-up', ['30 minutes'])).toBeNull();
    expect(copyClaimError('30 children', ['30 minutes'])).not.toBeNull();
  });
  it('allows descriptive numbers that are not counts: ages, grades, levels, units, sizes, lengths, times', () => {
    for (const t of ['Ages 6-8', 'Age 5+', 'Grade 5', 'Class 3 readiness', '2D shapes', '3D models', 'Level 2', '45-minute class', 'Saturday 10:00',
      'Step 1', 'Week 1', 'Unit 3', 'Term 2', '2B / 4B pencils', 'A4 sheet', 'Set of 3 cones', '5-minute warm-up', '1:1 coaching',
      'Learn 42 sounds', '10 jumps', '3 sets of 10', 'For age 5+ children', 'Ages 6-8 kids', 'Mix families welcome']) expect(copyClaimError(t, []), t).toBeNull();
  });
  it('a number before a people noun is always a count we cannot know, whatever its form (QA HIGH on #460)', () => {
    for (const t of ['500+ parents', 'Join 40+ happy families', 'Class 30 students', '12 kids', '1,200 learners', 'Age 5+ children: 20 children'])
      expect(copyClaimError(t, []), t).not.toBeNull();
  });
  it('normalises grouping and blocks non-Latin digits', () => {
    expect(copyClaimError('₹1,500 a month', ['₹1500'])).toBeNull();
    expect(copyClaimError('१२ families', [])).not.toBeNull();
  });
});

describe('every shown string is guarded (mutations N14 number words, N18 title-only wiring)', () => {
  const withOpps = (patch: Partial<typeof drawing.opportunities>) => ({ ...drawing, opportunities: { ...drawing.opportunities, ...patch } });
  it('N14: a count in words with no claim word drops the idea', () => {
    expect(opportunities(withOpps({ oneToOne: 'Thirteen families' }), windows, { month: 12 }).filter(o => o.kind === 'one_to_one')).toEqual([]);
  });
  it('N18: an invented count reaching the note and evidence (through the pack label) drops those ideas', () => {
    const bad = { ...drawing, label: 'Drawing for 12 families' };
    const list = opportunities(bad, windows, { month: 12 });
    for (const o of list) for (const t of [o.title, o.note, o.evidence]) expect(t).not.toMatch(/12 families/);
    expect(list.filter(o => o.kind === 'complementary')).toEqual([]);
  });
});

describe('pack lint (build-time): honest pack copy is never silently dropped', () => {
  it('every pack (all of PACKS, including later packs) has no copy the guard would drop', () => {
    expect(Object.keys(PACKS).length).toBeGreaterThanOrEqual(4);
    for (const code of Object.keys(PACKS) as (keyof typeof PACKS)[]) expect(packCopyErrors(PACKS[code]), code).toEqual([]);
  });
  it('names the field and the reason for a pack string that would be dropped', () => {
    const errors = packCopyErrors({ ...drawing, opportunities: { ...drawing.opportunities, weekend: ['Workshop for 40 families'] } });
    expect(errors).toEqual(['opportunities.weekend[0] "Workshop for 40 families": states a count of people we cannot know']);
    expect(packCopyErrors({ ...drawing, opportunities: { ...drawing.opportunities, oneToOne: 'Since 2019' } })).toEqual(['opportunities.oneToOne "Since 2019": states a number not from your data (2019)']);
  });
});
