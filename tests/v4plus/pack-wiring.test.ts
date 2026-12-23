// W5 wiring step (lane L7, after PR #451): the public curriculum index exposes the lazy loader, the safety gate and the pre-gate
// kit, and the classifier recognises the nine later subjects from their always-loaded manifests. Imports ONLY the public index
// (plus the source text for the bundle rule), as a consuming lane (L1 Today, L2 studios, L4 planner and Try This) would.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  classifyExpertise, gateActivity, getPack, loadPack, LATER_PACK_CODES, PACK_MANIFESTS, preGateActivities, preGateTemplates,
  SAFE_PRE_EQUIPMENT, type PackCode,
} from '../../src/curriculum';

describe('public index exports for consuming lanes', () => {
  it('loader, safety gate and pre-gate kit come from src/curriculum (one place)', () => {
    for (const f of [loadPack, gateActivity, preGateTemplates, preGateActivities]) expect(typeof f).toBe('function');
    expect([...SAFE_PRE_EQUIPMENT]).toEqual(['open floor space', 'mats']);
    expect(Object.keys(PACK_MANIFESTS)).toHaveLength(27); // 15 + the 12 V6 subjects (23 Dec 2026), known by name before their course is ready
  });
  it('PackCode covers the nine later subjects', () => {
    const later: PackCode[] = [...LATER_PACK_CODES];
    expect(later).toContain('yoga');
  });
  it('index.ts statically imports none of the nine later packs (only general stays in the first bundle with the launch packs)', () => {
    const index = readFileSync(join(__dirname, '..', '..', 'src', 'curriculum', 'index.ts'), 'utf8');
    for (const code of LATER_PACK_CODES) expect(index).not.toMatch(new RegExp(`from '\\./packs/${code}'`));
  });
});

describe('classifier sees the later subjects from manifests (1.02–1.03)', () => {
  it.each([
    ['Football juniors', 'football'], ['Futsal Saturdays', 'football', 'futsal'], ['Kathak beginners', 'dance', 'kathak'],
    ['Bollywood dance batch', 'dance', 'bollywood dance'], ['Keyboard and piano', 'music', 'piano'], ['Chess club', 'chess'],
    ['Abacus level 1', 'maths', 'abacus'], ['Vedic maths', 'maths', 'vedic maths'], ['Story time', 'storytelling'],
    ['Kids yoga', 'yoga', 'kids yoga'], ['Cursive writing', 'handwriting', 'cursive'], ['Homework help', 'tuition', 'homework help'],
  ])('"%s" → %s', (text, code, specialisation?: string) => {
    const c = classifyExpertise(text);
    expect(c.code).toBe(code);
    if (specialisation) expect(c.specialisation).toBe(specialisation);
  });
  it('launch subjects keep winning their own words', () => {
    expect(classifyExpertise('Rhythmic gymnastics girls').code).toBe('gymnastics');
    expect(classifyExpertise('Reading readiness').code).toBe('phonetics');
    expect(classifyExpertise('Art for kids').code).toBe('drawing');
  });
});

describe('getPack stays synchronous and safe', () => {
  it('a later pack is general until loaded, then the real pack (no silent wrong subject)', async () => {
    expect(getPack('handwriting').code).toBe('general');
    const loaded = await loadPack('handwriting');
    expect(loaded.code).toBe('handwriting');
    expect(getPack('handwriting').code).toBe('handwriting');
  });
  it('launch packs are still available synchronously (D-V4P-L7-05)', () => {
    expect(getPack('drawing').code).toBe('drawing');
    expect(getPack('gymnastics').code).toBe('gymnastics');
  });
});
