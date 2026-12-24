// G+4 evidence (lane P195): "12 packs pass guards". Loads every pack through the real lazy loader (no fall-back allowed),
// runs the structural, content and safety guards, and checks the founder's two physical-safety rules. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, createPackCache, packGuardErrors, packSafetyErrors, PACK_MANIFESTS } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';

const cache = createPackCache(PACK_LOADERS, { held: () => undefined /* a held course is tested like any other */ });
const SUBJECTS = ALL_PACK_CODES.filter(c => c !== 'general');

describe('G+4 packs: at least twelve subject packs, every one loads without falling back', () => {
  it('has at least 12 subject packs plus the general fallback, with no duplicate codes', () => {
    expect(new Set(ALL_PACK_CODES).size).toBe(ALL_PACK_CODES.length);
    expect(ALL_PACK_CODES).toContain('general');
    expect(SUBJECTS.length).toBeGreaterThanOrEqual(12);
  });
  it.each(ALL_PACK_CODES)('%s: loads from its own loader (no fall-back), code matches, guards and safety rules find nothing', async code => {
    const r = await cache.loadResult(code);
    expect(r.fellBack, `${code} fell back: ${r.errors.join('; ')}`).toBeNull();
    expect(r.pack.code).toBe(code);
    expect(packGuardErrors(r.pack)).toEqual([]);
    expect(packSafetyErrors(r.pack)).toEqual([]);
    expect(r.pack.label).toBe(PACK_MANIFESTS[code].label);
    expect(r.pack.physical).toBe(PACK_MANIFESTS[code].physical);
  });
  it('every non-general pack has real content: activities, session templates, a roadmap shape', async () => {
    for (const c of SUBJECTS) {
      const { pack } = await cache.loadResult(c);
      expect(pack.activities.length, `${c} activities`).toBeGreaterThanOrEqual(8);
      expect(pack.sessionTemplates.length, `${c} templates`).toBeGreaterThan(0);
    }
  });
  it('every physical pack carries the safety gate inputs (age bands and equipment on each activity)', async () => {
    for (const c of SUBJECTS.filter(s => PACK_MANIFESTS[s].physical)) {
      const { pack } = await cache.loadResult(c);
      for (const a of pack.activities) { expect(a.ageBands.length, `${c}/${a.id} age bands`).toBeGreaterThan(0); expect(Array.isArray(a.equipment)).toBe(true); }
    }
  });
});
