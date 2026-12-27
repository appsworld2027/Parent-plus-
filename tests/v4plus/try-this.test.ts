// V4P-W1-11..15: module M12 Try This Out (requirements 12.01, 12.03–12.06, 12.08). Deterministic, no randomness.
import { describe, expect, it } from 'vitest';
import { fnv1a, getPack } from '../../src/curriculum';
import { markIdea, pickTryThis, savedIdeas, type IdeaHistory } from '../../src/teaching';

const drawing = getPack('drawing');
const base = { pack: drawing, coachId: 'coach-ananya', date: '2026-12-14' };

describe('fnv1a', () => {
  it('is a stable 32-bit hash', () => {
    expect(fnv1a('')).toBe(0x811c9dc5);
    expect(fnv1a('a')).toBe(0xe40c292c);
    expect(fnv1a('coach-ananya2026-12-14')).toBe(fnv1a('coach-ananya2026-12-14'));
  });
});

describe('pickTryThis', () => {
  it('same coach and date → same idea; the eligible ones come in turn, from a place of the coach (12.01)', () => {
    const a = pickTryThis({ ...base, history: [] })!;
    expect(pickTryThis({ ...base, history: [] })).toEqual(a);
    expect(a.id).toBe(drawing.activities[(fnv1a('coach-ananya') + 20801) % drawing.activities.length].id /* in turn by the day, 20801 days since 1970 (QA-DEF-13615) */);
  });
  it('different days give at least 5 different ideas over 7 days', () => {
    const ids = new Set(['14', '15', '16', '17', '18', '19', '20'].map(d => pickTryThis({ ...base, date: `2026-12-${d}`, history: [] })!.id));
    expect(ids.size).toBeGreaterThanOrEqual(5);
  });
  it('an idea shown in the last 14 days is not repeated (12.01)', () => {
    const first = pickTryThis({ ...base, history: [] })!;
    const history: IdeaHistory = [{ id: first.id, state: 'shown', date: '2026-12-01' }];
    expect(pickTryThis({ ...base, history })!.id).not.toBe(first.id);
    const old: IdeaHistory = [{ id: first.id, state: 'shown', date: '2026-11-29' }]; // 15 days ago
    expect(pickTryThis({ ...base, history: old })!.id).toBe(first.id);
  });
  it('when every idea was shown recently, the least recently shown comes back instead of nothing', () => {
    const history: IdeaHistory = drawing.activities.map((a, i) => ({ id: a.id, state: 'shown' as const, date: `2026-12-${String(1 + (i % 13)).padStart(2, '0')}` }));
    const p = pickTryThis({ ...base, history })!;
    expect(history.find(h => h.id === p.id)!.date).toBe('2026-12-01');
  });
  it('filters by minutes available (≤ 5, ≤ 10, ≤ 20) (12.03)', () => {
    for (const max of [5, 10, 20] as const) expect(pickTryThis({ ...base, maxMinutes: max, history: [] })!.minutes).toBeLessThanOrEqual(max);
    expect(pickTryThis({ ...base, maxMinutes: 2 as 5, history: [] })).toBeNull();
  });
  it('respects the age band when given', () => {
    expect(pickTryThis({ ...base, ageBand: '9-12', history: [] })!.ageBands).toContain('9-12');
  });
  it('carries objective, preparation, steps (12.04) and easier/harder variations (12.05)', () => {
    const p = pickTryThis({ ...base, history: [] })!;
    expect(p.objective).toBeTruthy(); expect(p.preparation.length).toBeGreaterThan(0); expect(p.steps.length).toBeGreaterThan(0);
    expect(p.easier).toBeTruthy(); expect(p.harder).toBeTruthy();
  });
  it('a "not relevant" idea never comes back; physical packs only offer supervised ideas', () => {
    const first = pickTryThis({ ...base, history: [] })!;
    for (let d = 10; d < 31; d++) expect(pickTryThis({ ...base, date: `2026-12-${d}`, history: [{ id: first.id, state: 'not_relevant', date: '2026-10-01' }] })!.id).not.toBe(first.id);
    const gym = getPack('gymnastics');
    for (let d = 10; d < 20; d++) expect(pickTryThis({ pack: gym, coachId: 'arjun', date: `2026-12-${d}`, history: [] })!.supervised).toBe(true);
  });
});

describe('saved, tried, useful, not relevant (12.06, 12.08)', () => {
  it('markIdea records the latest state per idea; savedIdeas lists saved ones newest first', () => {
    let h: IdeaHistory = [];
    h = markIdea(h, 'dr-a-mirror', 'saved', '2026-12-14');
    h = markIdea(h, 'dr-a-dots', 'saved', '2026-12-15');
    h = markIdea(h, 'dr-a-dots', 'tried', '2026-12-16');
    h = markIdea(h, 'dr-a-squiggle', 'useful', '2026-12-16');
    expect(savedIdeas(h)).toEqual(['dr-a-dots', 'dr-a-mirror']);
    expect(h.find(x => x.id === 'dr-a-dots')!.state).toBe('tried');
  });
  it('rejects an unknown state', () => {
    expect(() => markIdea([], 'x', 'loved' as 'saved', '2026-12-14')).toThrow(/state/);
  });
});
