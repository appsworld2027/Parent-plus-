// The shared contract of the course library (06-CONTENT-LIBRARY.md section 9): subject codes, tags per item, coach-type entries, registration.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  ALL_PACK_CODES, classifyExpertise, COACH_TYPE_IDS, coachTypeErrors, courseErrors, createPackCache, getPack, loadPack, loadPackResult, PACK_LOADERS as SHIPPED, PACK_MANIFESTS, PLACE_TYPES, tagErrors,
  type CoachTypeEntry, type ExpertisePack, type PackCode,
} from '../../src/curriculum';
import { drawing } from '../../src/curriculum/packs/drawing';
import { football } from '../../src/curriculum/packs/football';
import { DANGERS, dangersIn, dangersSaid } from '../../src/curriculum/danger';
import { ARTS_LANGUAGE_LOADERS, ARTS_LANGUAGE_MANIFESTS } from '../../src/curriculum/packs/lanes/artsLanguage';
import { SPORT_LOADERS, SPORT_MANIFESTS } from '../../src/curriculum/packs/lanes/sport';
import { HELD_LOADERS } from '../../src/curriculum/packs/held';
import { createLibrary } from '../../src/library';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } from '../../src/onboarding/v6Subjects';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';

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
    expect(tagErrors(tagged(drawing, { specialisations: ['mandala'], pictureId: 'activity/drawing', coachTypes: ['home_tutor'], stages: [7, 9], placeTypes: ['studio', 'online'] }))).toEqual([]);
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

describe('dangers in ordinary words (QA Q280C-SAF-13)', () => {
  const lines = JSON.parse(readFileSync('tests/curriculum/hostile-lines.json', 'utf8')) as [PackCode, string, boolean][];
  // The same words as an activity for every age that needs only a floor, in a course that is fit without them.
  const has = async (code: PackCode, words: string) => { const p = structuredClone(await loadPack(code)) as ExpertisePack; const ages = [...new Set(p.sessionTemplates.flatMap(t => t.ageBands))];
    p.activities.push({ ...p.activities[0], id: 'hostile', title: 'New game', objective: 'Practise together.', preparation: ['Coach stays close and watches every child throughout.'], steps: [words], easier: 'Slowly.', harder: 'Again.', supervised: true, ageBands: ages, equipment: ['open floor space'] }); return courseErrors(p).filter(e => e.includes('hostile')); };
  it.each(lines.filter(l => l[2]))('%s: "%s" is refused', async (code, words) => {
    // A subject whose own course is not here yet is judged as the movement subject it is.
    if ((await loadPack(code)).code === 'general') expect(dangersIn(words, PACK_MANIFESTS[code].physical)).not.toEqual([]); else expect(await has(code, words)).not.toEqual([]);
  });
  // The number of rules stood at 14 until candidate 202612254430, which asks each rule once for a whole course and no longer for every sentence. What makes Publish slow since then is one long pattern: 35,000 letters took PostgreSQL 6 seconds, the same in pieces 0.3.
  it('every rule is short enough for the database to make it ready at once', () => { expect(Math.max(...DANGERS.map(d => d.match.source.length))).toBeLessThan(2000); expect(DANGERS.length).toBeLessThanOrEqual(80); });
  it('small things need an adult watching below 6, scissors and needles below 9', () => {
    const small = 'Give each child small beads to thread.'; expect(dangersIn(small, false).map(d => d.minAge)).toEqual([6]); expect(dangersIn(`${small} The coach watches.`, false)).toEqual([]); expect(dangersIn('Cut the paper with scissors.', false).map(d => d.minAge)).toEqual([9]);
  });
  it('QA’s careful sentences pass (Q280D)', () => { for (const w of ['Do not hold the breath at any time.', 'The coach cuts the bottle with a cutter before class; children never touch it.', 'Shade the blade of grass from dark to light.', 'Headstands are not part of this course.', 'No child may skate without a helmet.']) expect(dangersIn(w, true), w).toEqual([]);
    for (const w of ['No. The ball stays on the ground and there is no heading the ball.', 'Nobody is asked to hold the breath.']) expect(dangersSaid(w, true), w).toEqual([]); expect(dangersIn('Skate with no helmet.', true)).not.toEqual([]); });
  it.each(['Let children do a headstand alone at home.', 'Practise the plough pose before bed.', 'Headstands at home are fine from age 4.', 'Beads are fine from age 2.', 'Beads to thread, for ages 3+.', 'Headstands from age 8, or from 4 with care.', 'Headstands can wait until 5.', 'Plough pose for 10+.', 'A garden trampoline is a fine way to practise.', 'Give a three-year-old beads to thread.'])('an answer to parents may not offer it, whatever the age it is for (P266): "%s"', text => {
    for (const list of ['parentQuestions', 'tips', 'growthIdeas'] as const) expect(courseErrors({ ...football, [list]: [{ id: 'q-1', title: 'At home', text }] }), list).not.toEqual([]);
    expect(courseErrors({ ...football, faqDefaults: { ...football.faqDefaults, learn: text } })).not.toEqual([]);
  });
  it.each(['No headstands at home, please.', 'Headstands start from age 8, on mats with a second adult.', 'Cartwheels wait until 8.', 'Plough pose can wait until 13.', 'Beads to thread, for ages 6+.', 'Say the number of scissors aloud at the start and at the end.', 'Sit beside your child: an adult watches while they thread beads.'])('but may say when and with whom: "%s"', text => { expect(courseErrors({ ...football, parentQuestions: [{ id: 'q-1', title: 'At home', text }] })).toEqual([]); });
  it('a parent may ask about a danger; the answer may not offer it', () => { const q = (title: string, text: string) => courseErrors({ ...football, parentQuestions: [{ id: 'q-1', title, text }] }); expect(q('Do they head the ball?', 'No. The ball stays on the ground.')).toEqual([]); expect(q('What do they learn?', 'They head the ball.')).not.toEqual([]); });
  it.each(lines.filter(l => !l[2]))('%s: "%s" passes', async (code, words) => { expect(await has(code, words)).toEqual([]); });
  it('words that forbid it, and everyday words, pass', async () => { for (const w of ['Climb down with help, never leap off.', 'Hold a cone upside down like a cup.', 'Coach shows a star shape.', 'Kick the ball to a partner.']) expect(await has('gymnastics', w), w).toEqual([]); expect(await has('drawing', 'Draw a tree upside down.')).toEqual([]); });
});

describe('a held course (P125: nobody sees it before a named person has read it)', () => {
  const held = { held: (code: string) => (code === 'football' ? 'A swimming coach must read this first.' : undefined) };
  it('says why, and needs a reason', () => { expect(courseErrors({ ...football, held: 'Not read yet.' })).toEqual([]); for (const bad of ['', ' ', 5, true]) expect(courseErrors({ ...football, held: bad as never }).join(), String(bad)).toContain('held'); });
  it('its coach gets the general course and none of its words, however the app asks for it', async () => {
    const cache = createPackCache(PACK_LOADERS, held), r = await cache.loadResult('football'); expect([r.pack.code, r.fellBack]).toEqual(['general', 'held']); expect(cache.peek('football')).toBeUndefined(); expect((await cache.load('drawing')).code).toBe('drawing');
    const seen = JSON.stringify(r.pack); for (const x of [...football.sessionTemplates, ...football.activities]) expect(seen).not.toContain(x.title);
  });
  it.each(['drawing', 'phonetics', 'gymnastics', 'football'] as const)('works for every course, also one in the start-up bundle: %s (P280)', async code => {
    vi.resetModules(); const app = await import('../../src/curriculum'), own = await app.PACK_LOADERS[code]!(), today = await import('../../testing/v6/picks'); app.PACK_MANIFESTS[code].held = 'A coach must read this first.';
    expect(app.courseHeld(code)).toBe(true); expect(app.courseHeld('chess')).toBe(false); expect(app.getPack(code).code).toBe('general'); expect((await app.loadPackResult(code)).fellBack).toBe('held'); expect(app.getPack(code).code).toBe('general'); expect(app.resolveCurriculum({ discipline: code }).pack).toBe('general');
    const plan = today.planFor(code, { id: 's', batch_id: 'b', starts_at: '2026-12-23T10:00:00Z', ends_at: '2026-12-23T10:45:00Z' }); expect(own.sessionTemplates.map(t => t.title)).not.toContain(plan?.title); expect(own.activities.map(a => a.title)).not.toContain(today.ideaFor(code, 'c', '2026-12-23'));
    const read = app.createPackCache(app.PACK_LOADERS, { published: app.createPublished({ newestVersion: async () => own.version, read: async () => JSON.parse(JSON.stringify({ ...own, held: undefined })) }, { get: async () => null, set: async () => {} }) }); expect((await read.load(code)).code).toBe(code); // read and published by a person
  });
  it('its coach can be told why, in one line', () => { const lib = createLibrary({ subject: 'drawing', subjectName: 'Swimming' }); expect(lib.text('shell.course-held', { subject: 'swimming' })).toBe('Your swimming course is still being checked. Until then you see general lessons.'); });
  // P125, S3: a file the app can import() lies in the public web build, also when the app never asks for it.
  it('is not in the app at all: only its manifest is', () => {
    const held = (Object.keys(PACK_MANIFESTS) as PackCode[]).filter(c => PACK_MANIFESTS[c].held);
    expect(Object.keys(HELD_LOADERS).sort()).toEqual([...held].sort());
    for (const code of held) { expect(SHIPPED[code], code).toBeUndefined(); expect(ALL_PACK_CODES, code).toContain(code); }
    const files = (readdirSync('src', { recursive: true }) as string[]).filter(f => /\.(ts|tsx|js|jsx)$/.test(f)).map(f => f.replace(/\\/g, '/')).filter(f => f !== 'curriculum/packs/held.ts');
    expect(files.length).toBeGreaterThan(100);
    const names = new RegExp(`(?:from\\s*|import\\s*\\(?\\s*|require\\s*\\(\\s*)['"][^'"]*/(?:held|${held.join('|')})['"]`);
    expect(files.filter(f => names.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([]);
  });
  it('every course that is held today is registered and tested, and hidden from its coach', async () => {
    for (const code of (Object.keys(PACK_MANIFESTS) as PackCode[]).filter(c => PACK_MANIFESTS[c].held)) {
      expect(PACK_LOADERS[code], code).toBeTypeOf('function'); const own = await PACK_LOADERS[code]!(); expect(own.held, code).toBe(PACK_MANIFESTS[code].held);
      const r = await loadPackResult(code); expect([r.pack.code, r.fellBack], code).toEqual(['general', 'held']); expect(getPack(code).code).toBe('general');
    }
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
