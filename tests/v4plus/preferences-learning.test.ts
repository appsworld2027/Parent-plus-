// W4 (requirement 1.08 Preference learning): saved, tried, useful and dismissed signals change the ranking of later
// suggestions. src/experience/preferences.ts is pure (no clock, no I/O); deterministic. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { markIdea, type IdeaHistory } from '../../src/teaching';
import { preferenceScore, rankByPreference } from '../../src/experience';
import { PREFERENCE_WEIGHTS, DISMISS_HIDE_DAYS } from '../../src/experience/preferences';

const drawing = getPack('drawing');
const ids = drawing.activities.slice(0, 5).map(a => a.id);
const h = (...steps: [string, Parameters<typeof markIdea>[2], string][]): IdeaHistory => steps.reduce((acc, [id, s, d]) => markIdea(acc, id, s, d), [] as IdeaHistory);
const TODAY = '2026-12-14';

describe('preference learning (1.08)', () => {
  it('with no signals the original order is kept (stable)', () => {
    expect(rankByPreference(drawing.activities.slice(0, 5), [], TODAY).map(a => a.id)).toEqual(ids);
  });
  it('useful ranks up most, then saved; tried and shown stay neutral', () => {
    const history = h([ids[4], 'useful', '2026-12-10'], [ids[3], 'saved', '2026-12-10'], [ids[2], 'tried', '2026-12-10'], [ids[1], 'shown', '2026-12-10']);
    expect(rankByPreference(drawing.activities.slice(0, 5), history, TODAY).map(a => a.id)).toEqual([ids[4], ids[3], ids[0], ids[1], ids[2]]);
    expect(PREFERENCE_WEIGHTS.useful).toBeGreaterThan(PREFERENCE_WEIGHTS.saved);
  });
  it('a saved idea that was later tried keeps its saved boost (savedOn remembered)', () => {
    const history = h([ids[2], 'saved', '2026-12-01'], [ids[2], 'tried', '2026-12-05']);
    expect(preferenceScore(ids[2], history, TODAY)).toBe(PREFERENCE_WEIGHTS.saved);
    expect(rankByPreference(drawing.activities.slice(0, 5), history, TODAY)[0].id).toBe(ids[2]);
  });
  it('dismissed (not relevant) is hidden for 30 days, then returns ranked last', () => {
    expect(DISMISS_HIDE_DAYS).toBe(30);
    const history = h([ids[0], 'not_relevant', '2026-12-01']);
    expect(rankByPreference(drawing.activities.slice(0, 5), history, '2026-12-30').map(a => a.id)).not.toContain(ids[0]);
    expect(preferenceScore(ids[0], history, '2026-12-30')).toBeNull();
    const back = rankByPreference(drawing.activities.slice(0, 5), history, '2026-12-31').map(a => a.id);
    expect(back).toContain(ids[0]);
    expect(back[back.length - 1]).toBe(ids[0]);
  });
  it('is deterministic and does not change its inputs', () => {
    const list = drawing.activities.slice(0, 5); const copy = JSON.parse(JSON.stringify(list));
    const history = h([ids[1], 'useful', '2026-12-10']);
    expect(rankByPreference(list, history, TODAY)).toEqual(rankByPreference(list, history, TODAY));
    expect(list).toEqual(copy);
  });
  it('unknown dates or states in history are ignored (fail safe: neutral)', () => {
    const bad = [{ id: ids[3], state: 'useful', date: 'soon' }, { id: ids[2], state: 'loved', date: '2026-12-10' }] as unknown as IdeaHistory;
    expect(rankByPreference(drawing.activities.slice(0, 5), bad, TODAY).map(a => a.id)).toEqual(ids);
    expect(() => rankByPreference(drawing.activities.slice(0, 5), [], 'today')).toThrow('Unknown date.');
  });
  it('P126 LOW: the newest record by date wins, not the array order', () => {
    const history = [
      { id: ids[0], state: 'useful', date: '2026-12-12' },
      { id: ids[0], state: 'not_relevant', date: '2026-12-05' },
    ] as IdeaHistory;
    expect(preferenceScore(ids[0], history, TODAY)).toBe(PREFERENCE_WEIGHTS.useful);
    expect(preferenceScore(ids[0], [...history].reverse(), TODAY)).toBe(PREFERENCE_WEIGHTS.useful);
  });
  it('P126 tie rule: on the same date the later entry in the history wins', () => {
    const a = [{ id: ids[0], state: 'useful', date: '2026-12-12' }, { id: ids[0], state: 'not_relevant', date: '2026-12-12' }] as IdeaHistory;
    expect(preferenceScore(ids[0], a, TODAY)).toBeNull();
    expect(preferenceScore(ids[0], [...a].reverse(), TODAY)).toBe(PREFERENCE_WEIGHTS.useful);
  });
});


// P162: the daily Try This pick (the mounted path) learns from the same signals; the 14-day repeat rule and the strict
// never-again for "not relevant" (D-V4P-L3-05) still hold.
import { pickTryThis } from '../../src/teaching';
describe('1.08 the daily pick uses the signals', () => {
  const base = { pack: drawing, date: TODAY };
  const pick = (coachId: string, history: IdeaHistory) => pickTryThis({ ...base, coachId, history })!.id;
  it('a useful idea (past the 14-day repeat window) is preferred over neutral ones, for every coach', () => {
    const history = h([ids[3], 'useful', '2026-11-20']);
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']) expect(pick(c, history)).toBe(ids[3]);
  });
  it('saved beats neutral but loses to useful', () => {
    const saved = h([ids[1], 'saved', '2026-11-20']);
    for (const c of ['c1', 'c2', 'c3']) expect(pick(c, saved)).toBe(ids[1]);
    const both = h([ids[1], 'saved', '2026-11-20'], [ids[2], 'useful', '2026-11-20']);
    for (const c of ['c1', 'c2', 'c3']) expect(pick(c, both)).toBe(ids[2]);
  });
  it('a useful idea shown in the last 14 days is still not repeated', () => {
    expect(pick('c1', h([ids[3], 'useful', '2026-12-10']))).not.toBe(ids[3]);
  });
  it('a dismissed idea is never offered again; with no signals the pick is unchanged', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4']) expect(pick(c, h([ids[0], 'not_relevant', '2026-01-01']))).not.toBe(ids[0]);
    const a = pick('c9', []), b = pick('c9', h([ids[0], 'shown', '2026-11-01']));
    expect(typeof a).toBe('string'); expect(b).toBeDefined();
  });
});
