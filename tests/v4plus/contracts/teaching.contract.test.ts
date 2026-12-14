// W2.11 contract test for module 11 Session Planning Engine (MODULE-CONTRACTS.md section 2, module 11).
// Imports ONLY src/teaching/index.ts (and the curriculum index for its inputs).
import { describe, expect, it } from 'vitest';
import { getPack, resolveCurriculum } from '../../../src/curriculum';
import { buildPlan, buildRoadmap, editRoadmap } from '../../../src/teaching';
import { ananya, NOW, TZ } from '../fixtures';

const a1 = ananya.sessions.filter(s => s.batch_id === 'a1');

describe('teaching contract', () => {
  it('a plan and a roadmap record the curriculum version they were built from (the same version resolveCurriculum reports)', () => {
    const pack = getPack('drawing');
    expect(buildPlan({ pack, minutes: 60 }).curriculumVersion).toBe(resolveCurriculum({ discipline: 'drawing' }).curriculumVersion);
    expect(buildRoadmap({ pack, batchId: 'a1', sessions: a1, now: NOW, timezone: TZ }).curriculumVersion).toBe(pack.version);
  });
  it('the roadmap uses the variant resolveCurriculum recommends for the same age band and level', () => {
    for (const code of ['drawing', 'phonetics', 'gymnastics', 'general'] as const) {
      const r = resolveCurriculum({ discipline: code, ageBand: '6-8', level: 'beginner' });
      expect(buildRoadmap({ pack: getPack(code), batchId: 'a1', sessions: a1, now: NOW, timezone: TZ, ageBand: '6-8', level: 'beginner' }).variantId).toBe(r.variantId);
    }
  });
  it('an existing roadmap keeps its curriculum version when the pack improves (never changed silently)', () => {
    const v1 = getPack('drawing');
    const roadmap = buildRoadmap({ pack: v1, batchId: 'a1', sessions: a1, now: NOW, timezone: TZ });
    const v2 = { ...v1, version: v1.version + 1 };
    const edited = editRoadmap(roadmap, { kind: 'rename', week: 0, theme: 'Shapes first' }, v2);
    expect(edited.curriculumVersion).toBe(v1.version);
    expect(editRoadmap(roadmap, { kind: 'replace', week: 1, withWeek: 2 }, v2).curriculumVersion).toBe(v1.version);
  });
  it('failure results are thrown errors with readable messages, not silent defaults', () => {
    expect(() => buildPlan({ pack: getPack('drawing'), minutes: 5 })).toThrow(/between 10 and 240/);
    expect(() => buildPlan({ pack: getPack('drawing'), minutes: 60, templateId: 'nope' })).toThrow(/no template/);
  });
});
