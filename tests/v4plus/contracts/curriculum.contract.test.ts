// W2.11 contract test for module 10 Course & Curriculum Engine (MODULE-CONTRACTS.md section 2, module 10).
// Imports ONLY the public index.ts: this is the test a consuming module (11, 21, 22, 26, 28; lane L2 studios) relies on.
import { describe, expect, it } from 'vitest';
import { getPack, LAUNCH_PACKS, resolveCurriculum } from '../../../src/curriculum';
import type { CurriculumRequest, CurriculumResult, PackCode } from '../../../src/curriculum';

const ALL: PackCode[] = [...LAUNCH_PACKS, 'general'];

describe('curriculum contract: resolveCurriculum', () => {
  it('only discipline is required; every absent refining input is named in `missing` (never forces a form)', () => {
    const r: CurriculumResult = resolveCurriculum({ discipline: 'drawing' });
    expect(r.missing).toEqual(['ageBand', 'level', 'minutes', 'perWeek']);
    const full: CurriculumRequest = { discipline: 'drawing', ageBand: '6-8', level: 'beginner', minutes: 60, perWeek: 2 };
    expect(resolveCurriculum(full).missing).toEqual([]);
    expect(resolveCurriculum({ discipline: 'phonetics', ageBand: '3-5', perWeek: 1 }).missing).toEqual(['level', 'minutes']);
  });
  it('carries the pack and its curriculum version (the version an approved assignment keeps)', () => {
    for (const code of ALL) {
      const r = resolveCurriculum({ discipline: code });
      expect(r.pack).toBe(code);
      expect(r.curriculumVersion).toBe(getPack(code).version);
      expect(Number.isInteger(r.curriculumVersion) && r.curriculumVersion >= 1).toBe(true);
    }
  });
  it('returns objectives, an easy-to-hard progression, a weekly sequence of real template ids, vocabulary and programme text', () => {
    for (const code of ALL) {
      const pack = getPack(code);
      const r = resolveCurriculum({ discipline: code, ageBand: '6-8' });
      const ids = new Set(pack.sessionTemplates.map(t => t.id));
      expect(r.title.length).toBeGreaterThan(0);
      expect(r.objectives.length).toBeGreaterThan(0);
      expect(new Set(r.objectives).size).toBe(r.objectives.length);
      expect(r.sequence.map(s => s.week)).toEqual(r.sequence.map((_, i) => i + 1));
      for (const s of r.sequence) { expect(s.theme.length).toBeGreaterThan(0); for (const id of s.templateIds) expect(ids.has(id)).toBe(true); }
      expect(r.progression).toEqual(r.sequence.map(s => s.theme));
      expect(r.vocabulary).toEqual(pack.observationDimensions);
      expect(r.programme).toMatch(/\S/);
    }
  });
  it('is pure: the same request gives a deep-equal result, and the result is a copy (mutating it never changes the pack)', () => {
    const a = resolveCurriculum({ discipline: 'gymnastics', ageBand: '9-12', level: 'beginner' });
    a.vocabulary.push('x'); a.sequence[0].templateIds.push('y');
    const b = resolveCurriculum({ discipline: 'gymnastics', ageBand: '9-12', level: 'beginner' });
    expect(b.vocabulary).not.toContain('x');
    expect(b.sequence[0].templateIds).not.toContain('y');
    expect(resolveCurriculum({ discipline: 'gymnastics', ageBand: '9-12', level: 'beginner' })).toEqual(b);
  });
  it('an unknown discipline falls back to the general pack (same rule as getPack), never throws', () => {
    const r = resolveCurriculum({ discipline: 'karate' as PackCode });
    expect(r.pack).toBe('general');
    expect(r.missing).toContain('ageBand');
  });
  it('programme text passes the curriculum text guard (no banned words, no contact details)', async () => {
    const { textGuardError } = await import('../../../src/curriculum');
    for (const code of ALL) expect(textGuardError(resolveCurriculum({ discipline: code }).programme)).toBeNull();
  });
});
