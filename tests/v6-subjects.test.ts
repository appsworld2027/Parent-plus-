// V6-R-09 and V6-R-10: "+ Other" subjects map by a fixed table to one of the four ready looks; the first subject chosen leads.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES } from '../src/curriculum/registry';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS, drawnSubject, searchSubjects, v6Course, v6Home, v6SubjectLabel } from '../src/onboarding/v6Subjects';

describe('V6 subjects', () => {
  it('sends every other subject to one of the four ready looks, under a code the database accepts', () => {
    for (const x of V6_OTHER_SUBJECTS) {
      expect(V6_MAIN_SUBJECTS).toContain(x.home); expect(x.code).toMatch(/^[a-z_]{1,40}$/); expect(v6Home([x.code])).toBe(x.home);
    }
    expect([v6Home(['cricket']), v6Home(['music']), v6Home(['yoga']), v6Home(['craft'])]).toEqual(['football', 'phonetics', 'gymnastics', 'drawing']);
  });
  it('lets the first subject lead', () => {
    expect(v6Home(['football', 'drawing'])).toBe('football'); expect(v6Home(['drawing', 'football'])).toBe('drawing'); expect(v6Home([])).toBe('drawing');
  });
  it('gives a subject its own course, or the general one until it has one; never another subject’s lessons (06-CONTENT-LIBRARY section 9)', () => {
    const codes: readonly string[] = ALL_PACK_CODES;
    for (const x of V6_OTHER_SUBJECTS) expect(v6Course(x.code)).toBe(codes.includes(x.code) ? x.code : 'general');
    expect(['chess', 'craft', 'cricket', 'spoken_english', 'martial_arts', 'drawing'].map(v6Course)).toEqual(['chess', 'craft', 'cricket', 'spoken_english', 'martial_arts', 'drawing'].map(c => (codes.includes(c as never) ? c : 'general'))); // its own as soon as it is registered
    expect([v6Course('tuition'), v6Course('general')]).toEqual(['tuition', 'general']); // a subject of the earlier app keeps its course
  });
  it('names every subject that has a course, also those of the earlier app; null = one of the four V6 words itself, or no name of its own', () => {
    expect(['handwriting', 'tuition', 'swimming', 'drawing', 'general', 'pottery'].map(v6SubjectLabel)).toEqual(['Handwriting', 'Tuition', 'Swimming', null, null, null]);
  });
  it('only the four subjects V6 draws have activity pictures (V6-R-07)', () => {
    expect(V6_MAIN_SUBJECTS.every(drawnSubject)).toBe(true); expect(V6_OTHER_SUBJECTS.some(x => drawnSubject(x.code))).toBe(false); expect(drawnSubject('tuition')).toBe(false);
  });
  it('searches by part of the name', () => {
    expect(searchSubjects(' cri ').map(x => x.label)).toEqual(['Cricket']); expect(v6SubjectLabel('martial_arts')).toBe('Martial arts'); expect(searchSubjects('zzz')).toEqual([]);
  });
});

// V6-R-46: the character follows the main subject. Craft is drawn as the arts character and singing as the music one (the prototype's OTHCH table).
describe('the character for an Other subject', () => {
  it('craft and singing have the arts and music characters', async () => {
    const { characterFor } = await import('../src/library/media'), { PICTURES } = await import('../src/library');
    expect([characterFor(PICTURES, 'craft', 'F')?.id, characterFor(PICTURES, 'singing', 'M')?.id, characterFor(PICTURES, 'chess', 'F')]).toEqual(['character/arts-female', 'character/music-male', null]);
  });
});
