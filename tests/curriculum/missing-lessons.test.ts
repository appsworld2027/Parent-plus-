// Lessons that were missing for an age or for a class without kit (P125 and P296, 24 Dec 2026; QA-DEF-13613). What a coach of that class can really be shown, not only what the file holds.
import { beforeAll, describe, expect, it } from 'vitest';
import { safeCourse, type AgeBand, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { COURSE_FILES } from '../support/courses';

const packs: Partial<Record<PackCode, ExpertisePack>> = {}, need: PackCode[] = ['cricket', 'badminton', 'tennis', 'basketball', 'gymnastics', 'yoga', 'martial_arts', 'phonetics', 'hindi'];
beforeAll(async () => { for (const c of need) packs[c] = await COURSE_FILES[c]!(); });
const shown = (code: PackCode, ageBand: AgeBand, more: object = {}) => safeCourse(packs[code]!, { ageBand, ...more }), own = (code: PackCode, ageBand: AgeBand) => packs[code]!.sessionTemplates.filter(t => t.ageBands.includes(ageBand));
const words = (x: unknown) => JSON.stringify(x);

describe.each(['cricket', 'badminton', 'tennis', 'basketball'] as const)('%s for ages 3 to 5', code => {
  it('has four or five gentle lessons of its own, some games and a month, all without naming any kit', () => {
    const c = shown(code, '3-5'); expect(own(code, '3-5').length).toBeGreaterThanOrEqual(4); expect(own(code, '3-5').length).toBeLessThanOrEqual(5);
    expect(c.sessionTemplates.map(t => t.id).sort()).toEqual(own(code, '3-5').map(t => t.id).sort()); expect(c.activities.length).toBeGreaterThanOrEqual(3); expect(packs[code]!.roadmaps.some(r => r.ageBands.join() === '3-5')).toBe(true);
    for (const t of c.sessionTemplates) expect(t.ageBands, `${t.id} is made for the little ones only`).toEqual(['3-5']);
  });
  it('no racket, bat, match, race or throwing at one another', () => { for (const x of [...shown(code, '3-5').sessionTemplates, ...shown(code, '3-5').activities]) expect(words(x), x.id).not.toMatch(/\b(?:rackets?|bats?|batting|match(?:es)?|rac(?:e|es|ing)|win(?:s|ner)?|scores?|push-?ups?)\b/i); });
});
describe('gymnastics for ages 13 and up', () => {
  it('has four lessons or more of its own and a month; two or more need no mats', () => {
    expect(own('gymnastics', '13+').length).toBeGreaterThanOrEqual(4); expect(shown('gymnastics', '13+', { equipment: ['mats'] }).sessionTemplates.length).toBeGreaterThanOrEqual(4); expect(shown('gymnastics', '13+', { lacks: ['mats'] }).sessionTemplates.length).toBeGreaterThanOrEqual(2);
    expect(packs.gymnastics!.roadmaps.some(r => r.ageBands.includes('13+'))).toBe(true); expect(shown('gymnastics', '13+').activities.length).toBeGreaterThanOrEqual(3);
  });
});
it('yoga for ages 6 to 8: three standing or seated lessons or more when the class has no mats', () => expect(shown('yoga', '6-8', { lacks: ['mats'] }).sessionTemplates.length).toBeGreaterThanOrEqual(3));
it.each(['6-8', '9-12', '13+'] as const)('martial arts for ages %s: a month of different lessons without any kit', band => expect(shown('martial_arts', band, { lacks: ['mats'] }).sessionTemplates.length).toBeGreaterThanOrEqual(6));
it.each([['phonetics', '9-12'], ['phonetics', '13+'], ['hindi', '13+']] as [PackCode, AgeBand][])('%s for ages %s has its own lessons, a month and ideas, and none of them is a small child’s (QA-DEF-13613)', (code, band) => {
  const mine = own(code, band); expect(mine.length).toBeGreaterThanOrEqual(4); for (const t of mine) for (const b of t.ageBands) expect(['9-12', '13+'], t.id).toContain(b);
  expect(shown(code, band).activities.length).toBeGreaterThanOrEqual(4); expect(packs[code]!.roadmaps.some(r => r.ageBands.includes(band))).toBe(true);
  expect(words(mine)).not.toMatch(/\b(?:puppet|soft toy|toy|nursery|robot|animal sounds?|crayons?)\b/i);
});
