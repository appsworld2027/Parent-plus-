// Growth Engine (module 25) expansion opportunities, requirements 6.02–6.10. Rule: "to consider", never demand; every
// idea names its evidence from the coach's own data (PRD P3, P4). Fictional fixtures only.
import { describe, expect, it } from 'vitest';
import { getPack, LAUNCH_PACKS, PACKS, textGuardError } from '../../src/curriculum';
import { freeWindows, onlineNotSuggested, opportunities, toBatchDraft, trialConcept, copyClaimError, type Opportunity } from '../../src/possibilities';
import { ananya, batch, NOW, TZ, weekly } from './fixtures';

// Narrow to an offered trial (a 'no safe trial' result fails the test with its reason).
const trialOk = (...a: Parameters<typeof trialConcept>) => { const t = trialConcept(...a); if (!t.available) throw new Error(t.reason); return t; };

const drawing = getPack('drawing'), gym = getPack('gymnastics'), phonics = getPack('phonetics');
const windows = freeWindows({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
const kinds = (list: Opportunity[], kind: Opportunity['kind']) => list.filter(o => o.kind === kind);

describe('6.02 weekend programme ideas', () => {
  it('come from the pack and name the free weekend window as evidence', () => {
    const w = kinds(opportunities(drawing, windows, { month: 12 }), 'weekend');
    expect(w.map(o => o.title)).toEqual(drawing.opportunities.weekend);
    expect(w[0].evidence).toBe('You teach drawing, and Saturday 07:00–20:00 is free in Coach Plus.');
  });
  it('are not suggested when no weekend block is free in Coach Plus', () => {
    const b = [batch('w', 'Weekend club')];
    const s = weekly('w', [6, 0], '07:00', 13 * 60);
    const busy = freeWindows({ batches: b, sessions: s, now: NOW, timezone: TZ });
    expect(kinds(opportunities(drawing, busy, { month: 12 }), 'weekend')).toEqual([]);
  });
});

describe('6.03, 6.04, 6.07 pack programme ideas', () => {
  const list = opportunities(phonics, windows, { month: 12 });
  it('6.03 one one-to-one idea from the pack', () => {
    expect(kinds(list, 'one_to_one').map(o => o.title)).toEqual([phonics.opportunities.oneToOne]);
  });
  it('6.04 two- and four-week programme ideas with their length', () => {
    const short = kinds(list, 'short');
    expect(short.map(o => o.title)).toEqual(phonics.opportunities.short);
    expect(short.map(o => o.draft?.programmeWeeks)).toEqual([2, 4]);
  });
  it('6.07 one advanced programme idea per pack', () => {
    for (const code of LAUNCH_PACKS) expect(kinds(opportunities(PACKS[code], windows, { month: 12 }), 'advanced').map(o => o.title)).toEqual([PACKS[code].opportunities.advanced]);
  });
});

describe('6.05 trial class concept', () => {
  it('is a 30-minute plan built from the pack intro session (non-physical)', () => {
    const t = trialOk(drawing);
    expect(t.minutes).toBe(30);
    expect(t.templateId).toBe(drawing.roadmaps[0].weeks[0].templateIds[0]);
    expect(t.stages.reduce((n, s) => n + s.minutes, 0)).toBe(30);
    expect(t.safetyNote).toBeNull();
  });
  it('physical packs get 45 minutes and, without age band and equipment, only warm-up, observation and "Supervise closely"', () => {
    const t = trialOk(gym, { ageBand: '3-5' }); // no age gives no gymnastics trial (all-ages rule); a stated age with no kit is still gated
    expect(t.minutes).toBe(45);
    expect(t.specific).toBe(false);
    expect(t.stages.map(s => s.kind)).toEqual(['warmup', 'observe']);
    expect(t.stages.reduce((n, s) => n + s.minutes, 0)).toBe(45);
    expect(t.safetyNote).toBe('Supervise closely');
  });
  it('physical packs show the full plan once age band and equipment are set', () => {
    const t = trialOk(gym, { ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    expect(t.specific).toBe(true);
    expect(t.stages.map(s => s.kind)).toEqual(['warmup', 'main', 'explore', 'close']);
    expect(t.safetyNote).toBe('Supervise closely');
  });
  it('appears once in the opportunity list', () => {
    expect(kinds(opportunities(gym, windows, { month: 12, ageBand: '3-5' }), 'trial')).toHaveLength(1);
    expect(kinds(opportunities(gym, windows, { month: 12 }), 'trial')).toHaveLength(1); // no age: the all-ages lesson without jumps (24 Dec 2026)
    expect(kinds(opportunities(gym, windows, { month: 12, ageBand: '13+' }), 'trial')).toEqual([]); // an age the course does not serve
  });
});

describe('6.06 seasonal ideas by month', () => {
  it('summer camp only in April and May', () => {
    expect(kinds(opportunities(drawing, windows, { month: 4 }), 'seasonal').map(o => o.title)).toEqual(['Summer art camp']);
    expect(kinds(opportunities(drawing, windows, { month: 10 }), 'seasonal').map(o => o.title)).toEqual(['Festive art programme']);
    expect(kinds(opportunities(drawing, windows, { month: 7 }), 'seasonal')).toEqual([]);
  });
  it('no month given: no seasonal ideas (the engine never reads the clock)', () => {
    expect(kinds(opportunities(drawing, windows), 'seasonal')).toEqual([]);
  });
});

describe('6.08 online or hybrid only where the pack allows', () => {
  it('drawing allows it; gymnastics does not and says why', () => {
    expect(kinds(opportunities(drawing, windows, { month: 12 }), 'online')).toHaveLength(1);
    expect(kinds(opportunities(gym, windows, { month: 12 }), 'online')).toEqual([]);
    expect(onlineNotSuggested(gym)).toBe('Online classes are not suggested for gymnastics because learners need supervision in person.');
    expect(onlineNotSuggested(drawing)).toBeNull();
  });
});

describe('6.09 complementary class ideas', () => {
  it('come from the pack related list and say what they go well with', () => {
    const c = kinds(opportunities(gym, windows, { month: 12 }), 'complementary');
    expect(c.map(o => o.title)).toEqual(gym.opportunities.complementary);
    expect(c[0].note).toBe('Goes well with gymnastics');
  });
  it('a pack with no related list gives none', () => {
    expect(kinds(opportunities(getPack('general'), windows, { month: 12 }), 'complementary')).toEqual([]);
  });
});

describe('6.10 turn into a batch', () => {
  it('pre-fills name and duration and saves nothing', () => {
    const o = kinds(opportunities(drawing, windows, { month: 12 }), 'short')[0];
    const before = JSON.stringify(o);
    expect(toBatchDraft(o, { typicalMinutes: 60 })).toEqual({ name: 'Two-week sketching sprint', minutes: 60, programmeWeeks: 2, saved: false });
    expect(JSON.stringify(o)).toBe(before);
  });
  it('uses 45 minutes for a physical pack and 60 otherwise when no typical length is known', () => {
    const g = kinds(opportunities(gym, windows, { month: 12 }), 'one_to_one')[0];
    expect(toBatchDraft(g).minutes).toBe(45);
    const d = kinds(opportunities(drawing, windows, { month: 12 }), 'advanced')[0];
    expect(toBatchDraft(d)).toEqual({ name: 'Advanced sketching course', minutes: 60, programmeWeeks: null, saved: false });
  });
  it('keeps a typical class length inside 10–240 minutes, the planner limits (QA #448)', () => {
    const d = kinds(opportunities(drawing, windows, { month: 12 }), 'advanced')[0];
    expect(toBatchDraft(d, { typicalMinutes: 1e9 }).minutes).toBe(240);
    expect(toBatchDraft(d, { typicalMinutes: 3 }).minutes).toBe(10);
    expect(toBatchDraft(d, { typicalMinutes: Number.NaN }).minutes).toBe(60);
  });
  it('the trial concept cannot be turned into a batch', () => {
    expect(kinds(opportunities(drawing, windows, { month: 12 }), 'trial')[0].draft).toBeNull();
  });
});

describe('honest copy across every idea (PRD P3, P4)', () => {
  it('every idea is "to consider", names evidence, and passes the pack text guard', () => {
    for (const code of [...LAUNCH_PACKS, 'general' as const]) for (const month of [1, 4, 10, 12]) {
      for (const o of opportunities(PACKS[code], windows, { month })) {
        expect(o.label).toBe('to consider');
        expect(o.evidence.length).toBeGreaterThan(0);
        for (const text of [o.title, o.note, o.evidence]) expect(textGuardError(text), text).toBeNull();
        expect(`${o.title} ${o.note} ${o.evidence}`.toLowerCase()).not.toMatch(/\b(demand|availab\w*|popular|earn\w*|income|seats?|ratings?)\b/);
      }
    }
  });
  it('copyClaimError: numbers only from the coach\'s own data or computed values; no counts or claims without data (QA #448)', () => {
    expect(copyClaimError('One-to-one · 12 families asked', [])).toBe('states a count of people we cannot know');
    expect(copyClaimError('30 minutes · Warm-up', ['30 minutes'])).toBeNull();
    expect(copyClaimError('Saturday 07:00–20:00 is free in Coach Plus.', ['07:00', '20:00'])).toBeNull();
    expect(copyClaimError('₹1,500 a month', ['₹1500'])).toBeNull();               // grouping normalised first
    expect(copyClaimError('Twelve parents keen on this', [])).not.toBeNull();     // number word + people
    expect(copyClaimError('१२ families', [])).not.toBeNull();                     // non-Latin digits
    expect(copyClaimError('Most parents want this', [])).not.toBeNull();           // claim without data
    expect(copyClaimError('You teach drawing.', [])).toBeNull();
    expect(copyClaimError('Parent-child painting session', [])).toBeNull();
  });
  it('an idea whose pack text invents a count or claim is never shown (guard is wired into every idea, QA #448)', () => {
    const fake = (oneToOne: string) => ({ ...drawing, opportunities: { ...drawing.opportunities, oneToOne } });
    for (const bad of ['Coaching for 12 families who asked', 'Twelve parents are keen', '१२ families', 'Most parents want this', 'Most popular one-to-one'])
      expect(kinds(opportunities(fake(bad), windows, { month: 12 }), 'one_to_one'), bad).toEqual([]);
    expect(kinds(opportunities(fake('Individual portfolio guidance'), windows, { month: 12 }), 'one_to_one')).toHaveLength(1);
    const short = { ...drawing, opportunities: { ...drawing.opportunities, short: ['4-week sprint for 40 learners'] } };
    expect(kinds(opportunities(short, windows, { month: 12 }), 'short')).toEqual([]);
  });
  it('every shown idea passes the guard on title, note and evidence against the coach\'s own data only', () => {
    for (const code of [...LAUNCH_PACKS, 'general' as const]) for (const o of opportunities(PACKS[code], windows, { month: 4 })) {
      const facts = [...windows.flatMap(w => [w.from, w.to]), (t => t.available ? `${t.minutes} minutes` : '')(trialConcept(PACKS[code])), `${o.draft?.programmeWeeks ?? ''}-week`];
      for (const text of [o.title, o.note, o.evidence]) expect(copyClaimError(text, facts), text).toBeNull();
    }
  });
  it('is deterministic: same input, same output', () => {
    expect(opportunities(drawing, windows, { month: 4 })).toEqual(opportunities(drawing, windows, { month: 4 }));
  });
});
