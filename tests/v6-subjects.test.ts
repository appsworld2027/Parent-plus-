// V6-R-09 and V6-R-10: "+ Other" subjects map by a fixed table to one of the four ready looks; the first subject chosen leads.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES } from '../src/curriculum/registry';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS, ownCourse, searchSubjects, v6Course, v6Home, v6SubjectLabel } from '../src/onboarding/v6Subjects';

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
  it('gives every other subject a ready course: its own, else the nearest one, never the general one (V6-R-10)', () => {
    const codes: readonly string[] = ALL_PACK_CODES;
    for (const x of V6_OTHER_SUBJECTS) { expect(codes).toContain(v6Course(x.code)); expect(v6Course(x.code)).toBe(codes.includes(x.code) ? x.code : x.home); }
    expect(['chess', 'craft', 'cricket', 'spoken_english', 'martial_arts', 'drawing'].map(v6Course)).toEqual(['chess', 'drawing', 'football', 'phonetics', 'martial_arts', 'drawing']);
    expect([v6Course('tuition'), v6Course('general')]).toEqual(['tuition', 'general']); // a subject of the earlier app keeps its course
  });
  it('knows which subjects teach something the four drawn pictures do not show (V6-R-07)', () => {
    expect(['chess', 'music', 'yoga'].map(ownCourse)).toEqual([true, true, true]); expect(['drawing', 'craft', 'cricket', 'football'].map(ownCourse)).toEqual([false, false, false, false]);
  });
  it('searches by part of the name', () => {
    expect(searchSubjects(' cri ').map(x => x.label)).toEqual(['Cricket']); expect(v6SubjectLabel('martial_arts')).toBe('Martial arts'); expect(searchSubjects('zzz')).toEqual([]);
  });
});
