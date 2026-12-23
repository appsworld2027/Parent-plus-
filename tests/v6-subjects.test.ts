// V6-R-09 and V6-R-10: "+ Other" subjects map by a fixed table to one of the four ready looks; the first subject chosen leads.
import { describe, expect, it } from 'vitest';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS, searchSubjects, v6Home, v6SubjectLabel } from '../src/onboarding/v6Subjects';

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
