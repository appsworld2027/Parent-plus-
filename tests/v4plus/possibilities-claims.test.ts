// Honest-copy guard follow-ups from QA on #448 (P126, PRD P3/P4; requirements 6.02–6.09). Shared claim list in
// src/curriculum/claims.ts (L7's pack copy guard imports it too); copyClaimError backs numbers by unit, never by coincidence.
// Fictional data only.
import { describe, expect, it } from 'vitest';
import { claimError, getPack, PACKS } from '../../src/curriculum';
import { allPackCopyErrors, copyClaimError, freeWindows, opportunities, packCopyErrors } from '../../src/possibilities';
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
    // QA round 2 on #460: praise and ranking
    // P137 on #475: income and demand promises in English, Hindi and Hinglish
    'Guaranteed income every month', 'sure to fill', 'Full house guaranteed', 'Sells out fast', 'Parents near you are looking for this',
    'Top rated coach', 'Earn more every month', 'Extra income', 'बीस parents waiting', 'बहुत माँग है', 'log maang rahe hain',
    'कई माता-पिता', 'bahut log poochte hain', 'parents waiting',
    // P147 round 3 on #460: Hindi/Hinglish income and guarantee; folding (ZWSP, doubled spaces, NBSP, non-breaking hyphen,
    // Cyrillic lookalikes, accents); more promises
    'गारंटी', 'हर महीने गारंटी', 'पक्की आमदनी', 'पक्का मुनाफ़ा', 'अच्छी कमाई', 'har mahine pakka paisa', 'paise hi paise',
    'Guar\u200Banteed results', 'Sold  out', 'Top\u00A0rated', 'Top\u2011rated', 'Surе to fill', 'Top ratéd', 'Always full', 'earn big', 'soldout',
    // single-phrase mutation pins (each trips exactly one rule)
    'Most\u2011loved', 'Fully\u00ADbooked', // P147 #460 LOW follow-ups: hyphen fold, soft hyphen
    'Income every month', 'Full house', 'Families near you', 'Money-back guarantee', 'Top-rated',
    'Top coach in Pune', 'most-loved', 'Parents’ favourite', "Parents' favorite", 'Most loved class', 'Favourite of parents', 'Loved locally', 'top choice for families',
  ])('blocks "%s"', text => expect(claimError(text)).not.toBeNull());
  it.each([
    'Children want to move', 'Keen learners club', 'Popular games like tag', 'Parent-child painting session',
    'You teach drawing.', 'Goes well with gymnastics', 'A format that suits drawing', 'Individual portfolio guidance',
    'Balance on top of the mat', 'Tabletop pose', 'Draw your favourite animal', 'Stop and listen',
    'Earn a sticker for every sound', 'Learn and play', 'Wait your turn',
    'Guarantee everyone a turn', 'Look for the blue mat nearby', 'Ages 6-12 kids',
    'पक्का दोस्त बनाओ', 'पक्की तैयारी', // bare पक्का/पक्की is honest unless next to income words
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
      'Learn 42 sounds', '10 jumps', '3 sets of 10', 'For age 5+ children', 'Ages 6-8 kids', 'Mix families welcome', '6+ years', 'For 8+ yrs']) expect(copyClaimError(t, []), t).toBeNull();
  });
  it('a number before a people noun is always a count we cannot know, whatever its form (QA HIGH on #460)', () => {
    for (const t of ['500+ parents', 'Join 40+ happy families', 'Class 30 students', '12 kids', '1,200 learners', 'Age 5+ children: 20 children'])
      expect(copyClaimError(t, []), t).not.toBeNull();
  });
  it('bare पक्का/पक्की blocks only next to income words (P147 #460 LOW)', () => {
    for (const t of ['पक्की आमदनी', 'पक्का मुनाफ़ा', 'पक्का पैसा', 'पक्की कमाई']) expect(claimError(t), t).not.toBeNull();
  });
  it('fact boundaries: a "6 years" fact never backs "16 years" (P147 #460 LOW)', () => {
    expect(copyClaimError('6 years of classes', ['6 years'])).toBeNull();
    expect(copyClaimError('16 years of classes', ['6 years'])).not.toBeNull();
  });
  it('facts are applied before claims: a backed amount is not an income promise (P147 round 3)', () => {
    expect(copyClaimError('Earn ₹400 per class you teach', ['₹400'])).toBeNull();
    expect(copyClaimError('Earn ₹400 per class you teach', [])).not.toBeNull();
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
  it('the lint walks every key of the packs it is given, not a launch list (sentinel pack, QA round 2 on #460)', () => {
    const sentinel = { ...drawing, code: 'sentinel' as never, opportunities: { ...drawing.opportunities, advanced: 'Top coach in town' } };
    expect(allPackCopyErrors({ ...PACKS, sentinel })).toEqual({ sentinel: ['opportunities.advanced "Top coach in town": claims interest, demand, praise or urgency we cannot know'] });
    expect(allPackCopyErrors()).toEqual({});
  });
  it('the lint walks whole sections: a bad phrase in any shown field of label, copy, opportunities, welcome kit or FAQ defaults is named (P147 round 3)', () => {
    const bad = 'Top coach in town';
    const cases: [string, typeof drawing][] = [
      ['label', { ...drawing, label: bad }],
      ['copy.roadmapTitle', { ...drawing, copy: { ...drawing.copy, roadmapTitle: bad } }],
      ['copy.headlines[0][1]', { ...drawing, copy: { ...drawing.copy, headlines: [[drawing.copy.headlines[0][0], bad], ...drawing.copy.headlines.slice(1)] } }],
      ['copy.monthTheme', { ...drawing, copy: { ...drawing.copy, monthTheme: bad } }],
      ['opportunities.oneToOne', { ...drawing, opportunities: { ...drawing.opportunities, oneToOne: bad } }],
      ['welcomeKit.howClassesRun', { ...drawing, welcomeKit: { ...drawing.welcomeKit, howClassesRun: bad } }],
      ['welcomeKit.bring[0]', { ...drawing, welcomeKit: { ...drawing.welcomeKit, bring: [bad] } }],
      ['faqDefaults.learn', { ...drawing, faqDefaults: { ...drawing.faqDefaults, learn: bad } }],
    ];
    for (const [field, pack] of cases) expect(packCopyErrors(pack).map(e => e.split(' "')[0]), field).toEqual([field]);
  });
  it('names the field and the reason for a pack string that would be dropped', () => {
    const errors = packCopyErrors({ ...drawing, opportunities: { ...drawing.opportunities, weekend: ['Workshop for 40 families'] } });
    expect(errors).toEqual(['opportunities.weekend[0] "Workshop for 40 families": states a count of people we cannot know']);
    expect(packCopyErrors({ ...drawing, opportunities: { ...drawing.opportunities, oneToOne: 'Since 2019' } })).toEqual(['opportunities.oneToOne "Since 2019": states a number not from your data (2019)']);
  });
});
