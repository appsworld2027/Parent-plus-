// V4P-W1-16..20: module M13 monthly roadmap (requirements 13.01–13.07). Real sessions, real dates, pack themes.
import { describe, expect, it } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { buildRoadmap, editRoadmap, planForRoadmapSession } from '../../src/teaching';
import { ananya, neha, NOW, session, TZ } from './fixtures';

const drawing = getPack('drawing');
const forA1 = () => buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ });

describe('buildRoadmap', () => {
  it('four weekly themes; sessions = the batch\'s real sessions in the next 28 days (12 for Mon/Wed/Fri) (13.01)', () => {
    const r = forA1();
    expect(r.weeks).toHaveLength(4);
    expect(r.weeks.flatMap(w => w.sessions)).toHaveLength(12);
    expect(r.title).toBe('A month of creativity awaits.');
    expect(r.curriculumVersion).toBe(drawing.version);
  });
  it('each row carries its real date and a readable label (13.02)', () => {
    const first = forA1().weeks[0].sessions[0];
    expect(first.date).toBe('2026-12-14');
    expect(first.label).toBe('Monday, 14 Dec · 16:00');
  });
  it('themes come from the pack roadmap in progressive order (13.03, 13.04)', () => {
    expect(forA1().weeks.map(w => w.theme)).toEqual(['Discover shapes and lines', 'Explore colour and expression', 'Create characters and stories', 'Bring it all together']);
  });
  it('each session cycles through its week\'s templates', () => {
    expect(forA1().weeks[0].sessions.map(s => s.templateId)).toEqual(['dr-shapes-characters', 'dr-lines-patterns', 'dr-shapes-characters']);
  });
  it('cancelled sessions and other batches are left out; one-day-a-week batch has 4 rows', () => {
    const cancelled = [...ananya.sessions.filter(s => s.batch_id === 'a1').slice(1), session('a1', '2026-12-14', '16:00', 60, 'cancelled')];
    expect(buildRoadmap({ pack: drawing, batchId: 'a1', sessions: cancelled, now: NOW, timezone: TZ }).weeks.flatMap(w => w.sessions)).toHaveLength(11);
    expect(buildRoadmap({ pack: getPack('phonetics'), batchId: 'n1', sessions: neha.sessions, now: NOW, timezone: TZ }).weeks.flatMap(w => w.sessions)).toHaveLength(4);
  });
  it('no sessions → four themed weeks with no rows, never a crash', () => {
    const r = buildRoadmap({ pack: drawing, batchId: 'zz', sessions: [], now: NOW, timezone: TZ });
    expect(r.weeks.map(w => w.sessions.length)).toEqual([0, 0, 0, 0]);
  });
  it('age band and level choose the roadmap variant (13.06)', () => {
    const pack: ExpertisePack = { ...drawing, roadmaps: [...drawing.roadmaps, { id: 'dr-advanced', title: 'Deeper drawing', ageBands: ['9-12'], levels: ['intermediate'], weeks: [
      { theme: 'Observe', templateIds: ['dr-observe-object'] }, { theme: 'Shade', templateIds: ['dr-observe-object'] },
      { theme: 'Compose', templateIds: ['dr-story-scene'] }, { theme: 'Finish', templateIds: ['dr-bring-together'] }] }] };
    expect(buildRoadmap({ pack, batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ, ageBand: '9-12', level: 'intermediate' }).variantId).toBe('dr-advanced');
    expect(buildRoadmap({ pack, batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ, ageBand: '3-5' }).variantId).toBe('dr-month-1');
  });
  it('tapping a session gives that session\'s plan (13.05)', () => {
    const r = forA1();
    const row = r.weeks[1].sessions[0];
    const plan = planForRoadmapSession(r, row.sessionId, drawing)!;
    expect(plan.templateId).toBe('dr-colour-mixing');
    expect(plan.minutes).toBe(60);
    expect(plan.sessionId).toBe(row.sessionId);
    expect(planForRoadmapSession(r, 'nope', drawing)).toBeNull();
  });
});

describe('editRoadmap (13.07)', () => {
  const r = forA1();
  it('renames a theme', () => {
    expect(editRoadmap(r, { kind: 'rename', week: 0, theme: 'Shapes everywhere' }).weeks[0].theme).toBe('Shapes everywhere');
  });
  it('reorders themes while sessions and dates stay in place', () => {
    const e = editRoadmap(r, { kind: 'reorder', from: 3, to: 0 });
    expect(e.weeks[0].theme).toBe('Bring it all together');
    expect(e.weeks[0].sessions.map(s => s.date)).toEqual(r.weeks[0].sessions.map(s => s.date));
    expect(e.weeks[0].sessions[0].templateId).toBe('dr-observe-object');
  });
  it('replaces a theme with another week from the pack', () => {
    const e = editRoadmap(r, { kind: 'replace', week: 2, withWeek: 0 });
    expect(e.weeks[2].theme).toBe('Discover shapes and lines');
  });
  it('refuses empty or unsafe text and bad indexes', () => {
    expect(() => editRoadmap(r, { kind: 'rename', week: 0, theme: ' ' })).toThrow(/theme/);
    expect(() => editRoadmap(r, { kind: 'rename', week: 0, theme: 'Limited seats, hurry' })).toThrow(/claims/);
    expect(() => editRoadmap(r, { kind: 'reorder', from: 0, to: 7 })).toThrow(/week/);
  });
});
