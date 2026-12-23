// The shared contract of the course library (06-CONTENT-LIBRARY.md section 9): subject codes, tags per item, coach-type entries, registration.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ALL_PACK_CODES, classifyExpertise, COACH_TYPE_IDS, coachTypeErrors, courseErrors, createPackCache, getPack, loadPackResult, PACK_LOADERS, PACK_MANIFESTS, PLACE_TYPES, tagErrors,
  type CoachTypeEntry, type ExpertisePack, type PackCode,
} from '../../src/curriculum';
import { drawing } from '../../src/curriculum/packs/drawing';
import { football } from '../../src/curriculum/packs/football';
import { ARTS_LANGUAGE_LOADERS, ARTS_LANGUAGE_MANIFESTS } from '../../src/curriculum/packs/lanes/artsLanguage';
import { SPORT_LOADERS, SPORT_MANIFESTS } from '../../src/curriculum/packs/lanes/sport';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } from '../../src/onboarding/v6Subjects';

const V6 = [...V6_MAIN_SUBJECTS, ...V6_OTHER_SUBJECTS.map(s => s.code)];
const tagged = (pack: ExpertisePack, tags: object): ExpertisePack => ({ ...pack, activities: [{ ...pack.activities[0], tags } as never, ...pack.activities.slice(1)] });

describe('subject codes', () => {
  it('every V6 subject has its own manifest, under the code the profile stores and with the V6 name', () => {
    for (const code of V6) expect(PACK_MANIFESTS[code as PackCode]?.code, code).toBe(code);
    for (const s of V6_OTHER_SUBJECTS) expect(PACK_MANIFESTS[s.code as PackCode].label).toBe(s.label);
  });
  it('the two lanes register in their own files and share no subject', () => {
    const [a, b] = [Object.keys(ARTS_LANGUAGE_MANIFESTS), Object.keys(SPORT_MANIFESTS)];
    expect(a.filter(c => b.includes(c))).toEqual([]);
    for (const c of Object.keys(ARTS_LANGUAGE_LOADERS)) expect(a).toContain(c);
    for (const c of Object.keys(SPORT_LOADERS)) expect(b).toContain(c);
    for (const m of Object.values(SPORT_MANIFESTS)) expect(m.physical, m.code).toBe(true);
  });
  it('a subject without a course gives the general course, is not in the list of ready courses and is never guessed from a class name', async () => {
    const waiting = (Object.keys(PACK_MANIFESTS) as PackCode[]).filter(c => !ALL_PACK_CODES.includes(c));
    for (const code of waiting) {
      expect(PACK_LOADERS[code], code).toBeUndefined(); expect(getPack(code).code, code).toBe('general');
      const r = await loadPackResult(code); expect([r.pack.code, r.fellBack], code).toEqual(['general', 'unknown']);
      expect(classifyExpertise(PACK_MANIFESTS[code].label).code, code).not.toBe(code);
    }
    for (const code of ALL_PACK_CODES) expect(PACK_LOADERS[code], code).toBeTypeOf('function');
  });
});

describe('tags', () => {
  it('are optional: every ready course is valid as it is', async () => {
    for (const code of ALL_PACK_CODES) expect(courseErrors(await PACK_LOADERS[code]!()), code).toEqual([]);
  });
  it('accept known values', () => {
    expect(tagErrors(tagged(drawing, { specialisations: ['watercolour'], pictureId: 'activity/drawing', coachTypes: ['home_tutor'], stages: [7, 9], placeTypes: ['studio', 'online'] }))).toEqual([]);
  });
  it.each([
    [{ specialisations: ['kathak'] }, 'specialisation'], [{ coachTypes: ['boss'] }, 'coach type'], [{ stages: [13] }, 'stage'], [{ placeTypes: ['moon'] }, 'place'],
    [{ pictureId: 'https://x.test/a.jpg' }, 'picture'], [{ colour: 'red' }, 'colour'], [{ stages: 7 }, 'list'], [{ coachTypes: [] }, 'empty'],
  ])('refuse %j', (tags, why) => { expect(tagErrors(tagged(drawing, tags)).join()).toContain(why); });
  it('a course with a wrong tag is not shown', async () => {
    const r = await createPackCache({ ...PACK_LOADERS, drawing: async () => tagged(drawing, { stages: [99] }) }).loadResult('drawing');
    expect([r.pack.code, r.fellBack]).toEqual(['general', 'guard-failed']);
  });
});

describe('sport fails safe', () => {
  it('a physical course whose subject has no safety rules is refused', () => {
    // A made-up subject (tennis got rules of its own later); only the missing rules may be the reason.
    expect(courseErrors({ ...football, code: 'parkour' as PackCode }).join()).toContain('no safety rules');
  });
});

describe('coach types', () => {
  const entry: CoachTypeEntry = { coachType: 'home_tutor', version: 1, label: 'Home tutor', nextActions: [{ id: 'ht-plan', title: 'Plan the next home class', text: 'Pick one small idea for the next class.', goTo: 'plan', tags: { stages: [7] } }],
    tips: [{ id: 'ht-tip', title: 'Keep a small bag ready', text: 'Pack the same few things for every home.' }], growthIdeas: [{ id: 'ht-grow', title: 'Pair two learners', text: 'Two children nearby can share one class.' }],
    emptyStates: [{ id: 'ht-empty', place: 'students', title: 'No students yet', text: 'Add the first child you teach.' }] };
  it('are the 13 of 01-PRODUCT-SPEC section 2', () => {
    const spec = readFileSync('docs/product/coach-v6/01-PRODUCT-SPEC.md', 'utf8').split('## 2. Who it is for')[1].split('## 3.')[0];
    expect(COACH_TYPE_IDS).toHaveLength(spec.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| Persona')).length);
    expect(PLACE_TYPES.length).toBeGreaterThan(3);
  });
  it('a complete entry is valid', () => { expect(coachTypeErrors(entry)).toEqual([]); });
  it.each([
    ['unknown type', { coachType: 'boss' }], ['no next action', { nextActions: [] }], ['a repeated id', { tips: [entry.nextActions[0]] }],
    ['a promise', { tips: [{ id: 'x', title: 'Guaranteed results', text: 'Students love it.' }] }], ['an empty line', { tips: [{ id: 'x', title: '', text: 'a' }] }],
    ['a wrong tag', { tips: [{ id: 'x', title: 'a', text: 'b', tags: { stages: [0] } }] }], ['not a list', { tips: 'a' }],
  ])('refuses %s', (_, patch) => { expect(coachTypeErrors({ ...entry, ...patch } as never)).not.toEqual([]); });
  it('never throws on rubbish', () => { for (const x of [null, 1, 'a', [], { tips: [null] }]) expect(coachTypeErrors(x as never).length).toBeGreaterThan(0); });
});
