// Session Planning Engine (module 11) continuity, requirements 11.12 and 13.09. Pure: no clock, no storage. Fictional data.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildPlan, buildRoadmap, continueRoadmap, editRoadmap, nextSuggestion } from '../../src/teaching';
import { arjun, NOW, TZ, weekly } from './fixtures';

const gym = getPack('gymnastics');
const variant = gym.roadmaps[0];
const approved = (templateId: string) => buildPlan({ pack: gym, minutes: 45, templateId, ageBand: '6-8', equipment: ['open floor space', 'mats'] });
const roadmap = buildRoadmap({ pack: gym, batchId: 'g1', sessions: arjun.sessions, now: NOW, timezone: TZ });

// A known class (age band and full kit), so these tests check continuity, not the G+1 safety gate (gate tests stay without it).
const KNOWN = { ageBand: '6-8' as const, equipment: ['open floor space', 'mats', 'cones'] };
describe('11.12 the next suggestion follows the roadmap week and the last approved plan', () => {
  it('follows the roadmap row for the session, skipping the plan just approved', () => {
    const row = roadmap.weeks[1].sessions[0];
    expect(row.templateId).toBe('gy-rolls');
    // gy-jumps needs cones: the coach's age group and kit must allow it (G+1 safety gate, lane L4).
    const kit = { ageBand: '6-8' as const, equipment: ['open floor space', 'mats', 'cones'] };
    const r = nextSuggestion({ pack: gym, minutes: 45, roadmap, sessionId: row.sessionId, lastApproved: approved('gy-rolls'), ...kit });
    expect(r.plan.templateId).toBe('gy-jumps');
    expect(r.follows).toEqual({ roadmapWeek: 2, after: 'gy-rolls' });
    expect(r.plan.sessionId).toBe(row.sessionId);
  });
  it('G+1 safety: a gated coach (age or kit unknown) is never suggested a template the gate rules out; a safe one is chosen', () => {
    const row = roadmap.weeks[1].sessions[0];
    const r = nextSuggestion({ pack: gym, minutes: 45, roadmap, sessionId: row.sessionId, lastApproved: approved('gy-rolls') });
    expect(r.plan.templateId).not.toBe('gy-jumps');
    expect(gym.sessionTemplates.find(t => t.id === r.plan.templateId)!.equipment.every(e => ['open floor space', 'mats'].includes(e))).toBe(true);
  });
  it('uses the roadmap row as is when it differs from the last approved plan', () => {
    const row = roadmap.weeks[1].sessions[0];
    expect(nextSuggestion({ pack: gym, minutes: 45, roadmap, sessionId: row.sessionId, lastApproved: approved('gy-body-awareness'), ...KNOWN }).plan.templateId).toBe('gy-rolls');
  });
  it('without a roadmap row, continues after the last approved plan in the pack roadmap', () => {
    expect(nextSuggestion({ pack: gym, minutes: 45, lastApproved: approved('gy-body-awareness'), ...KNOWN })).toMatchObject({ plan: { templateId: 'gy-flexibility' }, follows: { roadmapWeek: 1, after: 'gy-body-awareness' } });
    expect(nextSuggestion({ pack: gym, minutes: 45, lastApproved: approved('gy-flexibility'), ...KNOWN })).toMatchObject({ plan: { templateId: 'gy-rolls' }, follows: { roadmapWeek: 2 } });
    expect(nextSuggestion({ pack: gym, minutes: 45, lastApproved: approved('gy-bring-together'), ...KNOWN })).toMatchObject({ plan: { templateId: 'gy-body-awareness' }, follows: { roadmapWeek: 1 } });
  });
  it('with nothing approved yet, starts at week 1', () => {
    expect(nextSuggestion({ pack: gym, minutes: 45 })).toMatchObject({ plan: { templateId: variant.weeks[0].templateIds[0] }, follows: { roadmapWeek: 1, after: null } });
  });
  it('keeps the approved roadmap curriculum version (never changes an ongoing programme silently)', () => {
    const old = { ...roadmap, curriculumVersion: 0 };
    expect(nextSuggestion({ pack: gym, minutes: 45, roadmap: old, sessionId: old.weeks[0].sessions[0].sessionId }).plan.curriculumVersion).toBe(0);
  });
  it('ignores a last approved plan from another pack', () => {
    const drawingPlan = buildPlan({ pack: getPack('drawing'), minutes: 45 });
    expect(nextSuggestion({ pack: gym, minutes: 45, lastApproved: drawingPlan }).follows).toEqual({ roadmapWeek: 1, after: null });
  });
});

describe('13.09 the next roadmap continues from completed sessions', () => {
  const later = new Date(NOW.getTime() + 28 * 86_400_000);
  const nextSessions = weekly('g1', [2, 4], '16:00', 45, '2027-01-11', 35);
  const ids = (weeks: number[]) => weeks.flatMap(w => roadmap.weeks[w].sessions.map(s => s.sessionId));
  const next = (taught: string[], prev = roadmap) => continueRoadmap({ previous: prev, taughtSessionIds: taught, pack: gym, sessions: nextSessions, now: later, timezone: TZ });

  it('weeks fully taught are done; the rest carry over first, then the pack roadmap continues', () => {
    const r = next(ids([0, 1]));
    expect(r.weeks.map(w => w.theme)).toEqual([roadmap.weeks[2].theme, roadmap.weeks[3].theme, variant.weeks[0].theme, variant.weeks[1].theme]);
    expect(r.continuedFrom).toEqual({ variantId: roadmap.variantId, completedWeeks: 2 });
  });
  it('a partly taught week carries over', () => {
    const partly = [...ids([0]), roadmap.weeks[1].sessions[0].sessionId];
    expect(next(partly).weeks[0].theme).toBe(roadmap.weeks[1].theme);
  });
  it('nothing taught: the same themes again; everything taught: a fresh month', () => {
    expect(next([]).weeks.map(w => w.theme)).toEqual(roadmap.weeks.map(w => w.theme));
    expect(next(ids([0, 1, 2, 3])).weeks.map(w => w.theme)).toEqual(variant.weeks.map(w => w.theme));
  });
  it('keeps the coach\'s renamed themes and the approved curriculum version', () => {
    const renamed = { ...editRoadmap(roadmap, { kind: 'rename', week: 2, theme: 'Strong and steady' }), curriculumVersion: 0 };
    const r = next(ids([0, 1]), renamed);
    expect(r.weeks[0].theme).toBe('Strong and steady');
    expect(r.curriculumVersion).toBe(0);
  });
  it('puts the real next sessions under the carried themes, with templates assigned', () => {
    const r = next(ids([0, 1]));
    const all = r.weeks.flatMap(w => w.sessions);
    expect(all.length).toBeGreaterThan(0);
    expect(all.every(s => Date.parse(`${s.date}T00:00:00Z`) >= Date.parse('2027-01-11T00:00:00Z'))).toBe(true);
    expect(r.weeks[0].sessions.every(s => roadmap.weeks[2].templateIds.includes(s.templateId))).toBe(true);
  });
});
